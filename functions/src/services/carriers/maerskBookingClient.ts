/**
 * Maersk Ocean Booking v2 (DCSA) Client
 * Implements booking creation, retrieval, amendment, and cancellation
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import {
  CreateBookingRequest,
  CreateBookingResponse,
  Booking,
  BookingCreationStatus,
  UpdateBookingRequest,
  CancelBookingRequest,
  ErrorResponse,
  ServiceType,
  CargoMovementType,
  DocumentParties,
  ShipmentLocation,
  RequestedEquipment,
  ISOEquipmentCode,
  Reference,
  PartyContactDetail,
} from './maerskBookingTypes';

export interface MaerskBookingCredentials {
  consumerKey: string;
  consumerSecret: string;
  environment?: 'production' | 'stage' | 'test';
}

interface OAuthToken {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope?: string;
}

interface TokenCache {
  token: string;
  expiresAt: number;
}

export class MaerskBookingClient {
  private axiosInstance: AxiosInstance;
  private credentials: MaerskBookingCredentials;
  private tokenCache: TokenCache | null = null;
  private baseUrl: string;
  private oauthUrl: string;

  constructor(credentials: MaerskBookingCredentials) {
    this.credentials = credentials;

    // Set URLs based on environment
    const env = credentials.environment || 'production';
    switch (env) {
      case 'stage':
        this.baseUrl = 'https://api-stage.maersk.com/booking/ocean/dcsa';
        this.oauthUrl = 'https://api-stage.maersk.com/oauth2/access_token';
        break;
      case 'test':
        this.baseUrl = 'https://api-cdt.maersk.com/booking/ocean/dcsa';
        this.oauthUrl = 'https://api-cdt.maersk.com/oauth2/access_token';
        break;
      default:
        this.baseUrl = 'https://api.maersk.com/booking/ocean/dcsa';
        this.oauthUrl = 'https://api.maersk.com/oauth2/access_token';
    }

    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'Consumer-Key': this.credentials.consumerKey,
        'API-Version': '2',
        'Carrier-Extensions-Version': '2'
      }
    });

    // Add request interceptor to add auth token
    this.axiosInstance.interceptors.request.use(
      async (config) => {
        const token = await this.getValidToken();
        config.headers.Authorization = `Bearer ${token}`;
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Add response interceptor for error handling
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        const errorResponse = this.parseErrorResponse(error);
        return Promise.reject(errorResponse);
      }
    );
  }

  /**
   * Get a valid OAuth token, refreshing if necessary
   */
  private async getValidToken(): Promise<string> {
    // Check if we have a cached token that's still valid
    if (this.tokenCache && this.tokenCache.expiresAt > Date.now() + 60000) {
      return this.tokenCache.token;
    }

    // Request new token
    try {
      const response = await axios.post<OAuthToken>(
        this.oauthUrl,
        new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: this.credentials.consumerKey,
          client_secret: this.credentials.consumerSecret
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );

      // Cache the token
      this.tokenCache = {
        token: response.data.access_token,
        expiresAt: Date.now() + (response.data.expires_in * 1000)
      };

      return response.data.access_token;
    } catch (error) {
      console.error('Failed to get OAuth token:', error);
      throw new Error('Authentication failed');
    }
  }

  /**
   * Parse error responses into a standard format
   */
  private parseErrorResponse(error: AxiosError): ErrorResponse | Error {
    if (error.response?.data) {
      const data = error.response.data as any;
      if (data.errors && Array.isArray(data.errors)) {
        return data as ErrorResponse;
      }
    }

    // Fallback error
    return new Error(
      error.response?.statusText ||
      error.message ||
      'An unknown error occurred'
    );
  }

  /**
   * Create a new booking
   */
  async createBooking(request: CreateBookingRequest): Promise<CreateBookingResponse> {
    try {
      const response = await this.axiosInstance.post<CreateBookingResponse>(
        '/v2/bookings',
        request
      );
      return response.data;
    } catch (error) {
      console.error('Failed to create booking:', error);
      throw error;
    }
  }

  /**
   * Get booking details
   */
  async getBooking(bookingReference: string, amendedContent: boolean = false): Promise<Booking | BookingCreationStatus> {
    try {
      const params = amendedContent ? { amendedContent: 'true' } : {};
      const response = await this.axiosInstance.get<Booking | BookingCreationStatus>(
        `/v2/bookings/${bookingReference}`,
        { params }
      );
      return response.data;
    } catch (error) {
      console.error('Failed to get booking:', error);
      throw error;
    }
  }

  /**
   * Update/amend a booking
   */
  async updateBooking(bookingReference: string, request: UpdateBookingRequest): Promise<void> {
    try {
      await this.axiosInstance.put(
        `/v2/bookings/${bookingReference}`,
        request
      );
    } catch (error) {
      console.error('Failed to update booking:', error);
      throw error;
    }
  }

  /**
   * Cancel a booking
   */
  async cancelBooking(bookingReference: string, request: CancelBookingRequest): Promise<void> {
    try {
      await this.axiosInstance.patch(
        `/v2/bookings/${bookingReference}`,
        request
      );
    } catch (error) {
      console.error('Failed to cancel booking:', error);
      throw error;
    }
  }

  /**
   * Helper function to build a booking request from schedule data
   */
  buildBookingFromSchedule(
    scheduleData: any,
    customerData: {
      serviceContractReference?: string;
      contractQuotationReference?: string;
      bookingAgentCode: string;
      serviceContractOwnerCode: string;
      bookingOfficeUNLocationCode: string;
      shipperDetails?: any;
      consigneeDetails?: any;
      commodityDescription: string;
      commodityHSCode?: string;
      containerQuantity: number;
      weightKg: number;
      includePreCarriage: boolean;
      includeOnCarriage: boolean;
    }
  ): CreateBookingRequest {
    // Map container type to ISO code
    const containerTypeToISO: Record<string, ISOEquipmentCode> = {
      '20ft': '22G1',
      '40ft': '42G1',
      '40ft-hc': '45G1',
      '20ft-reefer': '22R1',
      '40ft-reefer': '42R1',
      '40ft-hc-reefer': '45R1'
    };

    // Determine service types based on pre/on-carriage
    const receiptType: ServiceType = customerData.includePreCarriage ? 'SD' : 'CY';
    const deliveryType: ServiceType = customerData.includeOnCarriage ? 'SD' : 'CY';

    // Build document parties
    const documentParties: DocumentParties = {
      bookingAgent: {
        partyName: customerData.bookingAgentCode,
        identifyingCodes: [{
          codeListProvider: 'DCSA',
          partyCode: customerData.bookingAgentCode,
          codeListName: 'CMD'
        }]
      },
      serviceContractOwner: {
        partyName: customerData.serviceContractOwnerCode,
        identifyingCodes: [{
          codeListProvider: 'DCSA',
          partyCode: customerData.serviceContractOwnerCode,
          codeListName: 'CMD'
        }]
      },
      carrierBookingOffice: {
        partyName: 'Maersk Booking Office',
        UNLocationCode: customerData.bookingOfficeUNLocationCode
      }
    };

    // Add shipper if provided
    if (customerData.shipperDetails) {
      documentParties.shipper = {
        partyName: customerData.shipperDetails.name,
        address: customerData.shipperDetails.address,
        partyContactDetails: customerData.shipperDetails.contactDetails
      };
    }

    // Add consignee if provided
    if (customerData.consigneeDetails) {
      documentParties.consignee = {
        partyName: customerData.consigneeDetails.name,
        address: customerData.consigneeDetails.address,
        partyContactDetails: customerData.consigneeDetails.contactDetails
      };
    }

    // Build shipment locations
    const shipmentLocations: ShipmentLocation[] = [
      {
        location: {
          UNLocationCode: scheduleData.placeOfReceipt || scheduleData.portOfLoading
        },
        locationTypeCode: 'PRE'
      },
      {
        location: {
          UNLocationCode: scheduleData.portOfLoading
        },
        locationTypeCode: 'POL'
      },
      {
        location: {
          UNLocationCode: scheduleData.portOfDischarge
        },
        locationTypeCode: 'POD'
      },
      {
        location: {
          UNLocationCode: scheduleData.placeOfDelivery || scheduleData.portOfDischarge
        },
        locationTypeCode: 'PDE'
      }
    ];

    // Build requested equipment
    const requestedEquipments: RequestedEquipment[] = [{
      ISOEquipmentCode: containerTypeToISO[scheduleData.containerType] || '42G1',
      units: customerData.containerQuantity,
      isShipperOwned: false,
      cargoGrossWeight: {
        value: customerData.weightKg,
        unit: 'KGM'
      },
      commodities: [{
        commodityType: customerData.commodityDescription,
        HSCodes: customerData.commodityHSCode ? [customerData.commodityHSCode] : undefined
      }]
    }];

    // Build the booking request
    const bookingRequest: CreateBookingRequest = {
      // Service types
      receiptTypeAtOrigin: receiptType,
      deliveryTypeAtDestination: deliveryType,
      cargoMovementTypeAtOrigin: 'FCL',
      cargoMovementTypeAtDestination: 'FCL',

      // Contract reference
      ...(customerData.serviceContractReference
        ? { serviceContractReference: customerData.serviceContractReference }
        : { contractQuotationReference: customerData.contractQuotationReference }),

      // Vessel/voyage from schedule
      vessel: scheduleData.vesselName ? {
        name: scheduleData.vesselName,
        vesselIMONumber: scheduleData.vesselIMO
      } : undefined,
      carrierServiceCode: scheduleData.serviceCode,
      carrierExportVoyageNumber: scheduleData.voyageNumber,
      expectedDepartureDate: scheduleData.departureDate,
      expectedArrivalAtPlaceOfDeliveryStartDate: scheduleData.arrivalDate,
      expectedArrivalAtPlaceOfDeliveryEndDate: scheduleData.arrivalDate,

      // Equipment settings
      isEquipmentSubstitutionAllowed: false,
      isPartialLoadAllowed: true,

      // Parties and locations
      documentParties,
      shipmentLocations,
      requestedEquipments,

      // Maersk extensions
      carrierProprietaryAttributes: {
        cargoTypes: scheduleData.containerType?.includes('reefer') ? ['REEFER'] : ['DRY']
      }
    };

    return bookingRequest;
  }

  /**
   * Poll booking status until confirmed or failed
   */
  async pollBookingStatus(
    bookingReference: string,
    maxAttempts: number = 30,
    intervalMs: number = 10000
  ): Promise<Booking> {
    let attempts = 0;

    while (attempts < maxAttempts) {
      try {
        const booking = await this.getBooking(bookingReference);

        // Check if it's a full booking (has status)
        if ('bookingStatus' in booking && booking.bookingStatus) {
          // Check for terminal states
          if (['CONFIRMED', 'REJECTED', 'DECLINED', 'CANCELLED'].includes(booking.bookingStatus)) {
            return booking as Booking;
          }
        }

        // Wait before next attempt
        await new Promise(resolve => setTimeout(resolve, intervalMs));
        attempts++;
      } catch (error) {
        console.error(`Polling attempt ${attempts + 1} failed:`, error);
        attempts++;

        if (attempts >= maxAttempts) {
          throw new Error('Max polling attempts reached');
        }

        await new Promise(resolve => setTimeout(resolve, intervalMs));
      }
    }

    throw new Error('Booking confirmation timeout');
  }

  /**
   * Create a booking and wait for confirmation
   */
  async createAndConfirmBooking(
    request: CreateBookingRequest,
    pollOptions?: { maxAttempts?: number; intervalMs?: number }
  ): Promise<Booking> {
    // Create the booking
    const createResponse = await this.createBooking(request);
    const bookingReference = createResponse.carrierBookingRequestReference;

    console.log('Booking created with reference:', bookingReference);
    console.log('Preliminary reference:', createResponse.carrierProprietaryAttributes?.preliminaryCarrierBookingReference);

    // Poll for confirmation
    const confirmedBooking = await this.pollBookingStatus(
      bookingReference,
      pollOptions?.maxAttempts,
      pollOptions?.intervalMs
    );

    return confirmedBooking;
  }
}

export default MaerskBookingClient;