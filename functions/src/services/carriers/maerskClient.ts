import axios, { AxiosInstance } from 'axios';
import * as functions from 'firebase-functions';
import { MaerskCredentials, QuoteRequest, CarrierQuote } from './types';
import { getPortLocation, formatPortLocation } from '../../utils/portMapping';

/**
 * Maersk API Client
 * Uses Consumer-Key authentication
 * API Documentation: https://developer.maersk.com/
 * Using Ocean Commercial Schedules [DCSA] API
 */
export class MaerskClient {
  private readonly baseURL = 'https://api.maersk.com';
  private readonly schedulesURL = `${this.baseURL}/ocean/commercial-schedules/dcsa/v1/point-to-point-routes`;
  private axiosInstance: AxiosInstance;

  constructor(private credentials: MaerskCredentials) {
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Consumer-Key': this.credentials.consumerKey,
        'API-Version': '1',
        'Carrier-Extensions-Version': '1',
      },
    });
  }

  /**
   * Get quote from Maersk DCSA Commercial Schedules API
   */
  async getQuote(request: QuoteRequest): Promise<CarrierQuote> {
    try {
      // Convert city names to port codes
      const originPort = getPortLocation(
        request.originCity,
        request.originCountry,
        request.originAddress,
        true,  // isOrigin
        request.includePreCarriage
      );

      const destPort = getPortLocation(
        request.destinationCity,
        request.destinationCountry,
        request.destinationAddress,
        false, // isOrigin
        request.includeOnCarriage
      );

      if (!originPort || !destPort) {
        const missingPort = !originPort ? `${request.originCity}, ${request.originCountry}` : `${request.destinationCity}, ${request.destinationCountry}`;
        throw new Error(`Could not find port for: ${missingPort}. Please use a major port city or contact support.`);
      }

      functions.logger.info('Maersk port mapping', {
        origin: formatPortLocation(originPort),
        destination: formatPortLocation(destPort),
      });

      // Extract UN Location Codes (5 characters)
      const placeOfReceipt = originPort.unlocode.toUpperCase();
      const placeOfDelivery = destPort.unlocode.toUpperCase();

      // Map container type to ISO equipment code
      const isoEquipmentCode = this.mapContainerTypeToISO(request.containerType);
      const cargoType = request.containerType.includes('reefer') ? 'REEF' : 'DRY';

      // Prepare query parameters for DCSA API
      const params: any = {
        placeOfReceipt,
        placeOfDelivery,
        departureStartDate: request.pickupDate,
        cargoType,
        ISOEquipmentCode: isoEquipmentCode,
      };

      // Add optional parameters
      if (request.includePreCarriage || request.includeOnCarriage) {
        params.receiptTypeAtOrigin = request.includePreCarriage ? 'SD' : 'CY';
        params.deliveryTypeAtDestination = request.includeOnCarriage ? 'SD' : 'CY';
      }

      // Calculate end date (4 weeks from start date)
      const startDate = new Date(request.pickupDate);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 28);
      params.departureEndDate = endDate.toISOString().split('T')[0];

      functions.logger.info('Requesting DCSA schedules from Maersk', {
        params,
        originPort: { code: placeOfReceipt, city: originPort.city },
        destPort: { code: placeOfDelivery, city: destPort.city },
        hasConsumerKey: !!this.credentials.consumerKey,
        consumerKeyLength: this.credentials.consumerKey?.length || 0
      });

      const response = await this.axiosInstance.get(
        this.schedulesURL,
        { params }
      );

      functions.logger.info('Maersk API response', {
        status: response.status,
        hasData: !!response.data,
        routeCount: Array.isArray(response.data) ? response.data.length : 0,
      });

      // Transform Maersk response to our format
      return this.transformResponse(response.data, request);

    } catch (error: any) {
      functions.logger.error('Error getting Maersk quote:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        message: error.response?.data?.message || error.message,
        data: error.response?.data,
        headers: error.response?.headers,
        requestUrl: error.config?.url,
        requestHeaders: error.config?.headers,
      });

      // Extract error message from Maersk API response
      let errorMessage = error.message;
      if (error.response?.data?.error && Array.isArray(error.response.data.error)) {
        const maerskError = error.response.data.error[0];
        errorMessage = maerskError?.message || errorMessage;
      }

      throw new Error(`Maersk API error: ${errorMessage}`);
    }
  }

  /**
   * Map standard container types to ISO equipment codes (ISO 6346)
   * Format: 2 digits (size/height) + 1 letter (type) + 1 digit (specific characteristics)
   * Reference: ISO 6346 standard and BIC code registry
   */
  private mapContainerTypeToISO(type: string): string {
    const typeMap: Record<string, string> = {
      '20ft': '22G1',        // 20ft GP with passive vents (standard)
      '40ft': '42G1',        // 40ft GP with passive vents (standard)
      '40ft-hc': '45G1',     // 40ft High Cube GP with passive vents
      '20ft-reefer': '22R0', // 20ft Refrigerated ONLY (most common)
      '40ft-reefer': '42R0', // 40ft Refrigerated ONLY (most common)
      'open-top': '42U0',    // 40ft Open Top basic
      'flat-rack': '42P0',   // 40ft Platform/Flat Rack basic
    };
    return typeMap[type] || '42G1'; // Default to 40ft GP (Maersk default)
  }

  /**
   * Transform Maersk DCSA API response to our standard format
   */
  private transformResponse(data: any, originalRequest: QuoteRequest): CarrierQuote {
    functions.logger.info('Maersk DCSA API response received', {
      hasData: !!data,
      routeCount: Array.isArray(data) ? data.length : 0
    });

    // DCSA API returns an array of routes
    const routes = Array.isArray(data) ? data : [];

    if (routes.length === 0) {
      throw new Error('No routes available for this route');
    }

    // Take the first route (routes are typically sorted by departure date)
    const route = routes[0];

    // Extract transport legs (DCSA uses 'legs' not 'transportLegs')
    const legs = route.legs || [];

    // Get vessel information from the first ocean leg
    const oceanLeg = legs.find((leg: any) => leg.transport?.modeOfTransport === 'VESSEL');

    // Extract vessel details from the proper location in DCSA structure
    const vessel = oceanLeg?.transport?.vessel;
    const vesselName = vessel?.name || 'Maersk Vessel';
    const vesselIMO = vessel?.vesselIMONumber || null;

    // Extract service information from servicePartners
    const servicePartner = oceanLeg?.transport?.servicePartners?.[0];
    const serviceName = servicePartner?.carrierServiceName || null;
    const voyageNumber = servicePartner?.carrierExportVoyageNumber || servicePartner?.carrierImportVoyageNumber || null;

    // Extract departure and arrival information from legs
    const firstLeg = legs[0];
    const lastLeg = legs[legs.length - 1];

    const departureDate = firstLeg?.departure?.dateTime?.split('T')[0] ||
                         this.addDays(originalRequest.pickupDate, 3);
    const arrivalDate = lastLeg?.arrival?.dateTime?.split('T')[0] ||
                       this.addDays(departureDate, route.transitTime || 20);

    // Use transit time from API or calculate it
    const transitDays = route.transitTime ||
                       this.calculateTransitDays(departureDate, arrivalDate);

    // Format cut-off times if available (DCSA structure)
    const cutOffInfo = route.cutOffTimes?.map((cutOff: any) => ({
      type: cutOff.cutOffDateTimeCode,
      dateTime: cutOff.cutOffDateTime,
    })) || [];

    // Extract gate-in deadline (Container Gate-in Deadline at the Load Port)
    // Common codes: DCO (Documentation), VGM (Verified Gross Mass), FCO (Full Container Load)
    const gateInCutoff = cutOffInfo.find((cutOff: any) =>
      cutOff.type === 'FCO' || cutOff.type === 'VGM' || cutOff.type?.includes('Gate')
    );
    const gateInDeadline = gateInCutoff?.dateTime || null;

    // Extract document cutoff
    const docCutoff = cutOffInfo.find((cutOff: any) =>
      cutOff.type === 'DCO' || cutOff.type?.includes('Document')
    );
    const documentCutoff = docCutoff?.dateTime || null;

    // Log extracted information for debugging
    functions.logger.info('Extracted Maersk schedule details', {
      vesselName,
      vesselIMO,
      gateInDeadline,
      documentCutoff,
      serviceName,
      voyageNumber: oceanLeg?.voyageNumber,
      cutOffCount: cutOffInfo.length,
      cutOffTypes: cutOffInfo.map((c: any) => c.type),
    });

    // Note: DCSA API doesn't include pricing
    // Pricing must be obtained from a separate Rates API or manual configuration
    // We don't include pricing fields when they're not available

    // Filter out undefined values from metadata (Firestore doesn't accept undefined)
    const metadata: any = {
      routingReference: route.routingReference || null,
      solutionNumber: route.solutionNumber || null,
      placeOfReceipt: route.placeOfReceipt?.UNLocationCode || null,
      placeOfDelivery: route.placeOfDelivery?.UNLocationCode || null,
      receiptType: route.receiptTypeAtOrigin || null,
      deliveryType: route.deliveryTypeAtDestination || null,
      vesselIMONumber: vesselIMO || null,
      transportLegs: legs.map((leg: any) => ({
        mode: leg.transport?.modeOfTransport || null,
        departure: {
          location: leg.departure?.location?.UNLocationCode || null,
          date: leg.departure?.dateTime || null,
        },
        arrival: {
          location: leg.arrival?.location?.UNLocationCode || null,
          date: leg.arrival?.dateTime || null,
        },
        vesselName: leg.transport?.vessel?.name || null,
        voyageNumber: leg.transport?.servicePartners?.[0]?.carrierExportVoyageNumber || null,
      })),
      cutOffTimes: cutOffInfo,
    };

    return {
      carrier: 'Maersk',
      logo: 'https://www.maersk.com/~/media/maersk/images/logos/maersk-logo.svg',
      // Omit pricing - not available from DCSA Schedules API
      transitTime: `${transitDays} days`,
      departureDate,
      arrivalDate,
      vessel: vesselName,
      validUntil: this.addDays(new Date().toISOString(), 7),

      // Additional schedule details (all must be null, not undefined)
      gateInDeadline: gateInDeadline || null,
      documentCutoff: documentCutoff || null,
      vesselIMO: vesselIMO || null,
      voyageNumber: voyageNumber || null,
      serviceName: serviceName || null,

      metadata,
    };
  }

  /**
   * Calculate transit time in days between two dates
   */
  private calculateTransitDays(startDate: string, endDate: string): number {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays || 20; // Default to 20 days if calculation fails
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
