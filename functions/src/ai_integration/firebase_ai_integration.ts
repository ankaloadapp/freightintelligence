// Firebase Functions Integration for AI Freight Recommendations
// This calls the deployed Cloud Run AI service

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import axios from 'axios';
import cors from 'cors';

// Initialize if not already initialized
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// Configure CORS to allow all origins (for development)
// In production, you should restrict this to your specific domains
const corsHandler = cors({ origin: true });

// Cloud Run AI Service URL
const AI_SERVICE_URL = 'https://freight-ai-service-842536981219.us-central1.run.app';

interface AIRecommendationRequest {
  origin: string;
  destination: string;
  containerType?: string;
  urgency?: 'urgent' | 'normal' | 'flexible';
  budgetConstraint?: number;
  pickupDate?: string;
  userId: string;
  includeHistorical?: boolean;
}


/**
 * Main Firebase Function to get AI recommendations
 * Calls the Cloud Run AI service with ML + GPT-4
 * Using onRequest with CORS to support custom domains
 */
export const getAIRecommendations = functions
  .runWith({
    timeoutSeconds: 60,
    memory: '512MB'
  })
  .https.onRequest((req, res) => {
    corsHandler(req, res, async () => {
      try {
        // Only allow POST requests
        if (req.method !== 'POST') {
          res.status(405).json({ error: 'Method not allowed' });
          return;
        }

        // Get data from request body
        const data: AIRecommendationRequest = req.body.data || req.body;

        // Verify authentication from Firebase ID token
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
          res.status(401).json({ error: 'Unauthorized - No token provided' });
          return;
        }

        const idToken = authHeader.split('Bearer ')[1];
        let decodedToken;
        try {
          decodedToken = await admin.auth().verifyIdToken(idToken);
        } catch (error) {
          res.status(401).json({ error: 'Unauthorized - Invalid token' });
          return;
        }

        const userId = decodedToken.uid;

        console.log(`Getting AI recommendations for ${data.origin} -> ${data.destination}`);

        // Call Cloud Run AI service
        const response = await axios.post(
          `${AI_SERVICE_URL}/generate-insights`,
          {
            origin: data.origin,
            destination: data.destination,
            containerType: data.containerType || '40HC'
          },
          {
            timeout: 50000, // 50 second timeout
            headers: {
              'Content-Type': 'application/json'
            }
          }
        );

        const aiInsights = response.data;

        // Store recommendations for learning
        await storeRecommendation(userId, data, aiInsights);

        // Return to frontend
        res.status(200).json({
          success: true,
          ...aiInsights,
          metadata: {
            generatedAt: new Date().toISOString(),
            source: 'cloud-run-ml-service',
            serviceUrl: AI_SERVICE_URL
          }
        });

      } catch (error: any) {
        console.error('Error generating AI recommendations:', error);

        // Return error details for debugging
        const errorMessage = error.response?.data?.error || error.message || 'Failed to generate recommendations';

        res.status(500).json({
          error: errorMessage,
          details: error.response?.data,
          status: error.response?.status
        });
      }
    });
  });


/**
 * Store recommendation for analytics and learning
 */
async function storeRecommendation(
  userId: string,
  request: AIRecommendationRequest,
  recommendations: any
): Promise<void> {
  try {
    await db.collection('aiRecommendations').add({
      userId,
      request,
      recommendations,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      feedback: null
    });
  } catch (error) {
    console.error('Error storing recommendation:', error);
    // Don't fail the request if storage fails
  }
}

/**
 * Scheduled function to retrain ML models
 * This will trigger the Cloud Run service's retraining endpoint
 */
export const retrainMLModels = functions.pubsub
  .schedule('every sunday 00:00')
  .timeZone('UTC')
  .onRun(async () => {
    console.log('Triggering ML model retraining...');

    try {
      // Call Cloud Run service's retrain endpoint (if you add one)
      const response = await axios.post(`${AI_SERVICE_URL}/retrain`, {
        triggeredBy: 'scheduled'
      });

      await db.collection('mlTrainingLogs').add({
        status: 'success',
        startedAt: new Date().toISOString(),
        triggeredBy: 'scheduled',
        response: response.data
      });

      console.log('Model retraining completed successfully');

    } catch (error: any) {
      console.error('Model retraining failed:', error);

      await db.collection('mlTrainingLogs').add({
        status: 'failed',
        error: error.message,
        startedAt: new Date().toISOString(),
        triggeredBy: 'scheduled'
      });
    }
  });

/**
 * Function to collect user feedback on recommendations
 */
export const submitRecommendationFeedback = functions.https.onCall(
  async (data: {
    recommendationId: string;
    feedback: 'helpful' | 'not_helpful';
    actualPrice?: number;
    actualCarrier?: string;
    comments?: string;
  }, context) => {

    if (!context.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'User must be authenticated'
      );
    }

    const { recommendationId, feedback, actualPrice, actualCarrier, comments } = data;

    try {
      // Update recommendation with feedback
      await db.collection('aiRecommendations').doc(recommendationId).update({
        feedback: {
          rating: feedback,
          actualPrice,
          actualCarrier,
          comments,
          submittedAt: admin.firestore.FieldValue.serverTimestamp(),
          userId: context.auth.uid
        }
      });

      // Store feedback for continuous learning
      if (actualPrice || actualCarrier) {
        await db.collection('mlLearningData').add({
          recommendationId,
          actualPrice,
          actualCarrier,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }

      return { success: true };

    } catch (error: any) {
      console.error('Error submitting feedback:', error);
      throw new functions.https.HttpsError('internal', error.message);
    }
  }
);