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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTrukkerPlusRecommendations = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const cors_1 = __importDefault(require("cors"));
const axios_1 = __importDefault(require("axios"));
const corsHandler = (0, cors_1.default)({ origin: true });
// AI Service URL - Cloud Run deployment
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'https://freight-ai-service-842536981219.us-central1.run.app';
// Firebase Function for Trukker+ Recommendations
exports.getTrukkerPlusRecommendations = functions.https.onRequest(async (req, res) => {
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
            }
            catch (error) {
                functions.logger.error('Token verification failed:', error);
                res.status(401).json({ error: 'Invalid or expired token' });
                return;
            }
            const { origin, destination } = req.body;
            if (!origin || !destination) {
                res.status(400).json({ error: 'Origin and destination are required' });
                return;
            }
            // Simulate historical data analysis and generate recommendations
            // In a real scenario, this would query historical shipment data from Firestore
            const recommendations = await generateCarrierRecommendations(origin, destination);
            res.status(200).json(recommendations);
        }
        catch (error) {
            functions.logger.error('Error generating Trukker+ recommendations:', error);
            res.status(500).json({ error: 'Failed to generate recommendations' });
        }
    });
});
async function generateCarrierRecommendations(origin, destination) {
    try {
        // Call AI Service for real historical data analysis
        const response = await axios_1.default.post(`${AI_SERVICE_URL}/trukker-plus`, {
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
    }
    catch (error) {
        functions.logger.error('Error calling AI service:', error);
        // Fallback to basic response if AI service fails
        return generateFallbackRecommendations(origin, destination);
    }
}
// Fallback function if AI service is unavailable
function generateFallbackRecommendations(origin, destination) {
    const carriers = [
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
//# sourceMappingURL=trukkerplus.js.map