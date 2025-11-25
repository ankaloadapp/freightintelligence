import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '../config/firebase';
import { doc, updateDoc } from 'firebase/firestore';

function AIRecommendations({ quoteData, visible = true }) {
  const [aiInsights, setAiInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (visible && quoteData) {
      // Check if we already have cached AI recommendations
      if (quoteData.aiRecommendations && !error) {
        console.log('Using cached AI recommendations');
        setAiInsights(quoteData.aiRecommendations);
        setLoading(false);
      } else {
        fetchAIRecommendations();
      }
    }
  }, [visible, quoteData]);

  async function fetchAIRecommendations(forceRefresh = false) {
    try {
      setLoading(true);
      setError(null);

      // Get current user's ID token for authentication
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) {
        throw new Error('You must be logged in to get AI recommendations');
      }

      const idToken = await user.getIdToken();

      // Call HTTP Firebase Function with CORS support
      const response = await fetch(
        'https://us-central1-freight-matching.cloudfunctions.net/getAIRecommendations',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            origin: quoteData.originCity || quoteData.origin,
            destination: quoteData.destinationCity || quoteData.destination,
            containerType: quoteData.containerType || '40HC',
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch AI recommendations');
      }

      const result = await response.json();
      console.log('AI Recommendations result:', result);
      setAiInsights(result);

      // Save the AI recommendations to Firestore for future use
      if (quoteData.id) {
        try {
          await updateDoc(doc(db, 'quoteRequests', quoteData.id), {
            aiRecommendations: result,
            aiRecommendationsGeneratedAt: new Date()
          });
          console.log('Saved AI recommendations to Firestore');
        } catch (saveError) {
          console.error('Failed to save AI recommendations to Firestore:', saveError);
          // Don't throw here - we still want to show the recommendations even if saving fails
        }
      }
    } catch (err) {
      console.error('Error fetching AI recommendations:', err);
      setError(err.message || 'Failed to fetch AI recommendations');
    } finally {
      setLoading(false);
    }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 },
  };

  if (!visible) return null;

  return (
    <AnimatePresence>
      {loading && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200 p-6"
        >
          <div className="flex items-center space-x-4">
            {/* Animated AI Icon */}
            <div className="relative w-12 h-12 flex-shrink-0">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl opacity-20 animate-pulse"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <svg className="w-7 h-7 text-purple-600 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              {/* Orbiting dots */}
              <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
                <div className="absolute top-0 left-1/2 w-1.5 h-1.5 bg-purple-600 rounded-full -translate-x-1/2"></div>
              </div>
              <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s', animationDelay: '1s' }}>
                <div className="absolute bottom-0 left-1/2 w-1.5 h-1.5 bg-indigo-600 rounded-full -translate-x-1/2"></div>
              </div>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">AI is analyzing your route...</p>
              <p className="text-xs text-gray-600 mt-0.5">Processing market data and trends</p>
            </div>
          </div>
        </motion.div>
      )}

      {error && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-2xl bg-red-50 border border-red-200 p-4"
        >
          <div className="flex items-start space-x-3">
            <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-red-900">Unable to load AI insights</p>
              <p className="text-xs text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* AI Insights Content - Minimalistic */}
      {!loading && !error && aiInsights && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-purple-700 p-6 shadow-xl"
        >
          {/* Animated background */}
          <div className="absolute inset-0 opacity-30">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-pink-300 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          </div>

          <div className="relative z-10">
            <div className="flex items-start space-x-4">
              {/* AI Icon with animation */}
              <div className="relative w-12 h-12 flex-shrink-0">
                <div className="absolute inset-0 bg-white/20 rounded-xl backdrop-blur-xl"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                {/* Orbiting particles */}
                <div className="absolute inset-0 animate-spin" style={{ animationDuration: '4s' }}>
                  <div className="absolute top-0 left-1/2 w-1 h-1 bg-white rounded-full -translate-x-1/2"></div>
                </div>
                <div className="absolute inset-0 animate-spin" style={{ animationDuration: '4s', animationDelay: '2s' }}>
                  <div className="absolute bottom-0 left-1/2 w-1 h-1 bg-pink-300 rounded-full -translate-x-1/2"></div>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-3">
                  <h3 className="text-lg font-bold text-white">AI Recommendation</h3>
                  <span className="px-2 py-0.5 bg-white/20 backdrop-blur-xl rounded-full text-xs text-white font-medium">
                    {aiInsights.confidence_score || 0}% confidence
                  </span>
                </div>

                {/* AI Generated Text */}
                {aiInsights.llm_insights && aiInsights.llm_insights.detailed_analysis ? (
                  <p className="text-white/90 text-sm leading-relaxed line-clamp-3">
                    {aiInsights.llm_insights.detailed_analysis}
                  </p>
                ) : (
                  <p className="text-white/90 text-sm leading-relaxed">
                    Based on {aiInsights.route_analysis?.historical_shipments || 0} historical shipments, we predict a price of{' '}
                    <span className="font-bold text-white">{formatCurrency(aiInsights.price_insights?.predicted_range?.most_likely || 0)}</span>
                    {' '}for this route. We recommend using{' '}
                    <span className="font-bold text-white">{aiInsights.carrier_recommendations?.primary_carrier || 'a reliable carrier'}</span>.
                  </p>
                )}

                {/* Stats */}
                <div className="flex items-center space-x-4 mt-4">
                  <div className="flex items-center space-x-2">
                    <svg className="w-4 h-4 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-white/80 text-xs">
                      {(aiInsights.route_analysis?.historical_shipments || 0) === 0
                        ? 'Unavailable'
                        : `${formatCurrency(aiInsights.price_insights?.predicted_range?.min || 0)} - ${formatCurrency(aiInsights.price_insights?.predicted_range?.max || 0)}`
                      }
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <svg className="w-4 h-4 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-white/80 text-xs">{aiInsights.carrier_recommendations?.primary_carrier || 'N/A'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default AIRecommendations;
