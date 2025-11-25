import axios, { AxiosInstance } from 'axios';
import * as functions from 'firebase-functions';
import { OOCLCredentials, QuoteRequest, CarrierQuote } from './types';
import { getCountryCode } from '../../utils/countryMapper';

/**
 * OOCL (Orient Overseas Container Line) API Client
 * Uses API Key + Client ID (Customer Code) for authentication
 * API Documentation: Contact ecom@oocl.com
 */
export class OOCLClient {
  private readonly baseURL = 'https://api.oocl.com';
  private readonly ratesURL = `${this.baseURL}/rates/instant`;
  private axiosInstance: AxiosInstance;

  constructor(private credentials: OOCLCredentials) {
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Api-Key': credentials.apiKey,
        'X-Customer-Code': credentials.clientId,
      },
    });
  }

  /**
   * Get quote from OOCL
   */
  async getQuote(request: QuoteRequest): Promise<CarrierQuote> {
    try {
      // Transform request to OOCL format
      const ooclRequest = {
        placeOfReceipt: {
          city: request.originCity,
          country: getCountryCode(request.originCountry),
        },
        placeOfDelivery: {
          city: request.destinationCity,
          country: getCountryCode(request.destinationCountry),
        },
        cargoReadyDate: request.pickupDate,
        containers: [{
          type: this.mapContainerType(request.containerType),
          quantity: request.containerQuantity,
          weight: {
            value: request.weightKg,
            unit: 'KG',
          },
        }],
        includeOriginHaulage: request.includePreCarriage,
        includeDestinationHaulage: request.includeOnCarriage,
      };

      functions.logger.info('Requesting quote from OOCL', { request: ooclRequest });

      const response = await this.axiosInstance.post(this.ratesURL, ooclRequest);

      // Transform OOCL response to our format
      return this.transformResponse(response.data, request);

    } catch (error: any) {
      functions.logger.error('Error getting OOCL quote:', {
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
        data: error.response?.data,
      });

      throw new Error(`OOCL API error: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Map standard container types to OOCL container codes
   */
  private mapContainerType(type: string): string {
    const typeMap: Record<string, string> = {
      '20ft': '20GP',
      '40ft': '40GP',
      '40ft-hc': '40HC',
      '20ft-reefer': '20RF',
      '40ft-reefer': '40RH',
      'open-top': '40OT',
      'flat-rack': '40FR',
    };
    return typeMap[type] || '40GP';
  }

  /**
   * Transform OOCL API response to our standard format
   */
  private transformResponse(data: any, originalRequest: QuoteRequest): CarrierQuote {
    const rate = data.rates?.[0] || data;

    // Extract pricing
    const oceanFreight = rate.oceanFreightCharges?.amount || 0;
    const preCarriage = rate.originHaulageCharges?.amount || 0;
    const onCarriage = rate.destinationHaulageCharges?.amount || 0;
    const total = rate.totalCharges?.amount || (oceanFreight + preCarriage + onCarriage);

    // Extract dates
    const departureDate = rate.estimatedDepartureDate || this.addDays(originalRequest.pickupDate, 3);
    const arrivalDate = rate.estimatedArrivalDate || this.addDays(departureDate, rate.transitDays || 24);

    // Calculate transit time
    const transitDays = rate.transitDays || 24;

    return {
      carrier: 'OOCL',
      logo: 'https://www.oocl.com/styles/oocl/logo.svg',
      oceanFreight,
      preCarriage,
      onCarriage,
      total,
      transitTime: `${transitDays}-${transitDays + 4} days`,
      departureDate,
      arrivalDate,
      vessel: rate.vesselName || 'OOCL Vessel',
      validUntil: rate.quoteValidUntil || this.addDays(new Date().toISOString(), 7),
      metadata: {
        rateReference: rate.reference,
        serviceLoop: rate.serviceLoop,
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
