import axios, { AxiosInstance } from 'axios';
import * as functions from 'firebase-functions';
import { MSCCredentials, QuoteRequest, CarrierQuote } from './types';
import { getPortLocation, formatPortLocation } from '../../utils/portMapping';

/**
 * MSC (Mediterranean Shipping Company) API Client
 * Uses API Key + Basic Authentication
 * API Documentation: Contact api.support@msc.com
 */
export class MSCClient {
  private readonly baseURL = 'https://api.msc.com';
  private readonly quoteURL = `${this.baseURL}/api/rates/quote`;
  private axiosInstance: AxiosInstance;

  constructor(private credentials: MSCCredentials) {
    // Create basic auth token
    const basicAuth = Buffer.from(
      `${credentials.username}:${credentials.password}`
    ).toString('base64');

    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Api-Key': credentials.apiKey,
        'Authorization': `Basic ${basicAuth}`,
      },
    });
  }

  /**
   * Get quote from MSC
   */
  async getQuote(request: QuoteRequest): Promise<CarrierQuote> {
    try {
      // Transform request to MSC format
      const mscRequest = {
        origin: {
          city: request.originCity,
          country: request.originCountry,
        },
        destination: {
          city: request.destinationCity,
          country: request.destinationCountry,
        },
        cargoReadyDate: request.pickupDate,
        equipment: {
          type: this.mapContainerType(request.containerType),
          quantity: request.containerQuantity,
        },
        cargoWeight: {
          value: request.weightKg,
          unit: 'KG',
        },
        inlandOrigin: request.includePreCarriage,
        inlandDestination: request.includeOnCarriage,
      };

      functions.logger.info('Requesting quote from MSC', { request: mscRequest });

      const response = await this.axiosInstance.post(this.quoteURL, mscRequest);

      // Transform MSC response to our format
      return this.transformResponse(response.data, request);

    } catch (error: any) {
      functions.logger.error('Error getting MSC quote:', {
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
        data: error.response?.data,
      });

      throw new Error(`MSC API error: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Map standard container types to MSC container codes
   */
  private mapContainerType(type: string): string {
    const typeMap: Record<string, string> = {
      '20ft': '20GP',
      '40ft': '40GP',
      '40ft-hc': '40HC',
      '20ft-reefer': '20RF',
      '40ft-reefer': '40RF',
      'open-top': '40OT',
      'flat-rack': '40FR',
    };
    return typeMap[type] || '40GP';
  }

  /**
   * Transform MSC API response to our standard format
   */
  private transformResponse(data: any, originalRequest: QuoteRequest): CarrierQuote {
    const rate = data.rates?.[0] || data;

    // Extract pricing
    const oceanFreight = rate.oceanFreight?.value || 0;
    const preCarriage = rate.inlandOriginCharges?.value || 0;
    const onCarriage = rate.inlandDestinationCharges?.value || 0;
    const total = rate.totalAmount?.value || (oceanFreight + preCarriage + onCarriage);

    // Extract dates
    const departureDate = rate.departureDate || this.addDays(originalRequest.pickupDate, 3);
    const arrivalDate = rate.arrivalDate || this.addDays(departureDate, rate.transitDays || 22);

    // Calculate transit time
    const transitDays = rate.transitDays || 22;

    return {
      carrier: 'MSC',
      logo: 'https://www.msc.com/documents/msc-corporate/branding/logo-msc.svg',
      oceanFreight,
      preCarriage,
      onCarriage,
      total,
      transitTime: `${transitDays}-${transitDays + 3} days`,
      departureDate,
      arrivalDate,
      vessel: rate.vesselName || 'MSC Vessel',
      validUntil: rate.quoteValidUntil || this.addDays(new Date().toISOString(), 7),
      metadata: {
        quoteNumber: rate.quoteNumber,
        serviceString: rate.serviceString,
        voyageNumber: rate.voyageNumber,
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
