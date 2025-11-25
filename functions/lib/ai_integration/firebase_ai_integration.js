"use strict";
// Firebase Functions Integration for AI Freight Recommendations
// This calls the deployed Cloud Run AI service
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.submitRecommendationFeedback = exports.retrainMLModels = exports.getAIRecommendations = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const axios_1 = __importDefault(require("axios"));
const cors_1 = __importDefault(require("cors"));
// Initialize if not already initialized
if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();
// Configure CORS to allow all origins (for development)
// In production, you should restrict this to your specific domains
const corsHandler = (0, cors_1.default)({ origin: true });
// Cloud Run AI Service URL
const AI_SERVICE_URL = 'https://freight-ai-service-842536981219.us-central1.run.app';
/**
 * Main Firebase Function to get AI recommendations
 * Calls the Cloud Run AI service with ML + GPT-4
 * Using onRequest with CORS to support custom domains
 */
exports.getAIRecommendations = functions
    .runWith({
    timeoutSeconds: 60,
    memory: '512MB'
})
    .https.onRequest((req, res) => {
    corsHandler(req, res, async () => {
        var _a, _b, _c, _d;
        try {
            // Only allow POST requests
            if (req.method !== 'POST') {
                res.status(405).json({ error: 'Method not allowed' });
                return;
            }
            // Get data from request body
            const data = req.body.data || req.body;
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
            }
            catch (error) {
                res.status(401).json({ error: 'Unauthorized - Invalid token' });
                return;
            }
            const userId = decodedToken.uid;
            console.log(`Getting AI recommendations for ${data.origin} -> ${data.destination}`);
            // Call Cloud Run AI service
            const response = await axios_1.default.post(`${AI_SERVICE_URL}/generate-insights`, {
                origin: data.origin,
                destination: data.destination,
                containerType: data.containerType || '40HC'
            }, {
                timeout: 50000, // 50 second timeout
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            const aiInsights = response.data;
            // Store recommendations for learning
            await storeRecommendation(userId, data, aiInsights);
            // Return to frontend
            res.status(200).json(Object.assign(Object.assign({ success: true }, aiInsights), { metadata: {
                    generatedAt: new Date().toISOString(),
                    source: 'cloud-run-ml-service',
                    serviceUrl: AI_SERVICE_URL
                } }));
        }
        catch (error) {
            console.error('Error generating AI recommendations:', error);
            // Return error details for debugging
            const errorMessage = ((_b = (_a = error.response) === null || _a === void 0 ? void 0 : _a.data) === null || _b === void 0 ? void 0 : _b.error) || error.message || 'Failed to generate recommendations';
            res.status(500).json({
                error: errorMessage,
                details: (_c = error.response) === null || _c === void 0 ? void 0 : _c.data,
                status: (_d = error.response) === null || _d === void 0 ? void 0 : _d.status
            });
        }
    });
});
/**
 * Store recommendation for analytics and learning
 */
async function storeRecommendation(userId, request, recommendations) {
    try {
        await db.collection('aiRecommendations').add({
            userId,
            request,
            recommendations,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            feedback: null
        });
    }
    catch (error) {
        console.error('Error storing recommendation:', error);
        // Don't fail the request if storage fails
    }
}
/**
 * Scheduled function to retrain ML models
 * This will trigger the Cloud Run service's retraining endpoint
 */
exports.retrainMLModels = functions.pubsub
    .schedule('every sunday 00:00')
    .timeZone('UTC')
    .onRun(async () => {
    console.log('Triggering ML model retraining...');
    try {
        // Call Cloud Run service's retrain endpoint (if you add one)
        const response = await axios_1.default.post(`${AI_SERVICE_URL}/retrain`, {
            triggeredBy: 'scheduled'
        });
        await db.collection('mlTrainingLogs').add({
            status: 'success',
            startedAt: new Date().toISOString(),
            triggeredBy: 'scheduled',
            response: response.data
        });
        console.log('Model retraining completed successfully');
    }
    catch (error) {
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
exports.submitRecommendationFeedback = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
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
    }
    catch (error) {
        console.error('Error submitting feedback:', error);
        throw new functions.https.HttpsError('internal', error.message);
    }
});
//# sourceMappingURL=firebase_ai_integration.js.map