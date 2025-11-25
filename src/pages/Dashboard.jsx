import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { db } from '../config/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, arrayUnion, getDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import LocationAutocomplete from '../components/LocationAutocomplete';

function Dashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [hasApiKeys, setHasApiKeys] = useState(false);
  const [checkingApiKeys, setCheckingApiKeys] = useState(true);

  useEffect(() => {
    checkApiKeys();
  }, [currentUser]);

  async function checkApiKeys() {
    try {
      setCheckingApiKeys(true);
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));

      if (userDoc.exists()) {
        const apiKeys = userDoc.data().carrierApiKeys || {};
        const hasAtLeastOneKey = Object.values(apiKeys).some(key => key !== null && key !== '');
        setHasApiKeys(hasAtLeastOneKey);
      }
    } catch (error) {
      console.error('Error checking API keys:', error);
    } finally {
      setCheckingApiKeys(false);
    }
  }

  // Form state
  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    pickupDate: '',
    containerType: '20ft',
    containerQuantity: '1',
    weightKg: '',
    includePreCarriage: true,
    includeOnCarriage: true,
  });

  function handleInputChange(e) {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  }

  // Parse address to extract city and country
  function parseAddress(address) {
    const parts = address.split(',').map(part => part.trim());

    if (parts.length >= 2) {
      const country = parts[parts.length - 1];
      const city = parts[parts.length - 2];
      const streetAddress = parts.slice(0, -2).join(', ') || city;

      return {
        address: streetAddress,
        city,
        country
      };
    }

    // Fallback if format is not correct
    return {
      address: address,
      city: address,
      country: ''
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!hasApiKeys) {
      toast.error('Please add at least one carrier API key in your profile to request quotes');
      return;
    }

    setLoading(true);

    try {
      // Parse origin and destination addresses
      const originParsed = parseAddress(formData.origin);
      const destinationParsed = parseAddress(formData.destination);

      // Validate that city and country were extracted
      if (!originParsed.country || !destinationParsed.country) {
        toast.error('Please enter address in format: City, Country');
        setLoading(false);
        return;
      }

      // Save quote request to Firestore with parsed data
      const quoteRef = await addDoc(collection(db, 'quoteRequests'), {
        userId: currentUser.uid,
        userEmail: currentUser.email,
        originAddress: originParsed.address,
        originCity: originParsed.city,
        originCountry: originParsed.country,
        destinationAddress: destinationParsed.address,
        destinationCity: destinationParsed.city,
        destinationCountry: destinationParsed.country,
        pickupDate: formData.pickupDate,
        containerType: formData.containerType,
        containerQuantity: formData.containerQuantity,
        weightKg: formData.weightKg,
        includePreCarriage: formData.includePreCarriage,
        includeOnCarriage: formData.includeOnCarriage,
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      // Add quote ID to user's quoteRequests array
      await updateDoc(doc(db, 'users', currentUser.uid), {
        quoteRequests: arrayUnion(quoteRef.id),
        updatedAt: serverTimestamp()
      });

      toast.success('Quote request submitted! Processing quotes from all carriers...');

      // Call Cloud Function to process the quote
      const functions = getFunctions();
      const processQuote = httpsCallable(functions, 'processQuote');

      // Call the function asynchronously (don't wait for it)
      processQuote({ quoteId: quoteRef.id }).catch((error) => {
        console.error('Error processing quote:', error);
      });

      // Reset form
      setFormData({
        origin: '',
        destination: '',
        pickupDate: '',
        containerType: '20ft',
        containerQuantity: '1',
        weightKg: '',
        includePreCarriage: true,
        includeOnCarriage: true,
      });

      // Navigate to quote details page
      setTimeout(() => {
        navigate(`/quotes/${quoteRef.id}`);
      }, 1500);
    } catch (error) {
      console.error('Error submitting quote request:', error);
      toast.error('Failed to submit quote request. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-1">
            Request Freight Quote
          </h1>
          <p className="text-gray-600">
            Get instant quotes from Maersk, MSC, CMA CGM, Hapag-Lloyd, and OOCL
          </p>
        </div>

        {!checkingApiKeys && !hasApiKeys && (
          <div className="mb-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start">
              <svg className="w-5 h-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div className="flex-1">
                <h3 className="font-medium text-yellow-900 text-sm">API Keys Required</h3>
                <p className="text-xs text-yellow-700 mt-1">
                  Add at least one carrier API key in your profile to request quotes.
                </p>
                <button
                  onClick={() => navigate('/profile')}
                  className="mt-2 inline-block px-3 py-1.5 bg-yellow-600 text-white rounded text-xs font-medium hover:bg-yellow-700 transition"
                >
                  Add API Keys
                </button>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          {/* Route Section */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <span className="w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold flex items-center justify-center mr-2">1</span>
              Route
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Origin
                </label>
                <LocationAutocomplete
                  name="origin"
                  value={formData.origin}
                  onChange={handleInputChange}
                  onSelect={(suggestion) => {
                    const location = suggestion.city && suggestion.country
                      ? `${suggestion.city}, ${suggestion.country}`
                      : suggestion.formatted;
                    setFormData(prev => ({
                      ...prev,
                      origin: location
                    }));
                  }}
                  placeholder="e.g., Istanbul, Turkey"
                  required
                  apiKey={import.meta.env.VITE_GEOAPIFY_API_KEY}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Destination
                </label>
                <LocationAutocomplete
                  name="destination"
                  value={formData.destination}
                  onChange={handleInputChange}
                  onSelect={(suggestion) => {
                    const location = suggestion.city && suggestion.country
                      ? `${suggestion.city}, ${suggestion.country}`
                      : suggestion.formatted;
                    setFormData(prev => ({
                      ...prev,
                      destination: location
                    }));
                  }}
                  placeholder="e.g., Rotterdam, Netherlands"
                  required
                  apiKey={import.meta.env.VITE_GEOAPIFY_API_KEY}
                />
              </div>
            </div>
          </div>

          {/* Shipment Details */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <span className="w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold flex items-center justify-center mr-2">2</span>
              Shipment Details
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pickup Date
                </label>
                <input
                  type="date"
                  name="pickupDate"
                  value={formData.pickupDate}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Container Type
                </label>
                <select
                  name="containerType"
                  value={formData.containerType}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                >
                  <option value="20ft">20ft Standard</option>
                  <option value="40ft">40ft Standard</option>
                  <option value="40ft-hc">40ft High Cube</option>
                  <option value="20ft-reefer">20ft Reefer</option>
                  <option value="40ft-reefer">40ft Reefer</option>
                  <option value="open-top">Open Top</option>
                  <option value="flat-rack">Flat Rack</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity
                </label>
                <input
                  type="number"
                  name="containerQuantity"
                  value={formData.containerQuantity}
                  onChange={handleInputChange}
                  required
                  min="1"
                  step="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                  placeholder="1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  name="weightKg"
                  value={formData.weightKg}
                  onChange={handleInputChange}
                  required
                  min="0"
                  step="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                  placeholder="15000"
                />
              </div>
            </div>
          </div>

          {/* Additional Services */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <span className="w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold flex items-center justify-center mr-2">3</span>
              Additional Services
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                <input
                  type="checkbox"
                  name="includePreCarriage"
                  checked={formData.includePreCarriage}
                  onChange={handleInputChange}
                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                />
                <div className="ml-3">
                  <span className="text-sm font-medium text-gray-900">Include Pre-Carriage</span>
                  <p className="text-xs text-gray-500">Ground transport from origin to port</p>
                </div>
              </label>
              <label className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                <input
                  type="checkbox"
                  name="includeOnCarriage"
                  checked={formData.includeOnCarriage}
                  onChange={handleInputChange}
                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                />
                <div className="ml-3">
                  <span className="text-sm font-medium text-gray-900">Include On-Carriage</span>
                  <p className="text-xs text-gray-500">Ground transport from port to destination</p>
                </div>
              </label>
            </div>
          </div>

          {/* Info and Submit */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-gray-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-gray-600">
                We'll get quotes from 5+ carriers within 30 seconds
              </p>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-lg font-semibold text-white transition-all hover:shadow-lg disabled:opacity-50 bg-purple-600 hover:bg-purple-700"
            >
              {loading ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Getting Quotes...
                </span>
              ) : (
                'Get Quotes'
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default Dashboard;