import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { db } from '../config/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, arrayUnion, getDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import LocationAutocomplete from '../components/LocationAutocomplete';

function NewQuote() {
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
        toast.error('Please enter address in format: Street Address, City, Country');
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

      <main className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Request Freight Quote
          </h1>
          <p className="text-lg text-gray-600">
            Get instant quotes from Maersk, MSC, CMA CGM, Hapag-Lloyd, and OOCL
          </p>
        </div>

        {!checkingApiKeys && !hasApiKeys && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <div className="flex items-start">
              <svg className="w-6 h-6 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div className="flex-1">
                <h3 className="font-medium text-yellow-900 mb-1">API Keys Required</h3>
                <p className="text-sm text-yellow-700 mb-3">
                  You need to add at least one carrier API key to request quotes. Add your API keys in your profile to get started.
                </p>
                <button
                  onClick={() => navigate('/profile')}
                  className="inline-block px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm font-medium hover:bg-yellow-700 transition"
                >
                  Add API Keys
                </button>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          {/* Origin Section */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <div className="w-8 h-8 rounded-full flex items-center justify-center mr-3" style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}>
                <span className="text-white font-bold">1</span>
              </div>
              Origin
            </h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Origin Address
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
              <p className="mt-1 text-xs text-gray-500">Start typing to see location suggestions</p>
            </div>
          </div>

          {/* Destination Section */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <div className="w-8 h-8 rounded-full flex items-center justify-center mr-3" style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}>
                <span className="text-white font-bold">2</span>
              </div>
              Destination
            </h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Destination Address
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
              <p className="mt-1 text-xs text-gray-500">Start typing to see location suggestions</p>
            </div>
          </div>

          {/* Shipment Details */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <div className="w-8 h-8 rounded-full flex items-center justify-center mr-3" style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}>
                <span className="text-white font-bold">3</span>
              </div>
              Shipment Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pickup Date
                </label>
                <input
                  type="date"
                  name="pickupDate"
                  value={formData.pickupDate}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Container Type
                </label>
                <select
                  name="containerType"
                  value={formData.containerType}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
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
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Container Quantity
                </label>
                <input
                  type="number"
                  name="containerQuantity"
                  value={formData.containerQuantity}
                  onChange={handleInputChange}
                  required
                  min="1"
                  step="1"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., 1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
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
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., 15000"
                />
              </div>
            </div>
          </div>

          {/* Additional Services */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <div className="w-8 h-8 rounded-full flex items-center justify-center mr-3" style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}>
                <span className="text-white font-bold">4</span>
              </div>
              Additional Services
            </h2>
            <div className="space-y-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="includePreCarriage"
                  checked={formData.includePreCarriage}
                  onChange={handleInputChange}
                  className="w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                />
                <span className="ml-3 text-gray-700">
                  <span className="font-medium">Include Pre-Carriage</span>
                  <p className="text-sm text-gray-500">Ground transport from origin to nearest port</p>
                </span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="includeOnCarriage"
                  checked={formData.includeOnCarriage}
                  onChange={handleInputChange}
                  className="w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                />
                <span className="ml-3 text-gray-700">
                  <span className="font-medium">Include On-Carriage</span>
                  <p className="text-sm text-gray-500">Ground transport from destination port to final address</p>
                </span>
              </label>
            </div>
          </div>

          {/* Info Box */}
          <div className="mb-8 bg-purple-50 border border-purple-200 rounded-lg p-6">
            <div className="flex items-start">
              <svg className="w-6 h-6 text-purple-600 mt-0.5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <h3 className="font-medium text-purple-900 mb-1">What happens next?</h3>
                <p className="text-sm text-purple-700">
                  We'll contact Maersk, MSC, CMA CGM, Hapag-Lloyd, and OOCL APIs to get you comprehensive quotes including ocean freight and ground transport. You'll receive all quotes within 30 seconds.
                </p>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-lg font-semibold text-white transition-all hover:shadow-lg disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Getting Quotes...
              </span>
            ) : (
              'Get Quotes from All Carriers'
            )}
          </button>
        </form>
      </main>
    </div>
  );
}

export default NewQuote;