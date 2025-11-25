import axios, { AxiosInstance } from 'axios';
import * as functions from 'firebase-functions';
import { CMACGMCredentials, QuoteRequest, CarrierQuote } from './types';
import { getCountryCode } from '../../utils/countryMapper';

/**
 * CMA CGM API Client
 * Uses OAuth 2.0 client credentials flow
 * API Documentation: Contact digital.services@cma-cgm.com
 */
export class CMACGMClient {
  private readonly baseURL = 'https://api.cma-cgm.com';
  private readonly tokenURL = `${this.baseURL}/oauth/token`;
  private readonly ratesURL = `${this.baseURL}/ebusiness/api/rates`;
  private axiosInstance: AxiosInstance;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(private credentials: CMACGMCredentials) {
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });
  }

  /**
   * Get OAuth 2.0 access token
   */
  private async getAccessToken(): Promise<string> {
    // Check if we have a valid token
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    try {
      functions.logger.info('Requesting CMA CGM OAuth token');

      const response = await this.axiosInstance.post(
        this.tokenURL,
        new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: this.credentials.clientId,
          client_secret: this.credentials.clientSecret,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      this.accessToken = response.data.access_token;
      // Set expiry to 5 minutes before actual expiry for safety
      const expiresIn = response.data.expires_in || 3600;
      this.tokenExpiry = Date.now() + (expiresIn - 300) * 1000;

      functions.logger.info('CMA CGM OAuth token obtained successfully');
      return this.accessToken;

    } catch (error: any) {
      functions.logger.error('Error obtaining CMA CGM OAuth token:', {
        status: error.response?.status,
        message: error.response?.data?.error_description || error.message,
      });
      throw new Error(`CMA CGM authentication failed: ${error.response?.data?.error_description || error.message}`);
    }
  }

  /**
   * Get quote from CMA CGM
   */
  async getQuote(request: QuoteRequest): Promise<CarrierQuote> {
    try {
      const token = await this.getAccessToken();

      // Transform request to CMA CGM format
      const cmaCgmRequest = {
        originLocation: {
          cityName: request.originCity,
          countryCode: getCountryCode(request.originCountry),
        },
        destinationLocation: {
          cityName: request.destinationCity,
          countryCode: getCountryCode(request.destinationCountry),
        },
        cargoReadyDate: request.pickupDate,
        containerDetails: [{
          containerType: this.mapContainerType(request.containerType),
          quantity: request.containerQuantity,
          weight: request.weightKg,
          weightUnit: 'KG',
        }],
        includeOriginInland: request.includePreCarriage,
        includeDestinationInland: request.includeOnCarriage,
      };

      functions.logger.info('Requesting quote from CMA CGM', { request: cmaCgmRequest });

      const response = await this.axiosInstance.post(
        this.ratesURL,
        cmaCgmRequest,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      // Transform CMA CGM response to our format
      return this.transformResponse(response.data, request);

    } catch (error: any) {
      functions.logger.error('Error getting CMA CGM quote:', {
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
        data: error.response?.data,
      });

      throw new Error(`CMA CGM API error: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Map standard container types to CMA CGM container codes
   */
  private mapContainerType(type: string): string {
    const typeMap: Record<string, string> = {
      '20ft': '20DV',
      '40ft': '40DV',
      '40ft-hc': '40HC',
      '20ft-reefer': '20RF',
      '40ft-reefer': '40RH',
      'open-top': '40OT',
      'flat-rack': '40FR',
    };
    return typeMap[type] || '40DV';
  }

  /**
   * Transform CMA CGM API response to our standard format
   */
  private transformResponse(data: any, originalRequest: QuoteRequest): CarrierQuote {
    const quotation = data.quotations?.[0] || data;

    // Extract pricing
    const oceanFreight = quotation.oceanFreightCharges?.amount || 0;
    const preCarriage = quotation.originInlandCharges?.amount || 0;
    const onCarriage = quotation.destinationInlandCharges?.amount || 0;
    const total = quotation.totalCharges?.amount || (oceanFreight + preCarriage + onCarriage);

    // Extract dates
    const departureDate = quotation.estimatedDepartureDate || this.addDays(originalRequest.pickupDate, 3);
    const arrivalDate = quotation.estimatedArrivalDate || this.addDays(departureDate, quotation.transitTime || 25);

    // Calculate transit time
    const transitDays = quotation.transitTime || 25;

    return {
      carrier: 'CMA CGM',
      logo: 'https://www.cma-cgm.com/static/logos/cma-cgm-logo.svg',
      oceanFreight,
      preCarriage,
      onCarriage,
      total,
      transitTime: `${transitDays}-${transitDays + 4} days`,
      departureDate,
      arrivalDate,
      vessel: quotation.vesselName || 'CMA CGM Vessel',
      validUntil: quotation.validityDate || this.addDays(new Date().toISOString(), 7),
      metadata: {
        quotationReference: quotation.reference,
        serviceCode: quotation.serviceCode,
        voyageReference: quotation.voyageReference,
      },
    };
  }

  /**
   * Helper to add days to a date string
   */
  private addDays(dateString: string, days: number): string {
    const date = new Date(dateString);
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  }
}
