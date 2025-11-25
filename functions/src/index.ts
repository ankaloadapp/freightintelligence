import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { QuoteProcessingService } from './services/quoteProcessing';
import { BookingService, BookingRequest } from './services/bookingService';

// Initialize Firebase Admin
admin.initializeApp();

// Export AI Integration Functions
export {
  getAIRecommendations,
  retrainMLModels,
  submitRecommendationFeedback
} from './ai_integration/firebase_ai_integration';

// Export Trukker+ Function
export { getTrukkerPlusRecommendations } from './trukkerplus';

const db = admin.firestore();

// HTTP callable function: Process a quote request manually
export const processQuote = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }

  const userId = context.auth.uid;
  const quoteId = data.quoteId;

  if (!quoteId) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Quote ID is required'
    );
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
    if (quoteData?.userId !== userId) {
      throw new functions.https.HttpsError(
        'permission-denied',
        'You do not have permission to process this quote'
      );
    }

    // Get user's carrier API keys
    const userDoc = await db.collection('users').doc(userId).get();

    if (!userDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'User not found');
    }

    const userData = userDoc.data();
    const carrierApiKeys = userData?.carrierApiKeys || {};

    // Check if user has at least one carrier configured with valid credentials
    const hasApiKeys = Object.values(carrierApiKeys).some((credentials: any) => {
      if (!credentials || typeof credentials !== 'object') return false;
      // Check if any credential field has a valid value
      return Object.values(credentials).some(
        value => value !== null && value !== undefined && value !== ''
      );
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
    const quoteService = new QuoteProcessingService(db);
    const quotes = await quoteService.getQuotesFromCarriers(
      quoteData as any,
      carrierApiKeys
    );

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

  } catch (error: any) {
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
export const getQuotes = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }

  const userId = context.auth.uid;

  try {
    // Get user's API keys
    const userDoc = await db.collection('users').doc(userId).get();

    if (!userDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'User not found');
    }

    const userData = userDoc.data();
    const carrierApiKeys = userData?.carrierApiKeys || {};

    // Validate request data
    if (!data.originCity || !data.destinationCity || !data.containerType) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'Missing required fields'
      );
    }

    // Process quotes
    const quoteService = new QuoteProcessingService(db);
    const quotes = await quoteService.getQuotesFromCarriers(data, carrierApiKeys);

    return {
      success: true,
      quotes: quotes
    };

  } catch (error: any) {
    functions.logger.error('Error in getQuotes:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// ==================== BOOKING ENDPOINTS ====================

/**
 * Create a new booking
 */
export const createBooking = functions.https.onCall(async (data: BookingRequest, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }

  const userId = context.auth.uid;
  const userEmail = context.auth.token.email || '';

  try {
    // Add user info to request
    const bookingRequest: BookingRequest = {
      ...data,
      userId,
      userEmail
    };

    // Validate required fields
    if (!bookingRequest.carrier || !bookingRequest.bookingAgentCode || !bookingRequest.serviceContractOwnerCode) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'Missing required fields'
      );
    }

    // Create booking
    const response = await BookingService.createBooking(bookingRequest);

    functions.logger.info(`Booking created: ${response.bookingId}`, { userId });

    return {
      success: true,
      booking: response
    };
  } catch (error: any) {
    functions.logger.error('Error creating booking:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

/**
 * Get booking details
 */
export const getBooking = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }

  const userId = context.auth.uid;
  const bookingId = data.bookingId;

  if (!bookingId) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Booking ID is required'
    );
  }

  try {
    const booking = await BookingService.getBooking(bookingId, userId);

    if (!booking) {
      throw new functions.https.HttpsError('not-found', 'Booking not found');
    }

    return {
      success: true,
      booking
    };
  } catch (error: any) {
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
export const getUserBookings = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }

  const userId = context.auth.uid;

  try {
    const bookings = await BookingService.getUserBookings(userId);

    return {
      success: true,
      bookings
    };
  } catch (error: any) {
    functions.logger.error('Error getting user bookings:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

/**
 * Update/amend a booking
 */
export const updateBooking = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }

  const userId = context.auth.uid;
  const { bookingId, updateRequest } = data;

  if (!bookingId || !updateRequest) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Booking ID and update request are required'
    );
  }

  try {
    const response = await BookingService.updateBooking(bookingId, userId, updateRequest);

    functions.logger.info(`Booking updated: ${bookingId}`, { userId });

    return {
      success: true,
      booking: response
    };
  } catch (error: any) {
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
export const cancelBooking = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }

  const userId = context.auth.uid;
  const { bookingId, reason } = data;

  if (!bookingId) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Booking ID is required'
    );
  }

  try {
    const response = await BookingService.cancelBooking(bookingId, userId, reason);

    functions.logger.info(`Booking cancelled: ${bookingId}`, { userId, reason });

    return {
      success: true,
      booking: response
    };
  } catch (error: any) {
    functions.logger.error('Error cancelling booking:', error);
    if (error.message === 'Unauthorized') {
      throw new functions.https.HttpsError('permission-denied', 'You do not have permission to cancel this booking');
    }
    throw new functions.https.HttpsError('internal', error.message);
  }
});
