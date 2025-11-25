"use strict";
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
exports.cancelBooking = exports.updateBooking = exports.getUserBookings = exports.getBooking = exports.createBooking = exports.getQuotes = exports.processQuote = exports.getTrukkerPlusRecommendations = exports.submitRecommendationFeedback = exports.retrainMLModels = exports.getAIRecommendations = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const quoteProcessing_1 = require("./services/quoteProcessing");
const bookingService_1 = require("./services/bookingService");
// Initialize Firebase Admin
admin.initializeApp();
// Export AI Integration Functions
var firebase_ai_integration_1 = require("./ai_integration/firebase_ai_integration");
Object.defineProperty(exports, "getAIRecommendations", { enumerable: true, get: function () { return firebase_ai_integration_1.getAIRecommendations; } });
Object.defineProperty(exports, "retrainMLModels", { enumerable: true, get: function () { return firebase_ai_integration_1.retrainMLModels; } });
Object.defineProperty(exports, "submitRecommendationFeedback", { enumerable: true, get: function () { return firebase_ai_integration_1.submitRecommendationFeedback; } });
// Export Trukker+ Function
var trukkerplus_1 = require("./trukkerplus");
Object.defineProperty(exports, "getTrukkerPlusRecommendations", { enumerable: true, get: function () { return trukkerplus_1.getTrukkerPlusRecommendations; } });
const db = admin.firestore();
// HTTP callable function: Process a quote request manually
exports.processQuote = functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    const userId = context.auth.uid;
    const quoteId = data.quoteId;
    if (!quoteId) {
        throw new functions.https.HttpsError('invalid-argument', 'Quote ID is required');
    }
    try {
        functions.logger.info(`Processing quote request: ${quoteId}`, { userId });
        // Get the quote request document
        const quoteRef = db.collection('quoteRequests').doc(quoteId);
        const quoteDoc = await quoteRef.get();
        if (!quoteDoc.exists) {
            throw new functions.https.HttpsError('not-found', 'Quote request not found');
        }
        const quoteData = quoteDoc.data();
        // Verify ownership
        if ((quoteData === null || quoteData === void 0 ? void 0 : quoteData.userId) !== userId) {
            throw new functions.https.HttpsError('permission-denied', 'You do not have permission to process this quote');
        }
        // Get user's carrier API keys
        const userDoc = await db.collection('users').doc(userId).get();
        if (!userDoc.exists) {
            throw new functions.https.HttpsError('not-found', 'User not found');
        }
        const userData = userDoc.data();
        const carrierApiKeys = (userData === null || userData === void 0 ? void 0 : userData.carrierApiKeys) || {};
        // Check if user has at least one carrier configured with valid credentials
        const hasApiKeys = Object.values(carrierApiKeys).some((credentials) => {
            if (!credentials || typeof credentials !== 'object')
                return false;
            // Check if any credential field has a valid value
            return Object.values(credentials).some(value => value !== null && value !== undefined && value !== '');
        });
        if (!hasApiKeys) {
            await quoteRef.update({
                status: 'failed',
                error: 'No carrier API keys configured. Please add your carrier credentials in your profile.',
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            return {
                success: false,
                error: 'No carrier API keys configured. Please add your carrier credentials in your profile.'
            };
        }
        // Update status to processing
        await quoteRef.update({
            status: 'processing',
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        // Process quotes from enabled carriers
        const quoteService = new quoteProcessing_1.QuoteProcessingService(db);
        const quotes = await quoteService.getQuotesFromCarriers(quoteData, carrierApiKeys);
        // Update the quote request with results
        await quoteRef.update({
            status: 'completed',
            quotes: quotes,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        functions.logger.info(`Quote request processed successfully: ${quoteId}`, {
            quotesCount: quotes.length
        });
        return {
            success: true,
            quotesCount: quotes.length
        };
    }
    catch (error) {
        functions.logger.error(`Error processing quote request ${quoteId}:`, error);
        // Update status to failed
        await db.collection('quoteRequests').doc(quoteId).update({
            status: 'failed',
            error: error.message || 'Failed to process quote request',
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        throw new functions.https.HttpsError('internal', error.message);
    }
});
// HTTP endpoint for manual quote requests (existing)
exports.getQuotes = functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    const userId = context.auth.uid;
    try {
        // Get user's API keys
        const userDoc = await db.collection('users').doc(userId).get();
        if (!userDoc.exists) {
            throw new functions.https.HttpsError('not-found', 'User not found');
        }
        const userData = userDoc.data();
        const carrierApiKeys = (userData === null || userData === void 0 ? void 0 : userData.carrierApiKeys) || {};
        // Validate request data
        if (!data.originCity || !data.destinationCity || !data.containerType) {
            throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
        }
        // Process quotes
        const quoteService = new quoteProcessing_1.QuoteProcessingService(db);
        const quotes = await quoteService.getQuotesFromCarriers(data, carrierApiKeys);
        return {
            success: true,
            quotes: quotes
        };
    }
    catch (error) {
        functions.logger.error('Error in getQuotes:', error);
        throw new functions.https.HttpsError('internal', error.message);
    }
});
// ==================== BOOKING ENDPOINTS ====================
/**
 * Create a new booking
 */
exports.createBooking = functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    const userId = context.auth.uid;
    const userEmail = context.auth.token.email || '';
    try {
        // Add user info to request
        const bookingRequest = Object.assign(Object.assign({}, data), { userId,
            userEmail });
        // Validate required fields
        if (!bookingRequest.carrier || !bookingRequest.bookingAgentCode || !bookingRequest.serviceContractOwnerCode) {
            throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
        }
        // Create booking
        const response = await bookingService_1.BookingService.createBooking(bookingRequest);
        functions.logger.info(`Booking created: ${response.bookingId}`, { userId });
        return {
            success: true,
            booking: response
        };
    }
    catch (error) {
        functions.logger.error('Error creating booking:', error);
        throw new functions.https.HttpsError('internal', error.message);
    }
});
/**
 * Get booking details
 */
exports.getBooking = functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    const userId = context.auth.uid;
    const bookingId = data.bookingId;
    if (!bookingId) {
        throw new functions.https.HttpsError('invalid-argument', 'Booking ID is required');
    }
    try {
        const booking = await bookingService_1.BookingService.getBooking(bookingId, userId);
        if (!booking) {
            throw new functions.https.HttpsError('not-found', 'Booking not found');
        }
        return {
            success: true,
            booking
        };
    }
    catch (error) {
        functions.logger.error('Error getting booking:', error);
        if (error.message === 'Unauthorized') {
            throw new functions.https.HttpsError('permission-denied', 'You do not have permission to view this booking');
        }
        throw new functions.https.HttpsError('internal', error.message);
    }
});
/**
 * Get user's bookings
 */
exports.getUserBookings = functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    const userId = context.auth.uid;
    try {
        const bookings = await bookingService_1.BookingService.getUserBookings(userId);
        return {
            success: true,
            bookings
        };
    }
    catch (error) {
        functions.logger.error('Error getting user bookings:', error);
        throw new functions.https.HttpsError('internal', error.message);
    }
});
/**
 * Update/amend a booking
 */
exports.updateBooking = functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    const userId = context.auth.uid;
    const { bookingId, updateRequest } = data;
    if (!bookingId || !updateRequest) {
        throw new functions.https.HttpsError('invalid-argument', 'Booking ID and update request are required');
    }
    try {
        const response = await bookingService_1.BookingService.updateBooking(bookingId, userId, updateRequest);
        functions.logger.info(`Booking updated: ${bookingId}`, { userId });
        return {
            success: true,
            booking: response
        };
    }
    catch (error) {
        functions.logger.error('Error updating booking:', error);
        if (error.message === 'Unauthorized') {
            throw new functions.https.HttpsError('permission-denied', 'You do not have permission to update this booking');
        }
        throw new functions.https.HttpsError('internal', error.message);
    }
});
/**
 * Cancel a booking
 */
exports.cancelBooking = functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    const userId = context.auth.uid;
    const { bookingId, reason } = data;
    if (!bookingId) {
        throw new functions.https.HttpsError('invalid-argument', 'Booking ID is required');
    }
    try {
        const response = await bookingService_1.BookingService.cancelBooking(bookingId, userId, reason);
        functions.logger.info(`Booking cancelled: ${bookingId}`, { userId, reason });
        return {
            success: true,
            booking: response
        };
    }
    catch (error) {
        functions.logger.error('Error cancelling booking:', error);
        if (error.message === 'Unauthorized') {
            throw new functions.https.HttpsError('permission-denied', 'You do not have permission to cancel this booking');
        }
        throw new functions.https.HttpsError('internal', error.message);
    }
});
//# sourceMappingURL=index.js.map