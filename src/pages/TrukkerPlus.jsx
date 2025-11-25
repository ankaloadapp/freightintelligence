import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import maerskLogo from '../assets/maersk.png';
import mscLogo from '../assets/msc.png';
import cmacgmLogo from '../assets/cmacgm.svg';
import hapagLogo from '../assets/hapag_lloyd.webp';
import ooclLogo from '../assets/oocl.svg';

function TrukkerPlus() {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);

  const carrierLogos = {
    'Maersk': maerskLogo,
    'MSC': mscLogo,
    'CMA CGM': cmacgmLogo,
    'Hapag-Lloyd': hapagLogo,
    'OOCL': ooclLogo,
  };

  async function handleGetRecommendations(e) {
    e.preventDefault();

    if (!origin.trim() || !destination.trim()) {
      toast.error('Please enter both origin and destination');
      return;
    }

    try {
      setLoading(true);
      setRecommendations(null);

      // Get current user's ID token for authentication
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) {
        toast.error('Please sign in to use Trukker+');
        return;
      }

      const idToken = await user.getIdToken();

      // Call the Trukker+ recommendations function
      const response = await fetch(
        'https://us-central1-freight-matching.cloudfunctions.net/getTrukkerPlusRecommendations',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            origin: origin.trim(),
            destination: destination.trim()
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get recommendations');
      }

      const result = await response.json();
      setRecommendations(result);
    } catch (error) {
      console.error('Error getting recommendations:', error);
      toast.error(error.message || 'Failed to get recommendations');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center justify-center space-x-2 mb-4"
          >
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl blur-lg opacity-60 animate-pulse"></div>
              <div className="relative bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-1 rounded-xl text-sm font-bold">
                TRUKKER+
              </div>
            </div>
            <span className="text-xs text-gray-600 font-medium">AI Powered</span>
          </motion.div>

          <h1 className="text-4xl font-bold text-gray-900 mb-3">
            Smart Carrier Selection
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Get instant AI-powered carrier recommendations based on historical performance data.
            Perfect for quick decisions on which shipping line to contact.
          </p>
        </div>

        {/* Input Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="max-w-3xl mx-auto mb-12"
        >
          <form onSubmit={handleGetRecommendations} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Origin
                </label>
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="e.g., Shanghai, China"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all"
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Destination
                </label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g., Los Angeles, USA"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all"
                  disabled={loading}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !origin.trim() || !destination.trim()}
              className="w-full px-8 py-4 rounded-xl text-white font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transform hover:scale-[1.02] active:scale-[0.98]"
              style={{
                background: loading ? '#9ca3af' : 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)'
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Analyzing Route Data...
                </span>
              ) : (
                'Get Carrier Recommendations'
              )}
            </button>
          </form>
        </motion.div>

        {/* Recommendations Results */}
        <AnimatePresence>
          {recommendations && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-5xl mx-auto"
            >
              {/* Summary Card */}
              <div className="bg-gradient-to-br from-purple-600 via-indigo-600 to-purple-700 rounded-2xl p-6 mb-8 text-white shadow-xl">
                <div className="flex items-center space-x-3 mb-3">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <h2 className="text-xl font-bold">AI Analysis Complete</h2>
                </div>
                <p className="text-white/90">
                  {recommendations.dataPoints > 0
                    ? `Based on ${recommendations.dataPoints} historical shipments on this route,`
                    : 'No historical data found for this route.'
                  }
                  {' '}here are the top carrier recommendations for {origin} → {destination}
                </p>
              </div>

              {/* No Data Message */}
              {recommendations.dataPoints === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-amber-50 rounded-2xl p-6 border border-amber-200 mb-6"
                >
                  <div className="flex items-start space-x-3">
                    <svg className="w-6 h-6 text-amber-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <div>
                      <p className="text-sm font-semibold text-amber-900 mb-1">Route Not Found</p>
                      <p className="text-sm text-amber-800">
                        We don't have historical data for this route. Please check the spelling of your origin and destination ports,
                        or try using port codes (e.g., "IZMIT" instead of "Izmit, Turkey").
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Top 3 Carriers - Only show if we have real data */}
              {recommendations.dataPoints > 0 && (
              <div className="space-y-4">
                {recommendations.carriers?.slice(0, 3).map((carrier, index) => (
                  <motion.div
                    key={carrier.name}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`bg-white rounded-2xl shadow-sm border-2 p-6 ${
                      index === 0 ? 'border-green-500' : 'border-gray-200'
                    }`}
                  >
                    {index === 0 && (
                      <div className="inline-block px-3 py-1 bg-green-500 text-white text-xs font-bold rounded-full mb-4">
                        TOP RECOMMENDATION
                      </div>
                    )}

                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4">
                        <div className="relative">
                          <div className={`text-3xl font-bold ${
                            index === 0 ? 'text-green-500' :
                            index === 1 ? 'text-gray-600' : 'text-gray-500'
                          }`}>
                            #{index + 1}
                          </div>
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            {carrierLogos[carrier.name] && (
                              <img src={carrierLogos[carrier.name]} alt={carrier.name} className="h-10" />
                            )}
                            <h3 className="text-2xl font-bold text-gray-900">{carrier.name}</h3>
                          </div>

                          {/* Key Metrics */}
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                            <div>
                              <p className="text-xs text-gray-500 mb-1">Reliability</p>
                              <div className="flex items-center space-x-1">
                                <div className="text-lg font-bold text-gray-900">{carrier.reliability}%</div>
                                <div className="flex">
                                  {[...Array(5)].map((_, i) => (
                                    <svg
                                      key={i}
                                      className={`w-3 h-3 ${
                                        i < Math.round(carrier.reliability / 20)
                                          ? 'text-yellow-500'
                                          : 'text-gray-300'
                                      }`}
                                      fill="currentColor"
                                      viewBox="0 0 20 20"
                                    >
                                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div>
                              <p className="text-xs text-gray-500 mb-1">Avg Price</p>
                              <p className="text-lg font-bold text-gray-900">${carrier.avgPrice}</p>
                            </div>

                            <div>
                              <p className="text-xs text-gray-500 mb-1">Transit Time</p>
                              <p className="text-lg font-bold text-gray-900">{carrier.transitDays} days</p>
                            </div>

                            <div>
                              <p className="text-xs text-gray-500 mb-1">Market Share</p>
                              <p className="text-lg font-bold text-gray-900">{carrier.marketShare}%</p>
                            </div>
                          </div>

                          {/* Why Choose This Carrier */}
                          <div className="bg-gray-50 rounded-lg p-4">
                            <p className="text-sm font-semibold text-gray-700 mb-2">Why {carrier.name}?</p>
                            <p className="text-sm text-gray-600 leading-relaxed">
                              {carrier.reason}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
              )}

              {/* Additional Insights */}
              {recommendations.insights && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-8 bg-blue-50 rounded-2xl p-6 border border-blue-200"
                >
                  <div className="flex items-start space-x-3">
                    <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                      <p className="text-sm font-semibold text-blue-900 mb-1">Market Insights</p>
                      <p className="text-sm text-blue-800">{recommendations.insights}</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default TrukkerPlus;