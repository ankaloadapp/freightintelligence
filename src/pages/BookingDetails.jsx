import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import {
  DocumentTextIcon,
  TruckIcon,
  UserGroupIcon,
  CubeIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  PencilIcon,
  XMarkIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

const BookingDetails = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const functions = getFunctions();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAmendModal, setShowAmendModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [amendmentData, setAmendmentData] = useState({});
  const [cancelReason, setCancelReason] = useState('OTHERS_CANCELLED_BY_CUSTOMER');
  const [processingAction, setProcessingAction] = useState(false);

  // Cancel reason options
  const cancelReasons = [
    { value: 'CARGO_NOT_READY', label: 'Cargo Not Ready' },
    { value: 'DOCUMENTATION_MISSING', label: 'Documentation Missing' },
    { value: 'DUPLICATE_BOOKING', label: 'Duplicate Booking' },
    { value: 'EQUIPMENT_NOT_AVAILABLE', label: 'Equipment Not Available' },
    { value: 'LC_COMPATIBILITY', label: 'LC Compatibility' },
    { value: 'ORDER_CANCELLED', label: 'Order Cancelled' },
    { value: 'PRICE_NOT_SUITABLE', label: 'Price Not Suitable' },
    { value: 'SCHEDULE_NOT_SUITABLE', label: 'Schedule Not Suitable' },
    { value: 'REBOOKED', label: 'Rebooked' },
    { value: 'TERMINAL_DEADLINES_NOT_SUITABLE', label: 'Terminal Deadlines Not Suitable' },
    { value: 'OTHERS_CANCELLED_BY_CUSTOMER', label: 'Other Reason' }
  ];

  useEffect(() => {
    fetchBookingDetails();
  }, [bookingId]);

  const fetchBookingDetails = async () => {
    try {
      const getBooking = httpsCallable(functions, 'getBooking');
      const result = await getBooking({ bookingId });

      if (result.data.success) {
        setBooking(result.data.booking);

        // Initialize amendment data with current values
        if (result.data.booking.bookingRequest) {
          setAmendmentData({
            containerQuantity: result.data.booking.bookingRequest.containerQuantity,
            weightKg: result.data.booking.bookingRequest.weightKg,
            specialInstructions: result.data.booking.bookingRequest.specialInstructions || ''
          });
        }
      } else {
        toast.error('Failed to fetch booking details');
      }
    } catch (error) {
      console.error('Error fetching booking:', error);
      toast.error(error.message || 'Failed to fetch booking details');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchBookingDetails();
    setRefreshing(false);
    toast.success('Booking details refreshed');
  };

  const handleAmend = async () => {
    if (!booking || booking.status !== 'confirmed') {
      toast.error('Only confirmed bookings can be amended');
      return;
    }

    setProcessingAction(true);
    try {
      const updateBooking = httpsCallable(functions, 'updateBooking');
      const result = await updateBooking({
        bookingId,
        updateRequest: amendmentData
      });

      if (result.data.success) {
        toast.success('Amendment request submitted');
        setShowAmendModal(false);
        await fetchBookingDetails();
      } else {
        toast.error('Failed to submit amendment');
      }
    } catch (error) {
      console.error('Error amending booking:', error);
      toast.error(error.message || 'Failed to amend booking');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleCancel = async () => {
    setProcessingAction(true);
    try {
      const cancelBooking = httpsCallable(functions, 'cancelBooking');
      const result = await cancelBooking({
        bookingId,
        reason: cancelReason
      });

      if (result.data.success) {
        toast.success('Cancellation request submitted');
        setShowCancelModal(false);
        await fetchBookingDetails();
      } else {
        toast.error('Failed to cancel booking');
      }
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast.error(error.message || 'Failed to cancel booking');
    } finally {
      setProcessingAction(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'confirmed':
        return <CheckCircleIcon className="w-6 h-6 text-green-500" />;
      case 'cancelled':
      case 'declined':
      case 'rejected':
        return <XCircleIcon className="w-6 h-6 text-red-500" />;
      case 'processing':
      case 'pending':
      case 'received':
        return <ClockIcon className="w-6 h-6 text-yellow-500" />;
      default:
        return <ExclamationTriangleIcon className="w-6 h-6 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'confirmed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
      case 'declined':
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'processing':
      case 'pending':
      case 'received':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ArrowPathIcon className="w-8 h-8 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading booking details...</p>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ExclamationTriangleIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Booking not found</p>
          <button
            onClick={() => navigate('/bookings')}
            className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            Back to Bookings
          </button>
        </div>
      </div>
    );
  }

  const bookingRequest = booking.bookingRequest || {};
  const confirmedData = booking.confirmedBookingData || {};

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold">Booking Details</h1>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(booking.status)}`}>
                {booking.status?.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-2 border rounded-lg hover:bg-gray-50 transition-colors"
                title="Refresh"
              >
                <ArrowPathIcon className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>

              {booking.status === 'confirmed' && (
                <>
                  <button
                    onClick={() => setShowAmendModal(true)}
                    className="px-4 py-2 border border-purple-600 text-purple-600 rounded-lg hover:bg-purple-50 transition-colors"
                  >
                    <PencilIcon className="w-4 h-4 inline mr-2" />
                    Amend
                  </button>
                  <button
                    onClick={() => setShowCancelModal(true)}
                    className="px-4 py-2 border border-red-600 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <XMarkIcon className="w-4 h-4 inline mr-2" />
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Reference Numbers */}
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Booking ID:</span>
              <span className="ml-2 font-medium">{bookingId}</span>
            </div>
            {booking.carrierBookingReference && (
              <div>
                <span className="text-gray-600">Carrier Reference:</span>
                <span className="ml-2 font-medium">{booking.carrierBookingReference}</span>
              </div>
            )}
            {booking.preliminaryReference && (
              <div>
                <span className="text-gray-600">Preliminary Reference:</span>
                <span className="ml-2 font-medium">{booking.preliminaryReference}</span>
              </div>
            )}
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Schedule & Route */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center">
              <TruckIcon className="w-5 h-5 mr-2" />
              Schedule & Route
            </h2>
            <div className="space-y-3">
              {bookingRequest.scheduleReference?.vesselIMO && (
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Vessel IMO:</span>
                    <p className="font-medium">{bookingRequest.scheduleReference.vesselIMO}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Voyage:</span>
                    <p className="font-medium">{bookingRequest.scheduleReference.voyageNumber}</p>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Port of Loading:</span>
                  <p className="font-medium">{bookingRequest.portOfLoading}</p>
                </div>
                <div>
                  <span className="text-gray-600">Port of Discharge:</span>
                  <p className="font-medium">{bookingRequest.portOfDischarge}</p>
                </div>
                <div>
                  <span className="text-gray-600">Departure:</span>
                  <p className="font-medium">{bookingRequest.scheduleReference?.departureDate}</p>
                </div>
                <div>
                  <span className="text-gray-600">Arrival:</span>
                  <p className="font-medium">{bookingRequest.scheduleReference?.arrivalDate}</p>
                </div>
              </div>

              {/* Cut-off times if confirmed */}
              {confirmedData.shipmentCutOffTimes && confirmedData.shipmentCutOffTimes.length > 0 && (
                <div className="mt-4 pt-4 border-t">
                  <h3 className="font-medium mb-2">Cut-off Times</h3>
                  <div className="space-y-1 text-sm">
                    {confirmedData.shipmentCutOffTimes.map((cutoff, index) => (
                      <div key={index} className="flex justify-between">
                        <span className="text-gray-600">{cutoff.cutOffDateTimeCode}:</span>
                        <span className="font-medium">
                          {new Date(cutoff.cutOffDateTime).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Contract Details */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center">
              <DocumentTextIcon className="w-5 h-5 mr-2" />
              Contract Details
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-gray-600">Booking Type:</span>
                <p className="font-medium capitalize">{bookingRequest.bookingType}</p>
              </div>
              <div>
                <span className="text-gray-600">Contract/Quote Reference:</span>
                <p className="font-medium">
                  {bookingRequest.serviceContractReference || bookingRequest.contractQuotationReference}
                </p>
              </div>
              <div>
                <span className="text-gray-600">Booking Agent:</span>
                <p className="font-medium">{bookingRequest.bookingAgentCode}</p>
              </div>
              <div>
                <span className="text-gray-600">Contract Owner:</span>
                <p className="font-medium">{bookingRequest.serviceContractOwnerCode}</p>
              </div>
              {bookingRequest.customerReference && (
                <div>
                  <span className="text-gray-600">Customer Reference:</span>
                  <p className="font-medium">{bookingRequest.customerReference}</p>
                </div>
              )}
            </div>
          </div>

          {/* Shipper */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center">
              <UserGroupIcon className="w-5 h-5 mr-2" />
              Shipper
            </h2>
            {bookingRequest.shipper && (
              <div className="space-y-2 text-sm">
                <p className="font-medium">{bookingRequest.shipper.name}</p>
                <p className="text-gray-600">{bookingRequest.shipper.address?.street}</p>
                <p className="text-gray-600">
                  {bookingRequest.shipper.address?.city}, {bookingRequest.shipper.address?.countryCode}
                  {bookingRequest.shipper.address?.postCode && ` ${bookingRequest.shipper.address.postCode}`}
                </p>
                {bookingRequest.shipper.contactDetails && (
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-gray-600">Contact: {bookingRequest.shipper.contactDetails.name}</p>
                    {bookingRequest.shipper.contactDetails.phone && (
                      <p className="text-gray-600">Phone: {bookingRequest.shipper.contactDetails.phone}</p>
                    )}
                    {bookingRequest.shipper.contactDetails.email && (
                      <p className="text-gray-600">Email: {bookingRequest.shipper.contactDetails.email}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Consignee */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center">
              <UserGroupIcon className="w-5 h-5 mr-2" />
              Consignee
            </h2>
            {bookingRequest.consignee && (
              <div className="space-y-2 text-sm">
                <p className="font-medium">{bookingRequest.consignee.name}</p>
                <p className="text-gray-600">{bookingRequest.consignee.address?.street}</p>
                <p className="text-gray-600">
                  {bookingRequest.consignee.address?.city}, {bookingRequest.consignee.address?.countryCode}
                  {bookingRequest.consignee.address?.postCode && ` ${bookingRequest.consignee.address.postCode}`}
                </p>
                {bookingRequest.consignee.contactDetails && (
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-gray-600">Contact: {bookingRequest.consignee.contactDetails.name}</p>
                    {bookingRequest.consignee.contactDetails.phone && (
                      <p className="text-gray-600">Phone: {bookingRequest.consignee.contactDetails.phone}</p>
                    )}
                    {bookingRequest.consignee.contactDetails.email && (
                      <p className="text-gray-600">Email: {bookingRequest.consignee.contactDetails.email}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Cargo Details */}
        <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <CubeIcon className="w-5 h-5 mr-2" />
            Cargo Details
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Commodity:</span>
              <p className="font-medium">{bookingRequest.commodity?.description}</p>
            </div>
            <div>
              <span className="text-gray-600">Container Type:</span>
              <p className="font-medium">{bookingRequest.containerType}</p>
            </div>
            <div>
              <span className="text-gray-600">Quantity:</span>
              <p className="font-medium">{bookingRequest.containerQuantity} units</p>
            </div>
            <div>
              <span className="text-gray-600">Weight:</span>
              <p className="font-medium">{bookingRequest.weightKg?.toLocaleString()} kg</p>
            </div>
            {bookingRequest.commodity?.hsCode && (
              <div>
                <span className="text-gray-600">HS Code:</span>
                <p className="font-medium">{bookingRequest.commodity.hsCode}</p>
              </div>
            )}
            <div>
              <span className="text-gray-600">Pre-Carriage:</span>
              <p className="font-medium">{bookingRequest.includePreCarriage ? 'Yes' : 'No'}</p>
            </div>
            <div>
              <span className="text-gray-600">On-Carriage:</span>
              <p className="font-medium">{bookingRequest.includeOnCarriage ? 'Yes' : 'No'}</p>
            </div>
          </div>

          {/* Reefer Settings */}
          {bookingRequest.isReefer && bookingRequest.reeferSettings && (
            <div className="mt-4 pt-4 border-t">
              <h3 className="font-medium mb-2">Reefer Settings</h3>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Temperature:</span>
                  <p className="font-medium">
                    {bookingRequest.reeferSettings.temperature}
                    {bookingRequest.reeferSettings.temperatureUnit === 'CEL' ? '°C' : '°F'}
                  </p>
                </div>
                <div>
                  <span className="text-gray-600">Humidity:</span>
                  <p className="font-medium">{bookingRequest.reeferSettings.humidity}%</p>
                </div>
                <div>
                  <span className="text-gray-600">Ventilation:</span>
                  <p className="font-medium">{bookingRequest.reeferSettings.ventilation} m³/h</p>
                </div>
              </div>
            </div>
          )}

          {/* Special Instructions */}
          {bookingRequest.specialInstructions && (
            <div className="mt-4 pt-4 border-t">
              <h3 className="font-medium mb-2">Special Instructions</h3>
              <p className="text-sm text-gray-600">{bookingRequest.specialInstructions}</p>
            </div>
          )}
        </div>

        {/* Timeline/History */}
        {booking.createdAt && (
          <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
            <h2 className="text-lg font-semibold mb-4">Timeline</h2>
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-purple-600 rounded-full mt-1.5"></div>
                <div className="flex-1">
                  <p className="font-medium">Booking Created</p>
                  <p className="text-sm text-gray-600">
                    {new Date(booking.createdAt.seconds * 1000).toLocaleString()}
                  </p>
                </div>
              </div>
              {booking.updatedAt && booking.updatedAt.seconds !== booking.createdAt.seconds && (
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-1.5"></div>
                  <div className="flex-1">
                    <p className="font-medium">Last Updated</p>
                    <p className="text-sm text-gray-600">
                      {new Date(booking.updatedAt.seconds * 1000).toLocaleString()}
                    </p>
                  </div>
                </div>
              )}
              {booking.status === 'confirmed' && confirmedData.bookingUpdatedDateTime && (
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-green-600 rounded-full mt-1.5"></div>
                  <div className="flex-1">
                    <p className="font-medium">Booking Confirmed</p>
                    <p className="text-sm text-gray-600">
                      {new Date(confirmedData.bookingUpdatedDateTime).toLocaleString()}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Amend Modal */}
      {showAmendModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">Amend Booking</h3>
            <p className="text-sm text-gray-600 mb-4">
              Note: Only limited fields can be amended. Major changes may require a new booking.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Container Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={amendmentData.containerQuantity}
                  onChange={(e) => setAmendmentData({
                    ...amendmentData,
                    containerQuantity: parseInt(e.target.value)
                  })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Weight (kg)</label>
                <input
                  type="number"
                  min="1"
                  value={amendmentData.weightKg}
                  onChange={(e) => setAmendmentData({
                    ...amendmentData,
                    weightKg: parseInt(e.target.value)
                  })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Special Instructions</label>
                <textarea
                  value={amendmentData.specialInstructions}
                  onChange={(e) => setAmendmentData({
                    ...amendmentData,
                    specialInstructions: e.target.value
                  })}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowAmendModal(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAmend}
                disabled={processingAction}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                {processingAction ? 'Processing...' : 'Submit Amendment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4 text-red-600">Cancel Booking</h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to cancel this booking? This action cannot be undone.
            </p>

            <div>
              <label className="block text-sm font-medium mb-2">Cancellation Reason</label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                {cancelReasons.map((reason) => (
                  <option key={reason.value} value={reason.value}>
                    {reason.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
              >
                Keep Booking
              </button>
              <button
                onClick={handleCancel}
                disabled={processingAction}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {processingAction ? 'Processing...' : 'Cancel Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingDetails;