"use strict";
/**
 * Booking Service
 * Handles all booking-related operations across carriers
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookingService = void 0;
const admin = __importStar(require("firebase-admin"));
const maerskBookingClient_1 = require("./carriers/maerskBookingClient");
class BookingService {
    static get db() {
        return admin.firestore();
    }
    /**
     * Create a new booking
     */
    static async createBooking(request) {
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
            let result;
            switch (request.carrier) {
                case 'maersk':
                    result = await this.createMaerskBooking(request, bookingId);
                    break;
                default:
                    throw new Error(`Carrier ${request.carrier} not yet supported for bookings`);
            }
            // Update booking with result
            await this.db.collection('bookings').doc(bookingId).update(Object.assign(Object.assign({}, result), { updatedAt: admin.firestore.FieldValue.serverTimestamp() }));
            return Object.assign(Object.assign({ bookingId }, result), { createdAt: admin.firestore.Timestamp.now(), updatedAt: admin.firestore.Timestamp.now() });
        }
        catch (error) {
            console.error('Failed to create booking:', error);
            throw error;
        }
    }
    /**
     * Create a Maersk booking
     */
    static async createMaerskBooking(request, bookingId) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k;
        try {
            // Get user's Maersk credentials
            const userDoc = await this.db.collection('users').doc(request.userId).get();
            const userData = userDoc.data();
            const maerskCreds = (_a = userData === null || userData === void 0 ? void 0 : userData.carrierApiKeys) === null || _a === void 0 ? void 0 : _a.maersk;
            if (!(maerskCreds === null || maerskCreds === void 0 ? void 0 : maerskCreds.consumerKey) || !(maerskCreds === null || maerskCreds === void 0 ? void 0 : maerskCreds.consumerSecret)) {
                throw new Error('Maersk API credentials not configured');
            }
            // Initialize Maersk client
            const client = new maerskBookingClient_1.MaerskBookingClient({
                consumerKey: maerskCreds.consumerKey,
                consumerSecret: maerskCreds.consumerSecret,
                environment: process.env.NODE_ENV === 'production' ? 'production' : 'stage',
            });
            // Build Maersk booking request
            const maerskRequest = client.buildBookingFromSchedule(((_b = request.scheduleReference) === null || _b === void 0 ? void 0 : _b.scheduleData) || {
                vesselName: (_d = (_c = request.scheduleReference) === null || _c === void 0 ? void 0 : _c.scheduleData) === null || _d === void 0 ? void 0 : _d.vessel,
                vesselIMO: (_e = request.scheduleReference) === null || _e === void 0 ? void 0 : _e.vesselIMO,
                voyageNumber: (_f = request.scheduleReference) === null || _f === void 0 ? void 0 : _f.voyageNumber,
                serviceCode: (_g = request.scheduleReference) === null || _g === void 0 ? void 0 : _g.serviceName,
                departureDate: (_h = request.scheduleReference) === null || _h === void 0 ? void 0 : _h.departureDate,
                arrivalDate: (_j = request.scheduleReference) === null || _j === void 0 ? void 0 : _j.arrivalDate,
                portOfLoading: request.portOfLoading,
                portOfDischarge: request.portOfDischarge,
                placeOfReceipt: request.placeOfReceipt || request.portOfLoading,
                placeOfDelivery: request.placeOfDelivery || request.portOfDischarge,
                containerType: request.containerType,
            }, {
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
            });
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
            this.pollMaerskBookingStatus(bookingId, response.carrierBookingRequestReference, client).catch(console.error);
            return {
                status: 'processing',
                carrier: 'maersk',
                carrierBookingRequestReference: response.carrierBookingRequestReference,
                preliminaryReference: (_k = response.carrierProprietaryAttributes) === null || _k === void 0 ? void 0 : _k.preliminaryCarrierBookingReference,
                bookingData: maerskRequest,
            };
        }
        catch (error) {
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
    static async pollMaerskBookingStatus(bookingId, bookingReference, client) {
        var _a;
        try {
            const confirmedBooking = await client.pollBookingStatus(bookingReference, 60, 15000); // 15 minutes max
            await this.db.collection('bookings').doc(bookingId).update({
                status: ((_a = confirmedBooking.bookingStatus) === null || _a === void 0 ? void 0 : _a.toLowerCase()) || 'confirmed',
                carrierBookingReference: confirmedBooking.carrierBookingReference,
                confirmedBookingData: confirmedBooking,
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
        }
        catch (error) {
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
    static async getBooking(bookingId, userId) {
        try {
            const bookingDoc = await this.db.collection('bookings').doc(bookingId).get();
            if (!bookingDoc.exists) {
                return null;
            }
            const data = bookingDoc.data();
            // Verify user owns this booking
            if ((data === null || data === void 0 ? void 0 : data.userId) !== userId) {
                throw new Error('Unauthorized');
            }
            // If still processing and has carrier reference, try to get latest status
            if (data.status === 'processing' && data.carrierBookingRequestReference && data.carrier === 'maersk') {
                await this.updateMaerskBookingStatus(bookingId, userId);
                // Re-fetch updated data
                const updatedDoc = await this.db.collection('bookings').doc(bookingId).get();
                const updatedData = updatedDoc.data();
                return Object.assign({ bookingId }, updatedData);
            }
            return Object.assign({ bookingId }, data);
        }
        catch (error) {
            console.error('Failed to get booking:', error);
            throw error;
        }
    }
    /**
     * Update Maersk booking status
     */
    static async updateMaerskBookingStatus(bookingId, userId) {
        var _a;
        try {
            const bookingDoc = await this.db.collection('bookings').doc(bookingId).get();
            const bookingData = bookingDoc.data();
            if (!bookingData || bookingData.userId !== userId) {
                throw new Error('Booking not found or unauthorized');
            }
            // Get user's credentials
            const userDoc = await this.db.collection('users').doc(userId).get();
            const userData = userDoc.data();
            const maerskCreds = (_a = userData === null || userData === void 0 ? void 0 : userData.carrierApiKeys) === null || _a === void 0 ? void 0 : _a.maersk;
            if (!(maerskCreds === null || maerskCreds === void 0 ? void 0 : maerskCreds.consumerKey) || !(maerskCreds === null || maerskCreds === void 0 ? void 0 : maerskCreds.consumerSecret)) {
                return; // Can't update without credentials
            }
            // Initialize client and fetch status
            const client = new maerskBookingClient_1.MaerskBookingClient({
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
        }
        catch (error) {
            console.error('Failed to update booking status:', error);
        }
    }
    /**
     * Get user's bookings
     */
    static async getUserBookings(userId) {
        try {
            const snapshot = await this.db
                .collection('bookings')
                .where('userId', '==', userId)
                .orderBy('createdAt', 'desc')
                .get();
            const bookings = [];
            snapshot.forEach((doc) => {
                bookings.push(Object.assign({ bookingId: doc.id }, doc.data()));
            });
            return bookings;
        }
        catch (error) {
            console.error('Failed to get user bookings:', error);
            throw error;
        }
    }
    /**
     * Update/amend a booking
     */
    static async updateBooking(bookingId, userId, updateRequest) {
        try {
            const bookingDoc = await this.db.collection('bookings').doc(bookingId).get();
            if (!bookingDoc.exists) {
                throw new Error('Booking not found');
            }
            const bookingData = bookingDoc.data();
            if ((bookingData === null || bookingData === void 0 ? void 0 : bookingData.userId) !== userId) {
                throw new Error('Unauthorized');
            }
            if (bookingData.status !== 'confirmed') {
                throw new Error('Only confirmed bookings can be amended');
            }
            // Process based on carrier
            if (bookingData.carrier === 'maersk') {
                await this.updateMaerskBooking(bookingId, bookingData, updateRequest);
            }
            else {
                throw new Error(`Carrier ${bookingData.carrier} not yet supported for amendments`);
            }
            return this.getBooking(bookingId, userId);
        }
        catch (error) {
            console.error('Failed to update booking:', error);
            throw error;
        }
    }
    /**
     * Update a Maersk booking
     */
    static async updateMaerskBooking(bookingId, bookingData, updateRequest) {
        var _a;
        try {
            const userDoc = await this.db.collection('users').doc(bookingData.userId).get();
            const userData = userDoc.data();
            const maerskCreds = (_a = userData === null || userData === void 0 ? void 0 : userData.carrierApiKeys) === null || _a === void 0 ? void 0 : _a.maersk;
            if (!(maerskCreds === null || maerskCreds === void 0 ? void 0 : maerskCreds.consumerKey) || !(maerskCreds === null || maerskCreds === void 0 ? void 0 : maerskCreds.consumerSecret)) {
                throw new Error('Maersk API credentials not configured');
            }
            const client = new maerskBookingClient_1.MaerskBookingClient({
                consumerKey: maerskCreds.consumerKey,
                consumerSecret: maerskCreds.consumerSecret,
                environment: process.env.NODE_ENV === 'production' ? 'production' : 'stage',
            });
            // Get current booking details
            const currentBooking = await client.getBooking(bookingData.carrierBookingReference);
            // Merge updates with current booking - only include fields that UpdateBookingRequest expects
            const updatedBooking = {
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
        }
        catch (error) {
            console.error('Failed to update Maersk booking:', error);
            throw error;
        }
    }
    /**
     * Cancel a booking
     */
    static async cancelBooking(bookingId, userId, reason) {
        try {
            const bookingDoc = await this.db.collection('bookings').doc(bookingId).get();
            if (!bookingDoc.exists) {
                throw new Error('Booking not found');
            }
            const bookingData = bookingDoc.data();
            if ((bookingData === null || bookingData === void 0 ? void 0 : bookingData.userId) !== userId) {
                throw new Error('Unauthorized');
            }
            // Process based on carrier
            if (bookingData.carrier === 'maersk') {
                await this.cancelMaerskBooking(bookingId, bookingData, reason);
            }
            else {
                throw new Error(`Carrier ${bookingData.carrier} not yet supported for cancellations`);
            }
            return this.getBooking(bookingId, userId);
        }
        catch (error) {
            console.error('Failed to cancel booking:', error);
            throw error;
        }
    }
    /**
     * Cancel a Maersk booking
     */
    static async cancelMaerskBooking(bookingId, bookingData, reason) {
        var _a;
        try {
            const userDoc = await this.db.collection('users').doc(bookingData.userId).get();
            const userData = userDoc.data();
            const maerskCreds = (_a = userData === null || userData === void 0 ? void 0 : userData.carrierApiKeys) === null || _a === void 0 ? void 0 : _a.maersk;
            if (!(maerskCreds === null || maerskCreds === void 0 ? void 0 : maerskCreds.consumerKey) || !(maerskCreds === null || maerskCreds === void 0 ? void 0 : maerskCreds.consumerSecret)) {
                throw new Error('Maersk API credentials not configured');
            }
            const client = new maerskBookingClient_1.MaerskBookingClient({
                consumerKey: maerskCreds.consumerKey,
                consumerSecret: maerskCreds.consumerSecret,
                environment: process.env.NODE_ENV === 'production' ? 'production' : 'stage',
            });
            const cancelRequest = {
                reason: reason || 'OTHERS_CANCELLED_BY_CUSTOMER',
            };
            // Determine which status to use based on booking state
            if (bookingData.status === 'confirmed') {
                cancelRequest.bookingCancellationStatus = 'CANCELLATION_RECEIVED';
            }
            else {
                cancelRequest.bookingStatus = 'CANCELLED';
            }
            // Send cancellation to Maersk
            await client.cancelBooking(bookingData.carrierBookingReference || bookingData.carrierBookingRequestReference, cancelRequest);
            // Update local status
            await this.db.collection('bookings').doc(bookingId).update({
                status: 'cancellation_pending',
                cancellationReason: reason,
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            // Poll for confirmation
            this.pollMaerskBookingStatus(bookingId, bookingData.carrierBookingReference || bookingData.carrierBookingRequestReference, client).catch(console.error);
        }
        catch (error) {
            console.error('Failed to cancel Maersk booking:', error);
            throw error;
        }
    }
}
exports.BookingService = BookingService;
exports.default = BookingService;
//# sourceMappingURL=bookingService.js.map