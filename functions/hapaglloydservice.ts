import { BaseCarrierService } from '../BaseCarrierService';
import { 
  QuoteRequest, 
  QuoteResponse, 
  CarrierConfig,
  PricingDetails,
  RouteDetails,
  ScheduleDetails,
  ContainerSpecification
} from '../../types';
import { logDebug, logError } from '../../utils/logger';
import * as dayjs from 'dayjs';

export class HapagLloydService extends BaseCarrierService {
  private readonly apiVersion = 'v1';
  private readonly quickQuoteEndpoint = '/quotes/quick';
  private readonly quickQuoteSpotEndpoint = '/quotes/quick-spot';
  private readonly scheduleEndpoint = '/schedules';
  private readonly trackingEndpoint = '/tracking';
  
  constructor(config: CarrierConfig) {
    super(config);
  }
  
  protected transformRequest(request: QuoteRequest): any {
    // Transform to Hapag-Lloyd API format
    const hapagRequest = {
      placeOfReceipt: this.transformLocation(request.origin),
      placeOfDelivery: this.transformLocation(request.destination),
      containers: this.transformContainers(request.containers),
      commodity: {
        description: request.cargo.description,
        hsCode: request.cargo.hsCode,
        weight: this.calculateTotalWeight(request.containers),
        weightUnit: 'KG',
      },
      requestedDepartureDate: request.departureDate || dayjs().add(7, 'days').toISOString(),
      customerReference: request.customerReference,
      isSpotQuote: request.isSpotQuote,
      serviceMode: request.serviceLevel || 'STANDARD',
      includeTransshipments: true,
      includeSurcharges: true,
    };
    
    // Add special requirements if any
    if (request.specialRequirements && request.specialRequirements.length > 0) {
      hapagRequest['specialRequirements'] = request.specialRequirements;
    }
    
    // Add hazmat details if present
    const hazmatContainer = request.containers.find(c => c.hazmat);
    if (hazmatContainer?.hazmat) {
      hapagRequest['dangerousGoods'] = {
        unNumber: hazmatContainer.hazmat.unNumber,
        imoClass: hazmatContainer.hazmat.imoClass,
        packingGroup: hazmatContainer.hazmat.packingGroup,
        flashPoint: hazmatContainer.hazmat.flashPoint,
        emergencyContact: hazmatContainer.hazmat.emergencyContact,
      };
    }
    
    logDebug('Hapag-Lloyd request transformed', { hapagRequest });
    return hapagRequest;
  }
  
  private transformLocation(location: any): any {
    if (location.unlocode) {
      return {
        type: 'UNLOCODE',
        code: location.unlocode,
      };
    } else if (location.portName) {
      return {
        type: 'PORT',
        name: location.portName,
        countryCode: location.countryCode,
      };
    } else if (location.address) {
      return {
        type: 'DOOR',
        address: {
          street: location.address.street,
          city: location.address.city,
          postalCode: location.address.postalCode,
          countryCode: location.countryCode,
        },
      };
    }
    
    return {
      type: 'CITY',
      name: location.cityName,
      countryCode: location.countryCode,
    };
  }
  
  private transformContainers(containers: ContainerSpecification[]): any[] {
    return containers.map(container => {
      const hapagContainer: any = {
        type: this.mapContainerType(container.type),
        quantity: container.quantity,
        weight: container.weight,
        weightUnit: container.weightUnit || 'KG',
      };
      
      if (container.volume) {
        hapagContainer.volume = container.volume;
        hapagContainer.volumeUnit = container.volumeUnit || 'CBM';
      }
      
      if (container.isReefer && container.reeferSettings) {
        hapagContainer.reeferSettings = {
          temperature: container.reeferSettings.temperature,
          temperatureUnit: container.reeferSettings.temperatureUnit,
          humidity: container.reeferSettings.humidity,
          ventilation: container.reeferSettings.ventilation,
        };
      }
      
      return hapagContainer;
    });
  }
  
  private mapContainerType(type: string): string {
    // Map standard types to Hapag-Lloyd specific codes
    const typeMap: Record<string, string> = {
      '20DRY': '22G0',
      '40DRY': '42G0',
      '40HDRY': '45G0',
      '20REEFER': '22R0',
      '40REEFER': '42R0',
      '40HREEFER': '45R0',
      '20OPENTOP': '22U0',
      '40OPENTOP': '42U0',
      '20FLATRACK': '22P0',
      '40FLATRACK': '42P0',
      '45HDRY': '45G0',
    };
    
    return typeMap[type] || type;
  }
  
  private calculateTotalWeight(containers: ContainerSpecification[]): number {
    return containers.reduce((total, container) => {
      return total + (container.weight * container.quantity);
    }, 0);
  }
  
  protected async makeApiCall(request: any): Promise<any> {
    const endpoint = request.isSpotQuote 
      ? this.quickQuoteSpotEndpoint 
      : this.quickQuoteEndpoint;
    
    try {
      const response = await this.httpClient.post(
        `${this.apiVersion}${endpoint}`,
        request
      );
      
      return response.data;
    } catch (error: any) {
      logError('Hapag-Lloyd API call failed', error);
      
      // Handle specific error codes
      if (error.status === 404) {
        throw new Error('No routes available for the specified origin/destination');
      } else if (error.status === 400) {
        throw new Error('Invalid request parameters: ' + (error.data?.message || 'Unknown error'));
      }
      
      throw error;
    }
  }
  
  protected transformResponse(response: any, originalRequest: QuoteRequest): QuoteResponse {
    // Transform Hapag-Lloyd response to standard format
    const quoteResponse: QuoteResponse = {
      quoteId: response.quoteNumber || response.referenceNumber,
      requestId: originalRequest.requestId,
      carrier: {
        name: 'Hapag-Lloyd',
        scac: 'HLCU',
        logo: 'https://www.hapag-lloyd.com/content/dam/website/images/logos/hapag-lloyd-logo.svg',
        rating: 4.5,
      },
      status: this.mapQuoteStatus(response.status),
      validUntil: response.validityDate || dayjs().add(3, 'days').toISOString(),
      pricing: this.transformPricing(response.pricing || response),
      route: this.transformRoute(response.routing || response),
      estimatedTransitTime: response.transitTime || response.estimatedTransitDays,
      equipment: {
        available: response.equipmentAvailable !== false,
        containers: this.transformEquipmentAvailability(response.equipment || []),
      },
      bookingLink: response.bookingLink || `https://www.hapag-lloyd.com/booking?quote=${response.quoteNumber}`,
      metadata: {
        originalQuoteNumber: response.quoteNumber,
        service: response.service,
        vessel: response.vesselName,
        voyage: response.voyageNumber,
      },
    };
    
    // Add errors if any
    if (response.warnings || response.errors) {
      quoteResponse.errors = [
        ...(response.warnings || []).map((w: any) => ({
          code: w.code,
          message: w.message,
          severity: 'WARNING' as const,
        })),
        ...(response.errors || []).map((e: any) => ({
          code: e.code,
          message: e.message,
          severity: 'ERROR' as const,
        })),
      ];
    }
    
    return quoteResponse;
  }
  
  private mapQuoteStatus(status: string): 'SUCCESS' | 'PENDING' | 'FAILED' | 'EXPIRED' {
    switch (status?.toUpperCase()) {
      case 'CONFIRMED':
      case 'VALID':
        return 'SUCCESS';
      case 'PENDING':
      case 'PROCESSING':
        return 'PENDING';
      case 'EXPIRED':
        return 'EXPIRED';
      case 'FAILED':
      case 'ERROR':
      default:
        return 'FAILED';
    }
  }
  
  private transformPricing(pricing: any): PricingDetails {
    return {
      currency: pricing.currency || 'USD',
      totalAmount: pricing.totalAmount || pricing.total || 0,
      baseFreight: pricing.oceanFreight || pricing.baseRate || 0,
      surcharges: this.transformSurcharges(pricing.surcharges || []),
      taxes: pricing.taxes ? this.transformTaxes(pricing.taxes) : undefined,
      discounts: pricing.discounts ? this.transformDiscounts(pricing.discounts) : undefined,
      paymentTerms: pricing.paymentTerms || 'PREPAID',
    };
  }
  
  private transformSurcharges(surcharges: any[]): any[] {
    return surcharges.map(surcharge => ({
      type: surcharge.type || surcharge.code,
      description: surcharge.description || surcharge.name,
      amount: surcharge.amount || surcharge.value,
      currency: surcharge.currency || 'USD',
      basis: surcharge.basis || surcharge.unit || 'PER_CONTAINER',
    }));
  }
  
  private transformTaxes(taxes: any[]): any[] {
    return taxes.map(tax => ({
      type: tax.type || tax.code,
      rate: tax.rate || tax.percentage,
      amount: tax.amount || tax.value,
      currency: tax.currency || 'USD',
    }));
  }
  
  private transformDiscounts(discounts: any[]): any[] {
    return discounts.map(discount => ({
      type: discount.type || discount.code,
      description: discount.description || discount.name,
      amount: discount.amount || discount.value || 0,
      percentage: discount.percentage || discount.rate,
    }));
  }
  
  private transformRoute(routing: any): RouteDetails {
    return {
      origin: {
        port: routing.origin?.port || routing.pol,
        terminal: routing.origin?.terminal,
        unlocode: routing.origin?.unlocode || routing.polCode,
        country: routing.origin?.country || routing.polCountry,
        departureDate: routing.origin?.departureDate || routing.etd,
      },
      destination: {
        port: routing.destination?.port || routing.pod,
        terminal: routing.destination?.terminal,
        unlocode: routing.destination?.unlocode || routing.podCode,
        country: routing.destination?.country || routing.podCountry,
        arrivalDate: routing.destination?.arrivalDate || routing.eta,
      },
      vessels: this.transformVessels(routing.vessels || [routing]),
      transshipments: this.transformTransshipments(routing.transshipments || []),
      totalDistance: routing.distance || routing.nauticalMiles,
      schedule: this.transformSchedule(routing.schedule || routing),
    };
  }
  
  private transformVessels(vessels: any[]): any[] {
    return vessels.map(vessel => ({
      name: vessel.name || vessel.vesselName,
      imo: vessel.imo || vessel.imoNumber,
      voyage: vessel.voyage || vessel.voyageNumber,
      flag: vessel.flag || vessel.flagCountry,
      operator: vessel.operator || 'Hapag-Lloyd',
    }));
  }
  
  private transformTransshipments(transshipments: any[]): any[] {
    return transshipments.map(port => ({
      port: port.port || port.name,
      terminal: port.terminal,
      unlocode: port.unlocode || port.code,
      country: port.country,
      arrivalDate: port.arrivalDate || port.eta,
      departureDate: port.departureDate || port.etd,
    }));
  }
  
  private transformSchedule(schedule: any): ScheduleDetails {
    return {
      cutoffDate: schedule.cargoCutoff || schedule.cutoff,
      vgmCutoff: schedule.vgmCutoff,
      documentCutoff: schedule.documentCutoff,
      departureDate: schedule.departureDate || schedule.etd,
      arrivalDate: schedule.arrivalDate || schedule.eta,
      service: schedule.service || schedule.serviceName,
      weeklyFrequency: schedule.weeklyFrequency || schedule.frequency,
    };
  }
  
  private transformEquipmentAvailability(equipment: any[]): any[] {
    return equipment.map(eq => ({
      type: this.reverseMapContainerType(eq.type || eq.containerType),
      available: eq.available || eq.availableQuantity || 0,
      allocated: eq.allocated || eq.allocatedQuantity || 0,
    }));
  }
  
  private reverseMapContainerType(hapagType: string): string {
    // Reverse map Hapag-Lloyd codes to standard types
    const reverseMap: Record<string, string> = {
      '22G0': '20DRY',
      '42G0': '40DRY',
      '45G0': '40HDRY',
      '22R0': '20REEFER',
      '42R0': '40REEFER',
      '45R0': '40HREEFER',
      '22U0': '20OPENTOP',
      '42U0': '40OPENTOP',
      '22P0': '20FLATRACK',
      '42P0': '40FLATRACK',
    };
    
    return reverseMap[hapagType] || hapagType;
  }
  
  protected async getScheduleFromCarrier(
    origin: string, 
    destination: string, 
    departureDate?: string
  ): Promise<any> {
    const params: any = {
      origin,
      destination,
    };
    
    if (departureDate) {
      params.departureDate = departureDate;
      params.dateRange = 7; // +/- 7 days
    }
    
    const response = await this.httpClient.get(
      `${this.apiVersion}${this.scheduleEndpoint}`,
      { params }
    );
    
    return response.data;
  }
  
  protected async trackShipmentFromCarrier(
    trackingNumber: string,
    type: 'CONTAINER' | 'BL' | 'BOOKING'
  ): Promise<any> {
    const endpoint = `${this.apiVersion}${this.trackingEndpoint}/${type.toLowerCase()}/${trackingNumber}`;
    
    const response = await this.httpClient.get(endpoint);
    
    return response.data;
  }
}

export default HapagLloydService;