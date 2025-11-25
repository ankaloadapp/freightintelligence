import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import {
  DocumentTextIcon,
  BuildingOfficeIcon,
  UserGroupIcon,
  GlobeAltIcon,
  InformationCircleIcon,
  CheckCircleIcon,
  ArrowLeftIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';

function ShippingDocuments() {
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Form state for shipping documents
  const [documents, setDocuments] = useState({
    // Maersk specific
    maersk: {
      bookingAgentCode: '',
      serviceContractOwnerCode: '',
      bookingOfficeUnLocode: '',
      serviceContractReference: '',
      contractQuotationReference: '',
      enabled: false
    },
    // MSC specific (for future)
    msc: {
      customerCode: '',
      bookingOffice: '',
      contractNumber: '',
      enabled: false
    },
    // CMA CGM specific (for future)
    cmacgm: {
      customerReference: '',
      agentCode: '',
      contractReference: '',
      enabled: false
    },
    // Common shipping info
    common: {
      companyName: '',
      companyAddress: '',
      taxId: '',
      eoriNumber: '', // Economic Operators Registration and Identification
      iataCode: '',
      scacCode: '', // Standard Carrier Alpha Code
      fmcNumber: '' // Federal Maritime Commission
    }
  });

  useEffect(() => {
    fetchDocuments();
  }, [currentUser]);

  async function fetchDocuments() {
    try {
      setLoading(true);
      const docRef = doc(db, 'shippingDocuments', currentUser.uid);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        setDocuments(prev => ({
          ...prev,
          ...data
        }));
      }
    } catch (error) {
      console.error('Error fetching shipping documents:', error);
      toast.error('Failed to load shipping documents');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    try {
      setSaving(true);

      const docRef = doc(db, 'shippingDocuments', currentUser.uid);
      const dataToSave = {
        ...documents,
        userId: currentUser.uid,
        updatedAt: new Date().toISOString(),
        email: currentUser.email
      };

      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        await updateDoc(docRef, dataToSave);
      } else {
        await setDoc(docRef, {
          ...dataToSave,
          createdAt: new Date().toISOString()
        });
      }

      toast.success('Shipping documents saved successfully');
    } catch (error) {
      console.error('Error saving shipping documents:', error);
      toast.error('Failed to save shipping documents');
    } finally {
      setSaving(false);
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

  const handleInputChange = (section, field, value) => {
    setDocuments(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  const isAnyDocumentFilled = () => {
    return documents.maersk.bookingAgentCode ||
           documents.maersk.serviceContractOwnerCode ||
           documents.maersk.bookingOfficeUnLocode ||
           documents.maersk.serviceContractReference;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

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
                Shipping Documents & Credentials
              </h1>
              <p className="mt-2 text-gray-600">
                Store your carrier-specific codes and credentials for faster booking
              </p>
            </div>
            {isAnyDocumentFilled() && (
              <div className="flex items-center text-green-600 bg-green-50 px-3 py-1 rounded-full">
                <CheckCircleIcon className="w-5 h-5 mr-1" />
                <span className="text-sm font-medium">Documents Saved</span>
              </div>
            )}
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex items-start">
          <InformationCircleIcon className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">Why are these required?</p>
            <p>These credentials are required by shipping carriers to create bookings. They identify your company account, determine applicable rates, and ensure proper documentation. Save them here once, and they'll auto-fill when creating bookings.</p>
          </div>
        </div>

        {/* Maersk Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                <span className="text-2xl">🚢</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Maersk Line</h2>
                <p className="text-sm text-gray-600">DCSA v2 Booking Credentials</p>
              </div>
            </div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={documents.maersk.enabled}
                onChange={(e) => handleInputChange('maersk', 'enabled', e.target.checked)}
                className="mr-2 rounded text-purple-600 focus:ring-purple-500"
              />
              <span className="text-sm text-gray-700">Enable Maersk Bookings</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <UserGroupIcon className="w-4 h-4 inline mr-1" />
                Booking Agent Code *
              </label>
              <input
                type="text"
                value={documents.maersk.bookingAgentCode}
                onChange={(e) => handleInputChange('maersk', 'bookingAgentCode', e.target.value)}
                placeholder="e.g., HK40729333"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-gray-500 mt-1">Your Maersk customer identification number</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <BuildingOfficeIcon className="w-4 h-4 inline mr-1" />
                Service Contract Owner Code *
              </label>
              <input
                type="text"
                value={documents.maersk.serviceContractOwnerCode}
                onChange={(e) => handleInputChange('maersk', 'serviceContractOwnerCode', e.target.value)}
                placeholder="e.g., 40940729333"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-gray-500 mt-1">Code of the contract owner (your company or parent)</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <GlobeAltIcon className="w-4 h-4 inline mr-1" />
                Booking Office UN/LOCODE *
              </label>
              <input
                type="text"
                value={documents.maersk.bookingOfficeUnLocode}
                onChange={(e) => handleInputChange('maersk', 'bookingOfficeUnLocode', e.target.value.toUpperCase())}
                placeholder="e.g., NLAMS, USNYC"
                maxLength={5}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-gray-500 mt-1">5-character UN location code for booking office</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <DocumentTextIcon className="w-4 h-4 inline mr-1" />
                Service Contract Reference
              </label>
              <input
                type="text"
                value={documents.maersk.serviceContractReference}
                onChange={(e) => handleInputChange('maersk', 'serviceContractReference', e.target.value)}
                placeholder="e.g., SC123456789"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-gray-500 mt-1">For contract bookings (leave empty for spot)</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <DocumentTextIcon className="w-4 h-4 inline mr-1" />
                Contract Quotation Reference
              </label>
              <input
                type="text"
                value={documents.maersk.contractQuotationReference}
                onChange={(e) => handleInputChange('maersk', 'contractQuotationReference', e.target.value)}
                placeholder="e.g., CQ987654321"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-gray-500 mt-1">For spot bookings (leave empty for contract)</p>
            </div>
          </div>
        </div>

        {/* Common Shipping Information */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center mb-6">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
              <DocumentTextIcon className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Common Shipping Information</h2>
              <p className="text-sm text-gray-600">General company and regulatory information</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Name
              </label>
              <input
                type="text"
                value={documents.common.companyName}
                onChange={(e) => handleInputChange('common', 'companyName', e.target.value)}
                placeholder="Your company legal name"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tax ID / VAT Number
              </label>
              <input
                type="text"
                value={documents.common.taxId}
                onChange={(e) => handleInputChange('common', 'taxId', e.target.value)}
                placeholder="e.g., DE123456789"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                EORI Number
              </label>
              <input
                type="text"
                value={documents.common.eoriNumber}
                onChange={(e) => handleInputChange('common', 'eoriNumber', e.target.value)}
                placeholder="Economic Operator Registration"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-gray-500 mt-1">Required for EU customs clearance</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                FMC Number
              </label>
              <input
                type="text"
                value={documents.common.fmcNumber}
                onChange={(e) => handleInputChange('common', 'fmcNumber', e.target.value)}
                placeholder="Federal Maritime Commission"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-gray-500 mt-1">For US-based forwarders</p>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Address
              </label>
              <textarea
                value={documents.common.companyAddress}
                onChange={(e) => handleInputChange('common', 'companyAddress', e.target.value)}
                placeholder="Full company address for documentation"
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>
        </div>

        {/* Future Carriers Preview */}
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Coming Soon</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg p-4 border border-gray-200 opacity-60">
              <h4 className="font-medium text-gray-900">MSC</h4>
              <p className="text-sm text-gray-600 mt-1">Mediterranean Shipping Company credentials</p>
            </div>
            <div className="bg-white rounded-lg p-4 border border-gray-200 opacity-60">
              <h4 className="font-medium text-gray-900">CMA CGM</h4>
              <p className="text-sm text-gray-600 mt-1">CMA CGM Line booking credentials</p>
            </div>
            <div className="bg-white rounded-lg p-4 border border-gray-200 opacity-60">
              <h4 className="font-medium text-gray-900">Hapag-Lloyd</h4>
              <p className="text-sm text-gray-600 mt-1">Hapag-Lloyd booking credentials</p>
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
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {saving ? (
              <>
                <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving...
              </>
            ) : (
              'Save Documents'
            )}
          </button>
        </div>
      </main>
    </div>
  );
}

export default ShippingDocuments;