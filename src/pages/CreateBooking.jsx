import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { doc, getDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import {
  TruckIcon,
  CubeIcon,
  UserGroupIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

const CreateBooking = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const functions = getFunctions();

  // Get schedule/quote data from navigation state
  const { quote, schedule } = location.state || {};

  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Pre-fill from schedule/quote if available
    carrier: quote?.carrier || 'maersk',
    bookingType: 'contract', // or 'spot'
    serviceContractReference: '',
    contractQuotationReference: '',

    // Customer codes
    bookingAgentCode: '',
    serviceContractOwnerCode: '',
    bookingOfficeUNLocationCode: '',

    // Pre-fill from quote/schedule
    portOfLoading: quote?.metadata?.portOfLoading || '',
    portOfDischarge: quote?.metadata?.portOfDischarge || '',
    placeOfReceipt: '',
    placeOfDelivery: '',

    // Vessel/voyage from schedule
    scheduleReference: {
      quoteId: quote?.quoteId,
      scheduleData: schedule,
      vesselIMO: quote?.vesselIMO || schedule?.vesselIMO,
      voyageNumber: quote?.voyageNumber || schedule?.voyageNumber,
      serviceName: quote?.serviceName || schedule?.serviceName,
      departureDate: quote?.departureDate || schedule?.departureDate,
      arrivalDate: quote?.arrivalDate || schedule?.arrivalDate,
    },

    // Shipper details
    shipper: {
      name: '',
      address: {
        street: '',
        city: '',
        postCode: '',
        stateRegion: '',
        countryCode: ''
      },
      contactDetails: {
        name: '',
        phone: '',
        email: currentUser?.email || ''
      },
      taxId: ''
    },

    // Consignee details
    consignee: {
      name: '',
      address: {
        street: '',
        city: '',
        postCode: '',
        stateRegion: '',
        countryCode: ''
      },
      contactDetails: {
        name: '',
        phone: '',
        email: ''
      },
      taxId: ''
    },

    // Cargo details (pre-fill from quote if available)
    commodity: {
      description: '',
      hsCode: '',
      maerskCode: ''
    },
    containerType: quote?.metadata?.containerType || '40ft',
    containerQuantity: quote?.metadata?.containerQuantity || 1,
    weightKg: quote?.metadata?.weightKg || 0,

    // Reefer settings
    isReefer: false,
    reeferSettings: {
      temperature: -18,
      temperatureUnit: 'CEL',
      humidity: 85,
      ventilation: 25
    },

    // Service options
    includePreCarriage: quote?.metadata?.includePreCarriage || false,
    includeOnCarriage: quote?.metadata?.includeOnCarriage || false,

    // Additional references
    customerReference: '',
    purchaseOrderNumber: '',
    specialInstructions: ''
  });

  // Load saved shipping documents on component mount
  useEffect(() => {
    fetchShippingDocuments();
  }, [currentUser]);

  async function fetchShippingDocuments() {
    try {
      const docRef = doc(db, 'shippingDocuments', currentUser.uid);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();

        // Auto-fill Maersk credentials if available
        if (data.maersk && data.maersk.enabled) {
          setFormData(prev => ({
            ...prev,
            bookingAgentCode: data.maersk.bookingAgentCode || prev.bookingAgentCode,
            serviceContractOwnerCode: data.maersk.serviceContractOwnerCode || prev.serviceContractOwnerCode,
            bookingOfficeUNLocationCode: data.maersk.bookingOfficeUnLocode || prev.bookingOfficeUNLocationCode,
            serviceContractReference: data.maersk.serviceContractReference || prev.serviceContractReference,
            contractQuotationReference: data.maersk.contractQuotationReference || prev.contractQuotationReference,
            // Auto-select booking type based on what's filled
            bookingType: data.maersk.serviceContractReference ? 'contract' :
                        data.maersk.contractQuotationReference ? 'spot' : prev.bookingType
          }));

          // Show notification that credentials were loaded
          if (data.maersk.bookingAgentCode || data.maersk.serviceContractOwnerCode) {
            toast.success('Shipping credentials loaded from your profile', {
              duration: 3000,
              icon: '✅'
            });
          }
        }

        // Auto-fill common company info if available
        if (data.common && data.common.companyName) {
          setFormData(prev => ({
            ...prev,
            shipper: {
              ...prev.shipper,
              name: data.common.companyName || prev.shipper.name,
              address: {
                ...prev.shipper.address,
                street: data.common.companyAddress || prev.shipper.address.street
              },
              taxId: data.common.taxId || prev.shipper.taxId
            }
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching shipping documents:', error);
      // Don't show error toast - credentials are optional
    }
  }

  // Country codes for dropdown
  const countryCodes = [
    { code: 'US', name: 'United States' },
    { code: 'CN', name: 'China' },
    { code: 'DE', name: 'Germany' },
    { code: 'GB', name: 'United Kingdom' },
    { code: 'FR', name: 'France' },
    { code: 'NL', name: 'Netherlands' },
    { code: 'BE', name: 'Belgium' },
    { code: 'IT', name: 'Italy' },
    { code: 'ES', name: 'Spain' },
    { code: 'TR', name: 'Turkey' },
    { code: 'IN', name: 'India' },
    { code: 'JP', name: 'Japan' },
    { code: 'KR', name: 'South Korea' },
    { code: 'SG', name: 'Singapore' },
    { code: 'MY', name: 'Malaysia' },
    { code: 'TH', name: 'Thailand' },
    { code: 'AU', name: 'Australia' },
    { code: 'BR', name: 'Brazil' },
    { code: 'MX', name: 'Mexico' },
    { code: 'CA', name: 'Canada' }
  ];

  const handleInputChange = (e, section = null, subsection = null) => {
    const { name, value, type, checked } = e.target;
    const inputValue = type === 'checkbox' ? checked : value;

    if (subsection) {
      setFormData(prev => ({
        ...prev,
        [section]: {
          ...prev[section],
          [subsection]: {
            ...prev[section][subsection],
            [name]: inputValue
          }
        }
      }));
    } else if (section) {
      setFormData(prev => ({
        ...prev,
        [section]: {
          ...prev[section],
          [name]: inputValue
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: inputValue
      }));
    }
  };

  const validateStep = (step) => {
    switch(step) {
      case 1:
        // Validate booking type and references
        if (formData.bookingType === 'contract' && !formData.serviceContractReference) {
          toast.error('Service contract reference is required for contract bookings');
          return false;
        }
        if (formData.bookingType === 'spot' && !formData.contractQuotationReference) {
          toast.error('Quotation reference is required for spot bookings');
          return false;
        }
        if (!formData.bookingAgentCode || !formData.serviceContractOwnerCode || !formData.bookingOfficeUNLocationCode) {
          toast.error('All customer codes are required');
          return false;
        }
        return true;

      case 2:
        // Validate shipper details
        if (!formData.shipper.name || !formData.shipper.address.street ||
            !formData.shipper.address.city || !formData.shipper.address.countryCode) {
          toast.error('Please complete all required shipper fields');
          return false;
        }
        if (!formData.shipper.contactDetails.name ||
            (!formData.shipper.contactDetails.phone && !formData.shipper.contactDetails.email)) {
          toast.error('Shipper contact name and at least phone or email are required');
          return false;
        }
        return true;

      case 3:
        // Validate consignee details
        if (!formData.consignee.name || !formData.consignee.address.street ||
            !formData.consignee.address.city || !formData.consignee.address.countryCode) {
          toast.error('Please complete all required consignee fields');
          return false;
        }
        if (!formData.consignee.contactDetails.name ||
            (!formData.consignee.contactDetails.phone && !formData.consignee.contactDetails.email)) {
          toast.error('Consignee contact name and at least phone or email are required');
          return false;
        }
        return true;

      case 4:
        // Validate cargo details
        if (!formData.commodity.description || formData.containerQuantity < 1 || formData.weightKg <= 0) {
          toast.error('Please complete all cargo details');
          return false;
        }
        return true;

      default:
        return true;
    }
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 5));
    }
  };

  const handlePrevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateStep(currentStep)) {
      return;
    }

    setLoading(true);

    try {
      const createBooking = httpsCallable(functions, 'createBooking');
      const result = await createBooking(formData);

      if (result.data.success) {
        toast.success('Booking created successfully!');
        navigate(`/bookings/${result.data.booking.bookingId}`);
      } else {
        toast.error('Failed to create booking');
      }
    } catch (error) {
      console.error('Error creating booking:', error);
      toast.error(error.message || 'Failed to create booking');
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => {
    const steps = [
      { number: 1, title: 'Contract Details' },
      { number: 2, title: 'Shipper' },
      { number: 3, title: 'Consignee' },
      { number: 4, title: 'Cargo' },
      { number: 5, title: 'Review' }
    ];

    return (
      <div className="flex items-center justify-between mb-8">
        {steps.map((step, index) => (
          <div key={step.number} className="flex items-center">
            <div
              className={`flex items-center justify-center w-10 h-10 rounded-full ${
                currentStep >= step.number
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-200 text-gray-400'
              }`}
            >
              {currentStep > step.number ? (
                <CheckCircleIcon className="w-6 h-6" />
              ) : (
                step.number
              )}
            </div>
            <div className="ml-2">
              <p className={`text-sm font-medium ${
                currentStep >= step.number ? 'text-gray-900' : 'text-gray-400'
              }`}>
                {step.title}
              </p>
            </div>
            {index < steps.length - 1 && (
              <div className={`w-12 h-0.5 ml-4 ${
                currentStep > step.number ? 'bg-purple-600' : 'bg-gray-200'
              }`} />
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderStepContent = () => {
    switch(currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold mb-4">Contract & Reference Details</h3>

            {/* Alert if credentials are missing */}
            {(!formData.bookingAgentCode || !formData.serviceContractOwnerCode) && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-yellow-800">
                  <strong>Tip:</strong> You can save your booking credentials in your{' '}
                  <a
                    href="/shipping-documents"
                    className="text-yellow-900 underline font-medium"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/shipping-documents');
                    }}
                  >
                    Shipping Documents
                  </a>
                  {' '}to auto-fill them for future bookings.
                </p>
              </div>
            )}

            {/* Pre-filled schedule info */}
            {quote && (
              <div className="bg-blue-50 p-4 rounded-lg mb-6">
                <h4 className="font-medium text-blue-900 mb-2">Selected Schedule</h4>
                <div className="grid grid-cols-2 gap-4 text-sm text-blue-800">
                  <div>
                    <span className="font-medium">Vessel:</span> {quote.vessel}
                  </div>
                  <div>
                    <span className="font-medium">Voyage:</span> {quote.voyageNumber}
                  </div>
                  <div>
                    <span className="font-medium">Departure:</span> {quote.departureDate}
                  </div>
                  <div>
                    <span className="font-medium">Arrival:</span> {quote.arrivalDate}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2">Booking Type *</label>
                <select
                  name="bookingType"
                  value={formData.bookingType}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="contract">Contract Booking</option>
                  <option value="spot">Spot Booking</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {formData.bookingType === 'contract' ? 'Service Contract Reference *' : 'Quotation Reference *'}
                </label>
                <input
                  type="text"
                  name={formData.bookingType === 'contract' ? 'serviceContractReference' : 'contractQuotationReference'}
                  value={formData.bookingType === 'contract' ? formData.serviceContractReference : formData.contractQuotationReference}
                  onChange={handleInputChange}
                  placeholder={formData.bookingType === 'contract' ? 'e.g., HHL51800000' : 'e.g., QT123456'}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Booking Agent Code *</label>
                <input
                  type="text"
                  name="bookingAgentCode"
                  value={formData.bookingAgentCode}
                  onChange={handleInputChange}
                  placeholder="e.g., HK40729333"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Service Contract Owner Code *</label>
                <input
                  type="text"
                  name="serviceContractOwnerCode"
                  value={formData.serviceContractOwnerCode}
                  onChange={handleInputChange}
                  placeholder="e.g., 40940729333"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Booking Office UN/LOCODE *</label>
                <input
                  type="text"
                  name="bookingOfficeUNLocationCode"
                  value={formData.bookingOfficeUNLocationCode}
                  onChange={handleInputChange}
                  placeholder="e.g., NLAMS"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  maxLength="5"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Customer Reference</label>
                <input
                  type="text"
                  name="customerReference"
                  value={formData.customerReference}
                  onChange={handleInputChange}
                  placeholder="Your reference number"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold mb-4">Shipper Details</h3>

            <div className="grid grid-cols-2 gap-6">
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-2">Company Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.shipper.name}
                  onChange={(e) => handleInputChange(e, 'shipper')}
                  placeholder="Shipper company name"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium mb-2">Street Address *</label>
                <input
                  type="text"
                  name="street"
                  value={formData.shipper.address.street}
                  onChange={(e) => handleInputChange(e, 'shipper', 'address')}
                  placeholder="Street address"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">City *</label>
                <input
                  type="text"
                  name="city"
                  value={formData.shipper.address.city}
                  onChange={(e) => handleInputChange(e, 'shipper', 'address')}
                  placeholder="City"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">State/Region</label>
                <input
                  type="text"
                  name="stateRegion"
                  value={formData.shipper.address.stateRegion}
                  onChange={(e) => handleInputChange(e, 'shipper', 'address')}
                  placeholder="State or region"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Postal Code</label>
                <input
                  type="text"
                  name="postCode"
                  value={formData.shipper.address.postCode}
                  onChange={(e) => handleInputChange(e, 'shipper', 'address')}
                  placeholder="Postal code"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Country *</label>
                <select
                  name="countryCode"
                  value={formData.shipper.address.countryCode}
                  onChange={(e) => handleInputChange(e, 'shipper', 'address')}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="">Select country</option>
                  {countryCodes.map(country => (
                    <option key={country.code} value={country.code}>
                      {country.name} ({country.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2">
                <h4 className="font-medium mb-2">Contact Details</h4>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Contact Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.shipper.contactDetails.name}
                  onChange={(e) => handleInputChange(e, 'shipper', 'contactDetails')}
                  placeholder="Contact person name"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.shipper.contactDetails.phone}
                  onChange={(e) => handleInputChange(e, 'shipper', 'contactDetails')}
                  placeholder="+1 234 567 8900"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.shipper.contactDetails.email}
                  onChange={(e) => handleInputChange(e, 'shipper', 'contactDetails')}
                  placeholder="contact@example.com"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Tax ID</label>
                <input
                  type="text"
                  name="taxId"
                  value={formData.shipper.taxId}
                  onChange={(e) => handleInputChange(e, 'shipper')}
                  placeholder="Tax ID or VAT number"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold mb-4">Consignee Details</h3>

            <div className="grid grid-cols-2 gap-6">
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-2">Company Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.consignee.name}
                  onChange={(e) => handleInputChange(e, 'consignee')}
                  placeholder="Consignee company name"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium mb-2">Street Address *</label>
                <input
                  type="text"
                  name="street"
                  value={formData.consignee.address.street}
                  onChange={(e) => handleInputChange(e, 'consignee', 'address')}
                  placeholder="Street address"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">City *</label>
                <input
                  type="text"
                  name="city"
                  value={formData.consignee.address.city}
                  onChange={(e) => handleInputChange(e, 'consignee', 'address')}
                  placeholder="City"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">State/Region</label>
                <input
                  type="text"
                  name="stateRegion"
                  value={formData.consignee.address.stateRegion}
                  onChange={(e) => handleInputChange(e, 'consignee', 'address')}
                  placeholder="State or region"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Postal Code</label>
                <input
                  type="text"
                  name="postCode"
                  value={formData.consignee.address.postCode}
                  onChange={(e) => handleInputChange(e, 'consignee', 'address')}
                  placeholder="Postal code"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Country *</label>
                <select
                  name="countryCode"
                  value={formData.consignee.address.countryCode}
                  onChange={(e) => handleInputChange(e, 'consignee', 'address')}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="">Select country</option>
                  {countryCodes.map(country => (
                    <option key={country.code} value={country.code}>
                      {country.name} ({country.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2">
                <h4 className="font-medium mb-2">Contact Details</h4>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Contact Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.consignee.contactDetails.name}
                  onChange={(e) => handleInputChange(e, 'consignee', 'contactDetails')}
                  placeholder="Contact person name"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.consignee.contactDetails.phone}
                  onChange={(e) => handleInputChange(e, 'consignee', 'contactDetails')}
                  placeholder="+1 234 567 8900"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.consignee.contactDetails.email}
                  onChange={(e) => handleInputChange(e, 'consignee', 'contactDetails')}
                  placeholder="contact@example.com"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Tax ID</label>
                <input
                  type="text"
                  name="taxId"
                  value={formData.consignee.taxId}
                  onChange={(e) => handleInputChange(e, 'consignee')}
                  placeholder="Tax ID or VAT number"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold mb-4">Cargo Details</h3>

            <div className="grid grid-cols-2 gap-6">
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-2">Commodity Description *</label>
                <textarea
                  name="description"
                  value={formData.commodity.description}
                  onChange={(e) => handleInputChange(e, 'commodity')}
                  placeholder="Describe the goods being shipped"
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">HS Code</label>
                <input
                  type="text"
                  name="hsCode"
                  value={formData.commodity.hsCode}
                  onChange={(e) => handleInputChange(e, 'commodity')}
                  placeholder="e.g., 851713"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Maersk Commodity Code</label>
                <input
                  type="text"
                  name="maerskCode"
                  value={formData.commodity.maerskCode}
                  onChange={(e) => handleInputChange(e, 'commodity')}
                  placeholder="e.g., 004313"
                  maxLength="6"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Container Type *</label>
                <select
                  name="containerType"
                  value={formData.containerType}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="20ft">20ft Standard</option>
                  <option value="40ft">40ft Standard</option>
                  <option value="40ft-hc">40ft High Cube</option>
                  <option value="20ft-reefer">20ft Reefer</option>
                  <option value="40ft-reefer">40ft Reefer</option>
                  <option value="40ft-hc-reefer">40ft HC Reefer</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Number of Containers *</label>
                <input
                  type="number"
                  name="containerQuantity"
                  value={formData.containerQuantity}
                  onChange={handleInputChange}
                  min="1"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Total Weight (kg) *</label>
                <input
                  type="number"
                  name="weightKg"
                  value={formData.weightKg}
                  onChange={handleInputChange}
                  min="1"
                  placeholder="Weight in kilograms"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Purchase Order Number</label>
                <input
                  type="text"
                  name="purchaseOrderNumber"
                  value={formData.purchaseOrderNumber}
                  onChange={handleInputChange}
                  placeholder="PO number"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Reefer settings if reefer container */}
              {formData.containerType.includes('reefer') && (
                <>
                  <div className="col-span-2">
                    <h4 className="font-medium mb-2">Reefer Settings</h4>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Temperature</label>
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        name="temperature"
                        value={formData.reeferSettings.temperature}
                        onChange={(e) => handleInputChange(e, 'reeferSettings')}
                        className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      <select
                        name="temperatureUnit"
                        value={formData.reeferSettings.temperatureUnit}
                        onChange={(e) => handleInputChange(e, 'reeferSettings')}
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option value="CEL">°C</option>
                        <option value="FAH">°F</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Humidity (%)</label>
                    <input
                      type="number"
                      name="humidity"
                      value={formData.reeferSettings.humidity}
                      onChange={(e) => handleInputChange(e, 'reeferSettings')}
                      min="0"
                      max="100"
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Ventilation (m³/h)</label>
                    <input
                      type="number"
                      name="ventilation"
                      value={formData.reeferSettings.ventilation}
                      onChange={(e) => handleInputChange(e, 'reeferSettings')}
                      min="0"
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </>
              )}

              <div className="col-span-2">
                <h4 className="font-medium mb-2">Service Options</h4>
                <div className="flex space-x-6">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="includePreCarriage"
                      checked={formData.includePreCarriage}
                      onChange={handleInputChange}
                      className="mr-2"
                    />
                    <span className="text-sm">Include Pre-Carriage (Door pickup)</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="includeOnCarriage"
                      checked={formData.includeOnCarriage}
                      onChange={handleInputChange}
                      className="mr-2"
                    />
                    <span className="text-sm">Include On-Carriage (Door delivery)</span>
                  </label>
                </div>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium mb-2">Special Instructions</label>
                <textarea
                  name="specialInstructions"
                  value={formData.specialInstructions}
                  onChange={handleInputChange}
                  placeholder="Any special handling instructions or notes"
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold mb-4">Review Booking</h3>

            {/* Schedule Summary */}
            <div className="bg-gray-50 p-6 rounded-lg">
              <h4 className="font-semibold mb-3 flex items-center">
                <TruckIcon className="w-5 h-5 mr-2" />
                Schedule & Route
              </h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {quote && (
                  <>
                    <div>
                      <span className="text-gray-600">Vessel:</span>
                      <span className="ml-2 font-medium">{quote.vessel}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Voyage:</span>
                      <span className="ml-2 font-medium">{quote.voyageNumber}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Departure:</span>
                      <span className="ml-2 font-medium">{quote.departureDate}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Arrival:</span>
                      <span className="ml-2 font-medium">{quote.arrivalDate}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Contract Details */}
            <div className="bg-gray-50 p-6 rounded-lg">
              <h4 className="font-semibold mb-3 flex items-center">
                <DocumentTextIcon className="w-5 h-5 mr-2" />
                Contract Details
              </h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Booking Type:</span>
                  <span className="ml-2 font-medium capitalize">{formData.bookingType}</span>
                </div>
                <div>
                  <span className="text-gray-600">Reference:</span>
                  <span className="ml-2 font-medium">
                    {formData.bookingType === 'contract'
                      ? formData.serviceContractReference
                      : formData.contractQuotationReference}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Booking Agent:</span>
                  <span className="ml-2 font-medium">{formData.bookingAgentCode}</span>
                </div>
                <div>
                  <span className="text-gray-600">Contract Owner:</span>
                  <span className="ml-2 font-medium">{formData.serviceContractOwnerCode}</span>
                </div>
              </div>
            </div>

            {/* Parties */}
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-gray-50 p-6 rounded-lg">
                <h4 className="font-semibold mb-3 flex items-center">
                  <UserGroupIcon className="w-5 h-5 mr-2" />
                  Shipper
                </h4>
                <div className="text-sm space-y-1">
                  <p className="font-medium">{formData.shipper.name}</p>
                  <p className="text-gray-600">{formData.shipper.address.street}</p>
                  <p className="text-gray-600">
                    {formData.shipper.address.city}, {formData.shipper.address.countryCode}
                  </p>
                  <p className="text-gray-600">Contact: {formData.shipper.contactDetails.name}</p>
                </div>
              </div>

              <div className="bg-gray-50 p-6 rounded-lg">
                <h4 className="font-semibold mb-3 flex items-center">
                  <UserGroupIcon className="w-5 h-5 mr-2" />
                  Consignee
                </h4>
                <div className="text-sm space-y-1">
                  <p className="font-medium">{formData.consignee.name}</p>
                  <p className="text-gray-600">{formData.consignee.address.street}</p>
                  <p className="text-gray-600">
                    {formData.consignee.address.city}, {formData.consignee.address.countryCode}
                  </p>
                  <p className="text-gray-600">Contact: {formData.consignee.contactDetails.name}</p>
                </div>
              </div>
            </div>

            {/* Cargo */}
            <div className="bg-gray-50 p-6 rounded-lg">
              <h4 className="font-semibold mb-3 flex items-center">
                <CubeIcon className="w-5 h-5 mr-2" />
                Cargo Details
              </h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Commodity:</span>
                  <span className="ml-2 font-medium">{formData.commodity.description}</span>
                </div>
                <div>
                  <span className="text-gray-600">Container:</span>
                  <span className="ml-2 font-medium">
                    {formData.containerQuantity} x {formData.containerType}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Weight:</span>
                  <span className="ml-2 font-medium">{formData.weightKg.toLocaleString()} kg</span>
                </div>
                <div>
                  <span className="text-gray-600">Services:</span>
                  <span className="ml-2 font-medium">
                    {formData.includePreCarriage && 'Pre-Carriage '}
                    {formData.includeOnCarriage && 'On-Carriage'}
                    {!formData.includePreCarriage && !formData.includeOnCarriage && 'Port-to-Port'}
                  </span>
                </div>
              </div>
              {formData.containerType.includes('reefer') && (
                <div className="mt-3 pt-3 border-t">
                  <p className="text-sm text-gray-600">
                    Reefer Settings: {formData.reeferSettings.temperature}
                    {formData.reeferSettings.temperatureUnit === 'CEL' ? '°C' : '°F'},
                    {formData.reeferSettings.humidity}% humidity
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold mb-6">Create Booking</h2>

          {renderStepIndicator()}

          <form onSubmit={handleSubmit}>
            {renderStepContent()}

            <div className="mt-8 flex justify-between">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Previous
                </button>
              )}

              <div className="ml-auto space-x-4">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>

                {currentStep < 5 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Creating Booking...' : 'Create Booking'}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateBooking;