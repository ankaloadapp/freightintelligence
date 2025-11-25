import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import cors from 'cors';
import axios from 'axios';

const corsHandler = cors({ origin: true });

// AI Service URL - Cloud Run deployment
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'https://freight-ai-service-842536981219.us-central1.run.app';

interface TrukkerPlusRequest {
  origin: string;
  destination: string;
}

interface CarrierRecommendation {
  name: string;
  reliability: number;
  avgPrice: number;
  transitDays: number;
  marketShare: number;
  reason: string;
}

interface TrukkerPlusResponse {
  carriers: CarrierRecommendation[];
  dataPoints: number;
  insights: string;
  generatedAt: string;
  route: {
    origin: string;
    destination: string;
  };
}

// Firebase Function for Trukker+ Recommendations
export const getTrukkerPlusRecommendations = functions.https.onRequest(async (req, res) => {
  corsHandler(req, res, async () => {
    try {
      // Verify authentication
      if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const idToken = req.headers.authorization.split('Bearer ')[1];
      try {
        await admin.auth().verifyIdToken(idToken);
      } catch (error) {
        functions.logger.error('Token verification failed:', error);
        res.status(401).json({ error: 'Invalid or expired token' });
        return;
      }

      const { origin, destination } = req.body as TrukkerPlusRequest;

      if (!origin || !destination) {
        res.status(400).json({ error: 'Origin and destination are required' });
        return;
      }

      // Simulate historical data analysis and generate recommendations
      // In a real scenario, this would query historical shipment data from Firestore
      const recommendations = await generateCarrierRecommendations(origin, destination);

      res.status(200).json(recommendations);
    } catch (error) {
      functions.logger.error('Error generating Trukker+ recommendations:', error);
      res.status(500).json({ error: 'Failed to generate recommendations' });
    }
  });
});

async function generateCarrierRecommendations(origin: string, destination: string): Promise<TrukkerPlusResponse> {
  try {
    // Call AI Service for real historical data analysis
    const response = await axios.post(`${AI_SERVICE_URL}/trukker-plus`, {
      origin,
      destination
    }, {
      timeout: 30000, // 30 second timeout
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const aiData = response.data;

    // Map AI service response to TrukkerPlusResponse format
    return {
      carriers: aiData.carriers || [],
      dataPoints: aiData.dataPoints || 0,
      insights: aiData.insights || 'Analysis based on historical shipment data.',
      generatedAt: aiData.generatedAt || new Date().toISOString(),
      route: {
        origin,
        destination
      }
    };
  } catch (error) {
    functions.logger.error('Error calling AI service:', error);

    // Fallback to basic response if AI service fails
    return generateFallbackRecommendations(origin, destination);
  }
}

// Fallback function if AI service is unavailable
function generateFallbackRecommendations(origin: string, destination: string): TrukkerPlusResponse {
  const carriers: CarrierRecommendation[] = [
    {
      name: 'MAERSK',
      reliability: 85,
      avgPrice: 2500,
      transitDays: 18,
      marketShare: 40,
      reason: `AI service temporarily unavailable. MAERSK is recommended as a reliable default carrier for ${origin} to ${destination}.`
    },
    {
      name: 'MSC',
      reliability: 82,
      avgPrice: 2400,
      transitDays: 20,
      marketShare: 35,
      reason: 'MSC offers competitive rates as an alternative option.'
    },
    {
      name: 'CMA CGM',
      reliability: 80,
      avgPrice: 2450,
      transitDays: 19,
      marketShare: 25,
      reason: 'CMA CGM provides balanced service and pricing.'
    }
  ];

  return {
    carriers,
    dataPoints: 0,
    insights: 'AI service temporarily unavailable. Showing default recommendations. Please try again shortly for real-time analysis.',
    generatedAt: new Date().toISOString(),
    route: {
      origin,
      destination
    }
  };
}

