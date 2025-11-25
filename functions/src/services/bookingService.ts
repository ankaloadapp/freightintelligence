/**
 * Booking Service
 * Handles all booking-related operations across carriers
 */

import * as admin from 'firebase-admin';
import { MaerskBookingClient } from './carriers/maerskBookingClient';
import {
  CreateBookingRequest,
  Booking,
  UpdateBookingRequest,
  CancelBookingRequest,
} from './carriers/maerskBookingTypes';

export interface BookingRequest {
  // User info
  userId: string;
  userEmail: string;

  // Carrier selection
  carrier: 'maersk' | 'msc' | 'cmacgm' | 'hapagLloyd' | 'oocl';

  // Schedule reference (from quote/schedule selection)
  scheduleReference?: {
    quoteId?: string;
    scheduleData?: any;
    vesselIMO?: string;
    voyageNumber?: string;
    serviceName?: string;
    departureDate?: string;
    arrivalDate?: string;
  };

  // Contract details
  bookingType: 'contract' | 'spot';
  serviceContractReference?: string;
  contractQuotationReference?: string;

  // Customer codes
  bookingAgentCode: string;
  serviceContractOwnerCode: string;
  bookingOfficeUNLocationCode: string;

  // Parties
  shipper: {
    name: string;
    address: {
      street: string;
      city: string;
      postCode?: string;
      stateRegion?: string;
      countryCode: string;
    };
    contactDetails: {
      name: string;
      phone?: string;
      email?: string;
    };
    taxId?: string;
  };

  consignee: {
    name: string;
    address: {
      street: string;
      city: string;
      postCode?: string;
      stateRegion?: string;
      countryCode: string;
    };
    contactDetails: {
      name: string;
      phone?: string;
      email?: string;
    };
    taxId?: string;
  };

  // Cargo details
  commodity: {
    description: string;
    hsCode?: string;
    maerskCode?: string;
  };

  // Equipment
  containerType: string;
  containerQuantity: number;
  weightKg: number;
  isReefer?: boolean;
  reeferSettings?: {
    temperature: number;
    temperatureUnit: 'CEL' | 'FAH';
    humidity?: number;
    ventilation?: number;
  };

  // Service options
  includePreCarriage: boolean;
  includeOnCarriage: boolean;

  // Locations
  placeOfReceipt?: string; // UN/LOCODE
  portOfLoading: string; // UN/LOCODE
  portOfDischarge: string; // UN/LOCODE
  placeOfDelivery?: string; // UN/LOCODE

  // Additional references
  customerReference?: string;
  purchaseOrderNumber?: string;
  specialInstructions?: string;
}

export interface BookingResponse {
  bookingId: string;
  carrierBookingReference?: string;
  preliminaryReference?: string;
  status: string;
  carrier: string;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
  bookingData: any;
  error?: string;
}

export class BookingService {
  private static get db() {
    return admin.firestore();
  }

  /**
   * Create a new booking
   */
  static async createBooking(request: BookingRequest): Promise<BookingResponse> {
    try {
      // Create booking document in Firestore
      const bookingDoc = {
        userId: request.userId,
        userEmail: request.userEmail,
        carrier: request.carrier,
        status: 'pending',
        bookingRequest: request,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      const bookingRef = await this.db.collection('bookings').add(bookingDoc);
      const bookingId = bookingRef.id;

      // Process based on carrier
      let result: any;
      switch (request.carrier) {
        case 'maersk':
          result = await this.createMaerskBooking(request, bookingId);
          break;
        default:
          throw new Error(`Carrier ${request.carrier} not yet supported for bookings`);
      }

      // Update booking with result
      await this.db.collection('bookings').doc(bookingId).update({
        ...result,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return {
        bookingId,
        ...result,
        createdAt: admin.firestore.Timestamp.now(),
        updatedAt: admin.firestore.Timestamp.now(),
      };
    } catch (error) {
      console.error('Failed to create booking:', error);
      throw error;
    }
  }

  /**
   * Create a Maersk booking
   */
  private static async createMaerskBooking(request: BookingRequest, bookingId: string): Promise<any> {
    try {
      // Get user's Maersk credentials
      const userDoc = await this.db.collection('users').doc(request.userId).get();
      const userData = userDoc.data();
      const maerskCreds = userData?.carrierApiKeys?.maersk;

      if (!maerskCreds?.consumerKey || !maerskCreds?.consumerSecret) {
        throw new Error('Maersk API credentials not configured');
      }

      // Initialize Maersk client
      const client = new MaerskBookingClient({
        consumerKey: maerskCreds.consumerKey,
        consumerSecret: maerskCreds.consumerSecret,
        environment: process.env.NODE_ENV === 'production' ? 'production' : 'stage',
      });

      // Build Maersk booking request
      const maerskRequest = client.buildBookingFromSchedule(
        request.scheduleReference?.scheduleData || {
          vesselName: request.scheduleReference?.scheduleData?.vessel,
          vesselIMO: request.scheduleReference?.vesselIMO,
          voyageNumber: request.scheduleReference?.voyageNumber,
          serviceCode: request.scheduleReference?.serviceName,
          departureDate: request.scheduleReference?.departureDate,
          arrivalDate: request.scheduleReference?.arrivalDate,
          portOfLoading: request.portOfLoading,
          portOfDischarge: request.portOfDischarge,
          placeOfReceipt: request.placeOfReceipt || request.portOfLoading,
          placeOfDelivery: request.placeOfDelivery || request.portOfDischarge,
          containerType: request.containerType,
        },
        {
          serviceContractReference: request.serviceContractReference,
          contractQuotationReference: request.contractQuotationReference,
          bookingAgentCode: request.bookingAgentCode,
          serviceContractOwnerCode: request.serviceContractOwnerCode,
          bookingOfficeUNLocationCode: request.bookingOfficeUNLocationCode,
          shipperDetails: {
            name: request.shipper.name,
            address: request.shipper.address,
            contactDetails: [request.shipper.contactDetails],
          },
          consigneeDetails: {
            name: request.consignee.name,
            address: request.consignee.address,
            contactDetails: [request.consignee.contactDetails],
          },
          commodityDescription: request.commodity.description,
          commodityHSCode: request.commodity.hsCode,
          containerQuantity: request.containerQuantity,
          weightKg: request.weightKg,
          includePreCarriage: request.includePreCarriage,
          includeOnCarriage: request.includeOnCarriage,
        }
      );

      // Handle reefer settings if applicable
      if (request.isReefer && request.reeferSettings) {
        const equipment = maerskRequest.requestedEquipments[0];
        if (equipment) {
          equipment.activeReeferSettings = {
            temperatureSetpoint: request.reeferSettings.temperature,
            temperatureUnit: request.reeferSettings.temperatureUnit,
            humiditySetpoint: request.reeferSettings.humidity,
          };
        }
      }

      // Create booking with Maersk
      const response = await client.createBooking(maerskRequest);

      // Start polling for confirmation in background
      this.pollMaerskBookingStatus(
        bookingId,
        response.carrierBookingRequestReference,
        client
      ).catch(console.error);

      return {
        status: 'processing',
        carrier: 'maersk',
        carrierBookingRequestReference: response.carrierBookingRequestReference,
        preliminaryReference: response.carrierProprietaryAttributes?.preliminaryCarrierBookingReference,
        bookingData: maerskRequest,
      };
    } catch (error) {
      console.error('Failed to create Maersk booking:', error);
      return {
        status: 'failed',
        carrier: 'maersk',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Poll Maersk booking status
   */
  private static async pollMaerskBookingStatus(
    bookingId: string,
    bookingReference: string,
    client: MaerskBookingClient
  ): Promise<void> {
    try {
      const confirmedBooking = await client.pollBookingStatus(bookingReference, 60, 15000); // 15 minutes max

      await this.db.collection('bookings').doc(bookingId).update({
        status: confirmedBooking.bookingStatus?.toLowerCase() || 'confirmed',
        carrierBookingReference: confirmedBooking.carrierBookingReference,
        confirmedBookingData: confirmedBooking,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } catch (error) {
      console.error('Failed to poll booking status:', error);
      await this.db.collection('bookings').doc(bookingId).update({
        status: 'confirmation_timeout',
        error: 'Failed to confirm booking within timeout period',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
  }

  /**
   * Get booking details
   */
  static async getBooking(bookingId: string, userId: string): Promise<BookingResponse | null> {
    try {
      const bookingDoc = await this.db.collection('bookings').doc(bookingId).get();

      if (!bookingDoc.exists) {
        return null;
      }

      const data = bookingDoc.data();

      // Verify user owns this booking
      if (data?.userId !== userId) {
        throw new Error('Unauthorized');
      }

      // If still processing and has carrier reference, try to get latest status
      if (data.status === 'processing' && data.carrierBookingRequestReference && data.carrier === 'maersk') {
        await this.updateMaerskBookingStatus(bookingId, userId);
        // Re-fetch updated data
        const updatedDoc = await this.db.collection('bookings').doc(bookingId).get();
        const updatedData = updatedDoc.data();

        return {
          bookingId,
          ...updatedData,
        } as BookingResponse;
      }

      return {
        bookingId,
        ...data,
      } as BookingResponse;
    } catch (error) {
      console.error('Failed to get booking:', error);
      throw error;
    }
  }

  /**
   * Update Maersk booking status
   */
  private static async updateMaerskBookingStatus(bookingId: string, userId: string): Promise<void> {
    try {
      const bookingDoc = await this.db.collection('bookings').doc(bookingId).get();
      const bookingData = bookingDoc.data();

      if (!bookingData || bookingData.userId !== userId) {
        throw new Error('Booking not found or unauthorized');
      }

      // Get user's credentials
      const userDoc = await this.db.collection('users').doc(userId).get();
      const userData = userDoc.data();
      const maerskCreds = userData?.carrierApiKeys?.maersk;

      if (!maerskCreds?.consumerKey || !maerskCreds?.consumerSecret) {
        return; // Can't update without credentials
      }

      // Initialize client and fetch status
      const client = new MaerskBookingClient({
        consumerKey: maerskCreds.consumerKey,
        consumerSecret: maerskCreds.consumerSecret,
        environment: process.env.NODE_ENV === 'production' ? 'production' : 'stage',
      });

      const currentBooking = await client.getBooking(bookingData.carrierBookingRequestReference);

      if ('bookingStatus' in currentBooking && currentBooking.bookingStatus) {
        await this.db.collection('bookings').doc(bookingId).update({
          status: currentBooking.bookingStatus.toLowerCase(),
          carrierBookingReference: currentBooking.carrierBookingReference,
          confirmedBookingData: currentBooking,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    } catch (error) {
      console.error('Failed to update booking status:', error);
    }
  }

  /**
   * Get user's bookings
   */
  static async getUserBookings(userId: string): Promise<BookingResponse[]> {
    try {
      const snapshot = await this.db
        .collection('bookings')
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .get();

      const bookings: BookingResponse[] = [];

      snapshot.forEach((doc) => {
        bookings.push({
          bookingId: doc.id,
          ...doc.data(),
        } as BookingResponse);
      });

      return bookings;
    } catch (error) {
      console.error('Failed to get user bookings:', error);
      throw error;
    }
  }

  /**
   * Update/amend a booking
   */
  static async updateBooking(
    bookingId: string,
    userId: string,
    updateRequest: Partial<BookingRequest>
  ): Promise<BookingResponse> {
    try {
      const bookingDoc = await this.db.collection('bookings').doc(bookingId).get();

      if (!bookingDoc.exists) {
        throw new Error('Booking not found');
      }

      const bookingData = bookingDoc.data();

      if (bookingData?.userId !== userId) {
        throw new Error('Unauthorized');
      }

      if (bookingData.status !== 'confirmed') {
        throw new Error('Only confirmed bookings can be amended');
      }

      // Process based on carrier
      if (bookingData.carrier === 'maersk') {
        await this.updateMaerskBooking(bookingId, bookingData, updateRequest);
      } else {
        throw new Error(`Carrier ${bookingData.carrier} not yet supported for amendments`);
      }

      return this.getBooking(bookingId, userId) as Promise<BookingResponse>;
    } catch (error) {
      console.error('Failed to update booking:', error);
      throw error;
    }
  }

  /**
   * Update a Maersk booking
   */
  private static async updateMaerskBooking(
    bookingId: string,
    bookingData: any,
    updateRequest: Partial<BookingRequest>
  ): Promise<void> {
    try {
      const userDoc = await this.db.collection('users').doc(bookingData.userId).get();
      const userData = userDoc.data();
      const maerskCreds = userData?.carrierApiKeys?.maersk;

      if (!maerskCreds?.consumerKey || !maerskCreds?.consumerSecret) {
        throw new Error('Maersk API credentials not configured');
      }

      const client = new MaerskBookingClient({
        consumerKey: maerskCreds.consumerKey,
        consumerSecret: maerskCreds.consumerSecret,
        environment: process.env.NODE_ENV === 'production' ? 'production' : 'stage',
      });

      // Get current booking details
      const currentBooking = await client.getBooking(bookingData.carrierBookingReference) as Booking;

      // Merge updates with current booking - only include fields that UpdateBookingRequest expects
      const updatedBooking: UpdateBookingRequest = {
        receiptTypeAtOrigin: currentBooking.receiptTypeAtOrigin,
        deliveryTypeAtDestination: currentBooking.deliveryTypeAtDestination,
        cargoMovementTypeAtOrigin: currentBooking.cargoMovementTypeAtOrigin,
        cargoMovementTypeAtDestination: currentBooking.cargoMovementTypeAtDestination,
        serviceContractReference: currentBooking.serviceContractReference,
        contractQuotationReference: currentBooking.contractQuotationReference,
        isEquipmentSubstitutionAllowed: currentBooking.isEquipmentSubstitutionAllowed,
        documentParties: currentBooking.documentParties,
        shipmentLocations: currentBooking.shipmentLocations,
        requestedEquipments: currentBooking.requestedEquipments,
        carrierBookingReference: bookingData.carrierBookingReference,
        carrierBookingRequestReference: bookingData.carrierBookingRequestReference,
        // Apply updates here based on updateRequest
        // This would need more detailed mapping based on what fields can be updated
      };

      // Send update to Maersk
      await client.updateBooking(bookingData.carrierBookingReference, updatedBooking);

      // Update local status
      await this.db.collection('bookings').doc(bookingId).update({
        status: 'amendment_pending',
        lastAmendmentRequest: updateRequest,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // Poll for confirmation
      this.pollMaerskBookingStatus(bookingId, bookingData.carrierBookingReference, client).catch(console.error);
    } catch (error) {
      console.error('Failed to update Maersk booking:', error);
      throw error;
    }
  }

  /**
   * Cancel a booking
   */
  static async cancelBooking(
    bookingId: string,
    userId: string,
    reason?: string
  ): Promise<BookingResponse> {
    try {
      const bookingDoc = await this.db.collection('bookings').doc(bookingId).get();

      if (!bookingDoc.exists) {
        throw new Error('Booking not found');
      }

      const bookingData = bookingDoc.data();

      if (bookingData?.userId !== userId) {
        throw new Error('Unauthorized');
      }

      // Process based on carrier
      if (bookingData.carrier === 'maersk') {
        await this.cancelMaerskBooking(bookingId, bookingData, reason);
      } else {
        throw new Error(`Carrier ${bookingData.carrier} not yet supported for cancellations`);
      }

      return this.getBooking(bookingId, userId) as Promise<BookingResponse>;
    } catch (error) {
      console.error('Failed to cancel booking:', error);
      throw error;
    }
  }

  /**
   * Cancel a Maersk booking
   */
  private static async cancelMaerskBooking(
    bookingId: string,
    bookingData: any,
    reason?: string
  ): Promise<void> {
    try {
      const userDoc = await this.db.collection('users').doc(bookingData.userId).get();
      const userData = userDoc.data();
      const maerskCreds = userData?.carrierApiKeys?.maersk;

      if (!maerskCreds?.consumerKey || !maerskCreds?.consumerSecret) {
        throw new Error('Maersk API credentials not configured');
      }

      const client = new MaerskBookingClient({
        consumerKey: maerskCreds.consumerKey,
        consumerSecret: maerskCreds.consumerSecret,
        environment: process.env.NODE_ENV === 'production' ? 'production' : 'stage',
      });

      const cancelRequest: CancelBookingRequest = {
        reason: reason as any || 'OTHERS_CANCELLED_BY_CUSTOMER',
      };

      // Determine which status to use based on booking state
      if (bookingData.status === 'confirmed') {
        cancelRequest.bookingCancellationStatus = 'CANCELLATION_RECEIVED';
      } else {
        cancelRequest.bookingStatus = 'CANCELLED';
      }

      // Send cancellation to Maersk
      await client.cancelBooking(
        bookingData.carrierBookingReference || bookingData.carrierBookingRequestReference,
        cancelRequest
      );

      // Update local status
      await this.db.collection('bookings').doc(bookingId).update({
        status: 'cancellation_pending',
        cancellationReason: reason,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // Poll for confirmation
      this.pollMaerskBookingStatus(
        bookingId,
        bookingData.carrierBookingReference || bookingData.carrierBookingRequestReference,
        client
      ).catch(console.error);
    } catch (error) {
      console.error('Failed to cancel Maersk booking:', error);
      throw error;
    }
  }
}

export default BookingService;