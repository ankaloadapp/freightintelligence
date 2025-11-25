import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { db } from '../config/firebase';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import maerskLogo from '../assets/maersk.png';
import mscLogo from '../assets/msc.png';
import cmacgmLogo from '../assets/cmacgm.svg';
import hapagLogo from '../assets/hapag_lloyd.webp';
import ooclLogo from '../assets/oocl.svg';
import {
  KeyIcon,
  InformationCircleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowLeftIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';

function ApiKeys() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // API keys state
  const [apiKeys, setApiKeys] = useState({
    maersk: {
      consumerKey: '',
      consumerSecret: ''
    },
    msc: {
      apiKey: '',
      username: '',
      password: ''
    },
    cmaCgm: {
      clientId: '',
      clientSecret: ''
    },
    hapagLloyd: {
      apiKey: '',
      apiSecret: ''
    },
    oocl: {
      apiKey: '',
      clientId: ''
    }
  });

  useEffect(() => {
    fetchApiKeys();
  }, [currentUser]);

  async function fetchApiKeys() {
    try {
      setFetchingData(true);
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));

      if (userDoc.exists()) {
        const data = userDoc.data();
        setApiKeys({
          maersk: {
            consumerKey: data.carrierApiKeys?.maersk?.consumerKey || '',
            consumerSecret: data.carrierApiKeys?.maersk?.consumerSecret || ''
          },
          msc: {
            apiKey: data.carrierApiKeys?.msc?.apiKey || '',
            username: data.carrierApiKeys?.msc?.username || '',
            password: data.carrierApiKeys?.msc?.password || ''
          },
          cmaCgm: {
            clientId: data.carrierApiKeys?.cmaCgm?.clientId || '',
            clientSecret: data.carrierApiKeys?.cmaCgm?.clientSecret || ''
          },
          hapagLloyd: {
            apiKey: data.carrierApiKeys?.hapagLloyd?.apiKey || '',
            apiSecret: data.carrierApiKeys?.hapagLloyd?.apiSecret || ''
          },
          oocl: {
            apiKey: data.carrierApiKeys?.oocl?.apiKey || '',
            clientId: data.carrierApiKeys?.oocl?.clientId || ''
          }
        });
      }
    } catch (error) {
      console.error('Error fetching API keys:', error);
      toast.error('Failed to load API keys');
    } finally {
      setFetchingData(false);
    }
  }

  function handleApiKeyChange(carrier, field, value) {
    setApiKeys(prev => ({
      ...prev,
      [carrier]: {
        ...prev[carrier],
        [field]: value
      }
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        carrierApiKeys: {
          maersk: {
            consumerKey: apiKeys.maersk.consumerKey || null,
            consumerSecret: apiKeys.maersk.consumerSecret || null
          },
          msc: {
            apiKey: apiKeys.msc.apiKey || null,
            username: apiKeys.msc.username || null,
            password: apiKeys.msc.password || null
          },
          cmaCgm: {
            clientId: apiKeys.cmaCgm.clientId || null,
            clientSecret: apiKeys.cmaCgm.clientSecret || null
          },
          hapagLloyd: {
            apiKey: apiKeys.hapagLloyd.apiKey || null,
            apiSecret: apiKeys.hapagLloyd.apiSecret || null
          },
          oocl: {
            apiKey: apiKeys.oocl.apiKey || null,
            clientId: apiKeys.oocl.clientId || null
          }
        },
        updatedAt: serverTimestamp()
      });

      toast.success('API keys updated successfully!');
    } catch (error) {
      console.error('Error updating API keys:', error);
      toast.error('Failed to update API keys. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    if (window.confirm('Are you sure you want to sign out?')) {
      try {
        await logout();
        navigate('/login');
      } catch (error) {
        console.error('Failed to log out:', error);
      }
    }
  }

  // Check which carriers have API keys configured
  const getCarrierStatus = (carrier) => {
    switch(carrier) {
      case 'maersk':
        return apiKeys.maersk.consumerKey && apiKeys.maersk.consumerSecret;
      case 'msc':
        return apiKeys.msc.apiKey && apiKeys.msc.username && apiKeys.msc.password;
      case 'cmaCgm':
        return apiKeys.cmaCgm.clientId && apiKeys.cmaCgm.clientSecret;
      case 'hapagLloyd':
        return apiKeys.hapagLloyd.apiKey && apiKeys.hapagLloyd.apiSecret;
      case 'oocl':
        return apiKeys.oocl.apiKey && apiKeys.oocl.clientId;
      default:
        return false;
    }
  };

  if (fetchingData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  // Check if any carrier has been configured
  const isAnyCarrierConfigured = () => {
    return getCarrierStatus('maersk') ||
           getCarrierStatus('msc') ||
           getCarrierStatus('cmaCgm') ||
           getCarrierStatus('hapagLloyd') ||
           getCarrierStatus('oocl');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Bar */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20">
            <div className="flex items-center">
              <Logo linkTo="/dashboard" />
            </div>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center space-x-2 text-sm text-gray-700 hover:text-gray-900 focus:outline-none"
                >
                  <span>{currentUser?.displayName || currentUser?.email}</span>
                  <svg className={`w-4 h-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {dropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)}></div>
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
                      <Link
                        to="/profile"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setDropdownOpen(false)}
                      >
                        Profile
                      </Link>
                      <Link
                        to="/support"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setDropdownOpen(false)}
                      >
                        Support
                      </Link>
                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          handleLogout();
                        }}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header with back button */}
        <div className="mb-6">
          <Link
            to="/profile"
            className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeftIcon className="w-4 h-4 mr-2" />
            Back to Profile
          </Link>

          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <ShieldCheckIcon className="w-8 h-8 mr-3 text-purple-600" />
                Carrier API Keys
              </h1>
              <p className="mt-2 text-gray-600">
                Configure API credentials for automated quote requests
              </p>
            </div>
            {isAnyCarrierConfigured() && (
              <div className="flex items-center text-green-600 bg-green-50 px-3 py-1 rounded-full">
                <CheckCircleIcon className="w-5 h-5 mr-1" />
                <span className="text-sm font-medium">Keys Configured</span>
              </div>
            )}
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex items-start">
          <InformationCircleIcon className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">Why are these required?</p>
            <p>API keys allow us to automatically fetch real-time quotes from carriers on your behalf. Your credentials are encrypted and never shared with third parties.</p>
          </div>
        </div>

        {/* Carrier Status Overview */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Configuration Status</h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {['maersk', 'msc', 'cmaCgm', 'hapagLloyd', 'oocl'].map(carrier => (
                  <div key={carrier} className="flex items-center space-x-2">
                    {getCarrierStatus(carrier) ? (
                      <CheckCircleIcon className="w-5 h-5 text-green-500" />
                    ) : (
                      <XCircleIcon className="w-5 h-5 text-gray-400" />
                    )}
                    <span className="text-sm font-medium capitalize">
                      {carrier === 'cmaCgm' ? 'CMA CGM' :
                       carrier === 'hapagLloyd' ? 'Hapag-Lloyd' :
                       carrier === 'msc' ? 'MSC' :
                       carrier === 'oocl' ? 'OOCL' : 'Maersk'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

        {/* Maersk Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <img src={maerskLogo} alt="Maersk" className="h-10 w-auto mr-4" />
              <div>
                <h2 className="text-xl font-bold text-gray-900">Maersk</h2>
                <p className="text-sm text-gray-600">OAuth 2.0 authentication</p>
              </div>
            </div>
            {getCarrierStatus('maersk') && (
              <div className="flex items-center text-green-600">
                <CheckCircleIcon className="w-5 h-5 mr-1" />
                <span className="text-sm font-medium">Configured</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="maersk-consumerKey" className="block text-sm font-medium text-gray-700 mb-2">
                <KeyIcon className="w-4 h-4 inline mr-1" />
                Consumer Key (Client ID)
              </label>
              <input
                type="password"
                id="maersk-consumerKey"
                value={apiKeys.maersk.consumerKey}
                onChange={(e) => handleApiKeyChange('maersk', 'consumerKey', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your Maersk Consumer Key"
              />
              <p className="text-xs text-gray-500 mt-1">Required for API authentication</p>
            </div>
            <div>
              <label htmlFor="maersk-consumerSecret" className="block text-sm font-medium text-gray-700 mb-2">
                <KeyIcon className="w-4 h-4 inline mr-1" />
                Consumer Secret
              </label>
              <input
                type="password"
                id="maersk-consumerSecret"
                value={apiKeys.maersk.consumerSecret}
                onChange={(e) => handleApiKeyChange('maersk', 'consumerSecret', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your Maersk Consumer Secret"
              />
              <p className="text-xs text-gray-500 mt-1">Keep this secret secure</p>
            </div>
          </div>
        </div>

        {/* MSC Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <img src={mscLogo} alt="MSC" className="h-10 w-auto mr-4" />
              <div>
                <h2 className="text-xl font-bold text-gray-900">MSC</h2>
                <p className="text-sm text-gray-600">Mediterranean Shipping Company API</p>
              </div>
            </div>
            {getCarrierStatus('msc') && (
              <div className="flex items-center text-green-600">
                <CheckCircleIcon className="w-5 h-5 mr-1" />
                <span className="text-sm font-medium">Configured</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label htmlFor="msc-apiKey" className="block text-sm font-medium text-gray-700 mb-2">
                <KeyIcon className="w-4 h-4 inline mr-1" />
                API Key
              </label>
              <input
                type="password"
                id="msc-apiKey"
                value={apiKeys.msc.apiKey}
                onChange={(e) => handleApiKeyChange('msc', 'apiKey', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your MSC API Key"
              />
            </div>
            <div>
              <label htmlFor="msc-username" className="block text-sm font-medium text-gray-700 mb-2">
                Username
              </label>
              <input
                type="text"
                id="msc-username"
                value={apiKeys.msc.username}
                onChange={(e) => handleApiKeyChange('msc', 'username', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your MSC Username"
              />
            </div>
            <div>
              <label htmlFor="msc-password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                id="msc-password"
                value={apiKeys.msc.password}
                onChange={(e) => handleApiKeyChange('msc', 'password', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your MSC Password"
              />
            </div>
          </div>
        </div>

        {/* CMA CGM Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <img src={cmacgmLogo} alt="CMA CGM" className="h-10 w-auto mr-4" />
              <div>
                <h2 className="text-xl font-bold text-gray-900">CMA CGM</h2>
                <p className="text-sm text-gray-600">CMA CGM Group API authentication</p>
              </div>
            </div>
            {getCarrierStatus('cmaCgm') && (
              <div className="flex items-center text-green-600">
                <CheckCircleIcon className="w-5 h-5 mr-1" />
                <span className="text-sm font-medium">Configured</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="cmaCgm-clientId" className="block text-sm font-medium text-gray-700 mb-2">
                <KeyIcon className="w-4 h-4 inline mr-1" />
                Client ID
              </label>
              <input
                type="password"
                id="cmaCgm-clientId"
                value={apiKeys.cmaCgm.clientId}
                onChange={(e) => handleApiKeyChange('cmaCgm', 'clientId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your CMA CGM Client ID"
              />
              <p className="text-xs text-gray-500 mt-1">OAuth client identifier</p>
            </div>
            <div>
              <label htmlFor="cmaCgm-clientSecret" className="block text-sm font-medium text-gray-700 mb-2">
                <KeyIcon className="w-4 h-4 inline mr-1" />
                Client Secret
              </label>
              <input
                type="password"
                id="cmaCgm-clientSecret"
                value={apiKeys.cmaCgm.clientSecret}
                onChange={(e) => handleApiKeyChange('cmaCgm', 'clientSecret', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your CMA CGM Client Secret"
              />
              <p className="text-xs text-gray-500 mt-1">Keep this secret secure</p>
            </div>
          </div>
        </div>

        {/* Hapag-Lloyd Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <img src={hapagLogo} alt="Hapag-Lloyd" className="h-10 w-auto mr-4" />
              <div>
                <h2 className="text-xl font-bold text-gray-900">Hapag-Lloyd</h2>
                <p className="text-sm text-gray-600">Hapag-Lloyd API credentials</p>
              </div>
            </div>
            {getCarrierStatus('hapagLloyd') && (
              <div className="flex items-center text-green-600">
                <CheckCircleIcon className="w-5 h-5 mr-1" />
                <span className="text-sm font-medium">Configured</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="hapagLloyd-apiKey" className="block text-sm font-medium text-gray-700 mb-2">
                <KeyIcon className="w-4 h-4 inline mr-1" />
                API Key
              </label>
              <input
                type="password"
                id="hapagLloyd-apiKey"
                value={apiKeys.hapagLloyd.apiKey}
                onChange={(e) => handleApiKeyChange('hapagLloyd', 'apiKey', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your Hapag-Lloyd API Key"
              />
              <p className="text-xs text-gray-500 mt-1">Primary API authentication key</p>
            </div>
            <div>
              <label htmlFor="hapagLloyd-apiSecret" className="block text-sm font-medium text-gray-700 mb-2">
                <KeyIcon className="w-4 h-4 inline mr-1" />
                API Secret
              </label>
              <input
                type="password"
                id="hapagLloyd-apiSecret"
                value={apiKeys.hapagLloyd.apiSecret}
                onChange={(e) => handleApiKeyChange('hapagLloyd', 'apiSecret', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your Hapag-Lloyd API Secret"
              />
              <p className="text-xs text-gray-500 mt-1">Secret key for API access</p>
            </div>
          </div>
        </div>

        {/* OOCL Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <img src={ooclLogo} alt="OOCL" className="h-10 w-auto mr-4" />
              <div>
                <h2 className="text-xl font-bold text-gray-900">OOCL</h2>
                <p className="text-sm text-gray-600">Orient Overseas Container Line API</p>
              </div>
            </div>
            {getCarrierStatus('oocl') && (
              <div className="flex items-center text-green-600">
                <CheckCircleIcon className="w-5 h-5 mr-1" />
                <span className="text-sm font-medium">Configured</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="oocl-apiKey" className="block text-sm font-medium text-gray-700 mb-2">
                <KeyIcon className="w-4 h-4 inline mr-1" />
                API Key
              </label>
              <input
                type="password"
                id="oocl-apiKey"
                value={apiKeys.oocl.apiKey}
                onChange={(e) => handleApiKeyChange('oocl', 'apiKey', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your OOCL API Key"
              />
              <p className="text-xs text-gray-500 mt-1">API authentication key</p>
            </div>
            <div>
              <label htmlFor="oocl-clientId" className="block text-sm font-medium text-gray-700 mb-2">
                <KeyIcon className="w-4 h-4 inline mr-1" />
                Client ID (Customer Code)
              </label>
              <input
                type="password"
                id="oocl-clientId"
                value={apiKeys.oocl.clientId}
                onChange={(e) => handleApiKeyChange('oocl', 'clientId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your OOCL Client ID"
              />
              <p className="text-xs text-gray-500 mt-1">Your OOCL customer identifier</p>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end space-x-4">
          <Link
            to="/profile"
            className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </Link>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving...
              </>
            ) : (
              'Save API Keys'
            )}
          </button>
        </div>
      </main>
    </div>
  );
}

export default ApiKeys;