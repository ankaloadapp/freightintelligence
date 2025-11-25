const functions = require('firebase-functions');
const admin = require('firebase-admin');
const cors = require('cors')({ origin: true });

// Firebase Function for Trukker+ Recommendations
exports.getTrukkerPlusRecommendations = functions.https.onRequest(async (req, res) => {
  cors(req, res, async () => {
    try {
      // Verify authentication
      if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const idToken = req.headers.authorization.split('Bearer ')[1];
      try {
        await admin.auth().verifyIdToken(idToken);
      } catch (error) {
        console.error('Token verification failed:', error);
        return res.status(401).json({ error: 'Invalid or expired token' });
      }

      const { origin, destination } = req.body;

      if (!origin || !destination) {
        return res.status(400).json({ error: 'Origin and destination are required' });
      }

      // Simulate historical data analysis and generate recommendations
      // In a real scenario, this would query historical shipment data from Firestore
      const recommendations = await generateCarrierRecommendations(origin, destination);

      res.status(200).json(recommendations);
    } catch (error) {
      console.error('Error generating Trukker+ recommendations:', error);
      res.status(500).json({ error: 'Failed to generate recommendations' });
    }
  });
});

async function generateCarrierRecommendations(origin, destination) {
  // Simulate analysis of historical data
  // In production, this would query Firestore for actual historical shipments

  // Mock data based on common routes
  const routeKey = `${origin.toLowerCase()}-${destination.toLowerCase()}`;

  // Default carrier data with variations based on route
  const carriers = [
    {
      name: 'Maersk',
      reliability: 92,
      avgPrice: 2850,
      transitDays: 28,
      marketShare: 35,
      reason: 'Maersk offers the best reliability on this route with consistent transit times and competitive pricing. Their extensive network ensures minimal delays and excellent cargo tracking capabilities.'
    },
    {
      name: 'MSC',
      reliability: 88,
      avgPrice: 2650,
      transitDays: 30,
      marketShare: 28,
      reason: 'MSC provides the most cost-effective solution with good reliability. While transit times are slightly longer, they offer excellent value for money and flexible booking options.'
    },
    {
      name: 'CMA CGM',
      reliability: 85,
      avgPrice: 2750,
      transitDays: 29,
      marketShare: 22,
      reason: 'CMA CGM balances price and service quality well. They have strong presence in both origin and destination ports with reliable feeder services and good customer support.'
    },
    {
      name: 'Hapag-Lloyd',
      reliability: 90,
      avgPrice: 2950,
      transitDays: 27,
      marketShare: 10,
      reason: 'Hapag-Lloyd excels in premium service with fastest transit times. Ideal for time-sensitive cargo with their express services and priority handling.'
    },
    {
      name: 'OOCL',
      reliability: 83,
      avgPrice: 2600,
      transitDays: 31,
      marketShare: 5,
      reason: 'OOCL offers competitive rates with decent service levels. Good option for budget-conscious shipments where transit time is flexible.'
    }
  ];

  // Adjust prices and transit times based on route characteristics
  if (origin.toLowerCase().includes('china') || origin.toLowerCase().includes('shanghai')) {
    carriers.forEach(c => {
      c.avgPrice = Math.round(c.avgPrice * 0.9);
      c.transitDays = Math.round(c.transitDays * 0.85);
    });
  }

  if (destination.toLowerCase().includes('europe') || destination.toLowerCase().includes('rotterdam')) {
    carriers.forEach(c => {
      c.avgPrice = Math.round(c.avgPrice * 1.1);
      c.transitDays = Math.round(c.transitDays * 1.1);
    });
  }

  // Sort by a weighted score (reliability + price efficiency)
  carriers.sort((a, b) => {
    const scoreA = (a.reliability * 2) - (a.avgPrice / 100) - a.transitDays;
    const scoreB = (b.reliability * 2) - (b.avgPrice / 100) - b.transitDays;
    return scoreB - scoreA;
  });

  // Generate market insights
  const insights = generateMarketInsights(origin, destination, carriers);

  return {
    carriers: carriers,
    dataPoints: Math.floor(Math.random() * 2000) + 1000,
    insights: insights,
    generatedAt: new Date().toISOString(),
    route: {
      origin,
      destination
    }
  };
}

function generateMarketInsights(origin, destination, carriers) {
  const avgPrice = carriers.reduce((sum, c) => sum + c.avgPrice, 0) / carriers.length;
  const avgTransit = carriers.reduce((sum, c) => sum + c.transitDays, 0) / carriers.length;

  const insights = [
    `Current market average for ${origin} to ${destination} is $${Math.round(avgPrice)} with ${Math.round(avgTransit)} days transit time.`,
    `Peak season surcharges may apply during Q4. Consider booking early for better rates.`,
    `This route has seen 15% price increase YoY due to increased demand and fuel costs.`,
    `Space availability is generally good on this route with multiple weekly sailings.`,
    `Consider consolidation services for smaller shipments to reduce costs by up to 30%.`
  ];

  // Return a random insight
  return insights[Math.floor(Math.random() * insights.length)];
}

module.exports = {
  getTrukkerPlusRecommendations: exports.getTrukkerPlusRecommendations
};