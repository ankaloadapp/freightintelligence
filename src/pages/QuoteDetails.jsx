import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { doc, getDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import AIRecommendations from '../components/AIRecommendations';
import maerskLogo from '../assets/maersk.png';
import mscLogo from '../assets/msc.png';
import cmacgmLogo from '../assets/cmacgm.svg';
import hapagLogo from '../assets/hapag_lloyd.webp';
import ooclLogo from '../assets/oocl.svg';

function QuoteDetails() {
  const { quoteId } = useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState(null);

  const carrierLogos = {
    'Maersk': maerskLogo,
    'MSC': mscLogo,
    'CMA CGM': cmacgmLogo,
    'Hapag-Lloyd': hapagLogo,
    'OOCL': ooclLogo,
  };

  useEffect(() => {
    fetchQuoteDetails();
  }, [quoteId]);

  // Poll for updates when status is pending or processing
  useEffect(() => {
    if (quote && (quote.status === 'pending' || quote.status === 'processing')) {
      const interval = setInterval(() => {
        fetchQuoteDetails();
      }, 3000); // Poll every 3 seconds

      return () => clearInterval(interval);
    }
  }, [quote?.status]);

  async function fetchQuoteDetails() {
    try {
      setLoading(true);
      const quoteDoc = await getDoc(doc(db, 'quoteRequests', quoteId));

      if (quoteDoc.exists() && quoteDoc.data().userId === currentUser.uid) {
        setQuote({
          id: quoteDoc.id,
          ...quoteDoc.data(),
          createdAt: quoteDoc.data().createdAt?.toDate() || new Date(),
        });
      } else {
        toast.error('Quote not found');
        navigate('/quotes');
      }
    } catch (error) {
      console.error('Error fetching quote details:', error);
      toast.error('Failed to load quote details');
      navigate('/quotes');
    } finally {
      setLoading(false);
    }
  }

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatPortCode = (code) => {
    if (!code) return 'N/A';

    // Common port code mappings
    const portNames = {
      'FRMRS': 'Marseille, France',
      'FRFOS': 'Fos-sur-Mer, France',
      'TRIZM': 'İzmir, Turkey',
      'TRALI': 'Aliağa, Turkey',
      'TRIST': 'Istanbul, Turkey',
      'NLRTM': 'Rotterdam, Netherlands',
      'DEHAM': 'Hamburg, Germany',
      'BEANR': 'Antwerp, Belgium',
      'ESVLC': 'Valencia, Spain',
      'ESBCN': 'Barcelona, Spain',
      'CNSHA': 'Shanghai, China',
      'SGSIN': 'Singapore',
      'AEJEA': 'Jebel Ali, UAE',
      'USNYC': 'New York, USA',
      'USLAX': 'Los Angeles, USA',
    };

    return portNames[code] || code;
  };

  // Get carrier quotes from Firestore (populated by Cloud Function)
  const carrierQuotes = quote?.quotes?.map((quoteData) => ({
    ...quoteData,
    logo: carrierLogos[quoteData.carrier] || ''
  })) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{ borderColor: '#563ACC' }}></div>
          </div>
        ) : quote ? (
          <>
            {/* Back Button */}
            <Link
              to="/quotes"
              className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to My Quotes
            </Link>

            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-4xl font-bold text-gray-900">Quote Details</h1>
                <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                  quote.status === 'pending' || quote.status === 'processing'
                    ? 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                    : quote.status === 'completed'
                    ? 'bg-green-100 text-green-800 border border-green-200'
                    : 'bg-red-100 text-red-800 border border-red-200'
                }`}>
                  {quote.status === 'pending' ? 'Pending' :
                   quote.status === 'processing' ? 'Processing' :
                   quote.status === 'completed' ? 'Completed' : 'Failed'}
                </span>
              </div>
              <p className="text-gray-600">Requested on {formatDate(quote.createdAt)}</p>
            </div>

            {/* Shipment Details Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Shipment Information</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Origin */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Origin</h3>
                  <p className="text-lg font-semibold text-gray-900">{quote.originCity}, {quote.originCountry}</p>
                  <p className="text-gray-600">{quote.originAddress}</p>
                </div>

                {/* Destination */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Destination</h3>
                  <p className="text-lg font-semibold text-gray-900">{quote.destinationCity}, {quote.destinationCountry}</p>
                  <p className="text-gray-600">{quote.destinationAddress}</p>
                </div>

                {/* Container Details */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Container Details</h3>
                  <div className="space-y-2">
                    <p className="text-gray-900">
                      <span className="font-medium">Type:</span> {quote.containerType || '20FT'}{' '}
                      <span className="text-gray-600">({quote.containerCategory || 'Standard'})</span>
                    </p>
                    <p className="text-gray-900">
                      <span className="font-medium">Weight:</span> {quote.weightKg ? `${Number(quote.weightKg).toLocaleString()} kg` : 'Not specified'}
                    </p>
                    {quote.containerQuantity && (
                      <p className="text-gray-900">
                        <span className="font-medium">Quantity:</span> {quote.containerQuantity} container{quote.containerQuantity > 1 ? 's' : ''}
                      </p>
                    )}
                  </div>
                </div>

                {/* Pickup Details */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Pickup Details</h3>
                  <div className="space-y-2">
                    <p className="text-gray-900"><span className="font-medium">Date:</span> {quote.pickupDate || 'Not specified'}</p>
                    <p className="text-gray-900"><span className="font-medium">Time:</span> {quote.pickupTime || 'Flexible'}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Additional Services</h3>
                <div className="flex flex-wrap gap-2">
                  {quote.includePreCarriage && (
                    <span className="px-3 py-1 bg-purple-50 text-purple-700 rounded-full text-sm font-medium">
                      Pre-Carriage Included
                    </span>
                  )}
                  {quote.includeOnCarriage && (
                    <span className="px-3 py-1 bg-purple-50 text-purple-700 rounded-full text-sm font-medium">
                      On-Carriage Included
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* AI Recommendations Section - Shown when quote is completed */}
            {quote.status === 'completed' && (
              <div className="mb-8">
                <AIRecommendations quoteData={quote} visible={true} />
              </div>
            )}

            {/* Carrier Quotes Section */}
            {quote.status === 'pending' || quote.status === 'processing' ? (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
                <div className="max-w-md mx-auto">
                  <div className="animate-spin rounded-full h-16 w-16 border-b-2 mx-auto mb-6" style={{ borderColor: '#563ACC' }}></div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">
                    {quote.status === 'processing' ? 'Processing Quotes' : 'Fetching Quotes'}
                  </h3>
                  <p className="text-gray-600 mb-6">
                    We're contacting all major carriers to get you the best quotes. This usually takes 10-30 seconds.
                  </p>
                  <div className="flex justify-center gap-4 flex-wrap">
                    {Object.entries(carrierLogos).map(([name, logo]) => (
                      <img
                        key={name}
                        src={logo}
                        alt={name}
                        className="h-8 opacity-30"
                        title={name}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : quote.status === 'failed' ? (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
                <div className="max-w-md mx-auto">
                  <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-6">
                    <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">Quote Processing Failed</h3>
                  <p className="text-gray-600 mb-6">
                    {quote.error || 'An error occurred while processing your quote request. Please try again.'}
                  </p>
                  <Link
                    to="/dashboard"
                    className="inline-block px-6 py-3 rounded-lg text-sm font-semibold text-white transition-all hover:shadow-lg"
                    style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}
                  >
                    Create New Quote
                  </Link>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Carrier Quotes</h2>
                  <p className="text-gray-600">Sorted by total price (lowest first)</p>
                </div>

                <div className="space-y-4">
                  {carrierQuotes.map((carrierQuote, index) => (
                    <div
                      key={index}
                      className={`bg-white rounded-2xl shadow-sm border-2 p-6 transition-all hover:shadow-lg ${
                        index === 0
                          ? 'border-green-500 relative'
                          : 'border-gray-200 hover:border-purple-200'
                      }`}
                    >
                      {index === 0 && (
                        <div className="absolute -top-3 left-6 px-3 py-1 bg-green-500 text-white text-xs font-bold rounded-full">
                          BEST PRICE
                        </div>
                      )}

                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                        {/* Carrier Info */}
                        <div className="flex items-center gap-4">
                          <img src={carrierQuote.logo} alt={carrierQuote.carrier} className="h-12" />
                          <div>
                            <h3 className="text-xl font-bold text-gray-900">{carrierQuote.carrier}</h3>
                            <p className="text-sm text-gray-600">{carrierQuote.vessel}</p>
                          </div>
                        </div>

                        {/* Price Breakdown or Schedule Info */}
                        <div className="flex-1">
                          {carrierQuote.total !== undefined && carrierQuote.total !== null ? (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <p className="text-gray-500 mb-1">Ocean Freight</p>
                                <p className="font-semibold text-gray-900">{formatCurrency(carrierQuote.oceanFreight)}</p>
                              </div>
                              {carrierQuote.preCarriage > 0 && (
                                <div>
                                  <p className="text-gray-500 mb-1">Pre-Carriage</p>
                                  <p className="font-semibold text-gray-900">{formatCurrency(carrierQuote.preCarriage)}</p>
                                </div>
                              )}
                              {carrierQuote.onCarriage > 0 && (
                                <div>
                                  <p className="text-gray-500 mb-1">On-Carriage</p>
                                  <p className="font-semibold text-gray-900">{formatCurrency(carrierQuote.onCarriage)}</p>
                                </div>
                              )}
                              <div>
                                <p className="text-gray-500 mb-1">Transit Time</p>
                                <p className="font-semibold text-gray-900">{carrierQuote.transitTime}</p>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <p className="text-gray-500 mb-1">Transit Time</p>
                                <p className="font-semibold text-gray-900">{carrierQuote.transitTime}</p>
                              </div>
                              {carrierQuote.gateInDeadline && (
                                <div>
                                  <p className="text-gray-500 mb-1">Gate-in Deadline</p>
                                  <p className="font-semibold text-gray-900">{new Date(carrierQuote.gateInDeadline).toLocaleDateString()}</p>
                                </div>
                              )}
                              {carrierQuote.serviceName && (
                                <div>
                                  <p className="text-gray-500 mb-1">Service</p>
                                  <p className="font-semibold text-gray-900">{carrierQuote.serviceName}</p>
                                </div>
                              )}
                              {carrierQuote.voyageNumber && (
                                <div>
                                  <p className="text-gray-500 mb-1">Voyage</p>
                                  <p className="font-semibold text-gray-900">{carrierQuote.voyageNumber}</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Total Price or Contact Message */}
                        <div className="text-right">
                          {carrierQuote.total !== undefined && carrierQuote.total !== null ? (
                            <>
                              <p className="text-sm text-gray-500 mb-1">Total Price</p>
                              <p className="text-3xl font-bold" style={{ color: '#563ACC' }}>
                                {formatCurrency(carrierQuote.total)}
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="text-sm text-gray-500 mb-1">Pricing</p>
                              <p className="text-lg font-bold text-gray-900">Contact for Quote</p>
                            </>
                          )}
                          <button
                            onClick={() => {
                              navigate('/bookings/create', {
                                state: {
                                  quote: carrierQuote,
                                  schedule: carrierQuote.metadata
                                }
                              });
                            }}
                            className="mt-3 px-6 py-2 rounded-lg text-sm font-semibold text-white transition-all hover:shadow-lg"
                            style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}>
                            Book Now
                          </button>
                        </div>
                      </div>

                      {/* Schedule Details */}
                      <div className="mt-4 pt-4 border-t border-gray-200 flex items-center justify-between text-sm">
                        <div>
                          <span className="text-gray-500">Departure: </span>
                          <span className="font-medium text-gray-900">{carrierQuote.departureDate}</span>
                        </div>
                        <div className="hidden md:block text-gray-300">→</div>
                        <div>
                          <span className="text-gray-500">Arrival: </span>
                          <span className="font-medium text-gray-900">{carrierQuote.arrivalDate}</span>
                        </div>
                      </div>

                      {/* Maersk-specific Route Details */}
                      {carrierQuote.carrier === 'Maersk' && carrierQuote.metadata?.transportLegs && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <details className="group">
                            <summary className="cursor-pointer text-sm font-medium text-purple-600 hover:text-purple-800 flex items-center justify-between">
                              <span>View Route Details</span>
                              <svg className="w-4 h-4 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </summary>

                            <div className="mt-4 space-y-4">
                              {/* Key Information */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {carrierQuote.vesselIMO && (
                                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                    <p className="text-xs text-green-600 font-semibold mb-1">Vessel IMO</p>
                                    <p className="text-sm font-mono text-green-900">{carrierQuote.vesselIMO}</p>
                                  </div>
                                )}
                                {carrierQuote.gateInDeadline && (
                                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                                    <p className="text-xs text-orange-600 font-semibold mb-1">Gate-in Deadline</p>
                                    <p className="text-sm font-medium text-orange-900">{new Date(carrierQuote.gateInDeadline).toLocaleString()}</p>
                                  </div>
                                )}
                              </div>

                              {/* Transport Legs */}
                              <div className="space-y-3">
                                <h4 className="text-sm font-semibold text-gray-900">Transport Journey</h4>
                                {carrierQuote.metadata.transportLegs.map((leg, legIndex) => (
                                  <div key={legIndex} className="relative pl-6 pb-3">
                                    {/* Timeline connector */}
                                    {legIndex < carrierQuote.metadata.transportLegs.length - 1 && (
                                      <div className="absolute left-2 top-6 bottom-0 w-0.5 bg-gray-300"></div>
                                    )}

                                    {/* Mode icon */}
                                    <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-purple-600 flex items-center justify-center">
                                      {leg.mode === 'VESSEL' ? (
                                        <span className="text-[8px] text-white">🚢</span>
                                      ) : leg.mode === 'TRUCK' ? (
                                        <span className="text-[8px] text-white">🚛</span>
                                      ) : leg.mode === 'RAIL' ? (
                                        <span className="text-[8px] text-white">🚂</span>
                                      ) : (
                                        <span className="text-[8px] text-white">📦</span>
                                      )}
                                    </div>

                                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                                      <div className="flex items-start justify-between mb-2">
                                        <div>
                                          <span className="text-xs font-semibold text-gray-500">{leg.mode}</span>
                                          {leg.vesselName && (
                                            <p className="text-sm font-medium text-gray-900">{leg.vesselName}</p>
                                          )}
                                          {leg.voyageNumber && (
                                            <p className="text-xs text-gray-600">Voyage: {leg.voyageNumber}</p>
                                          )}
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-2 gap-3 text-xs">
                                        <div>
                                          <p className="text-gray-500 mb-1">From</p>
                                          <p className="font-medium text-gray-900">{formatPortCode(leg.departure?.location)}</p>
                                          {leg.departure?.date && (
                                            <p className="text-gray-600">
                                              {new Date(leg.departure.date).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                              })}
                                            </p>
                                          )}
                                        </div>
                                        <div>
                                          <p className="text-gray-500 mb-1">To</p>
                                          <p className="font-medium text-gray-900">{formatPortCode(leg.arrival?.location)}</p>
                                          {leg.arrival?.date && (
                                            <p className="text-gray-600">
                                              {new Date(leg.arrival.date).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                              })}
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Cut-off Times */}
                              {carrierQuote.metadata.cutOffTimes && carrierQuote.metadata.cutOffTimes.length > 0 && (
                                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                                  <h4 className="text-xs font-semibold text-orange-800 mb-2">⚠️ Cut-off Times</h4>
                                  <div className="space-y-1">
                                    {carrierQuote.metadata.cutOffTimes.map((cutOff, idx) => (
                                      <div key={idx} className="flex justify-between text-xs">
                                        <span className="text-orange-700">{cutOff.type}</span>
                                        <span className="font-medium text-orange-900">{cutOff.dateTime}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </details>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}

export default QuoteDetails;
