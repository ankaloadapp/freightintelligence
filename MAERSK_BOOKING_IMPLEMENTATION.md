# Maersk Ocean Booking v2 (DCSA) Implementation Guide

## Overview
This document describes the complete Maersk Booking v2 integration that has been implemented in the Freight Matching platform. The integration follows the DCSA (Digital Container Shipping Association) standard for ocean freight bookings.

## Implementation Summary

### Backend Components

#### 1. **Type Definitions** (`functions/src/services/carriers/maerskBookingTypes.ts`)
- Complete TypeScript types matching the DCSA OpenAPI specification
- Covers all booking operations: Create, Read, Update, Cancel
- Includes party management, equipment specifications, and location types

#### 2. **Booking Client** (`functions/src/services/carriers/maerskBookingClient.ts`)
- OAuth 2.0 authentication with token caching
- Methods for:
  - `createBooking()` - Create new bookings
  - `getBooking()` - Retrieve booking details
  - `updateBooking()` - Amend existing bookings
  - `cancelBooking()` - Cancel bookings
  - `pollBookingStatus()` - Poll for confirmation
  - `buildBookingFromSchedule()` - Convert schedule data to booking request

#### 3. **Booking Service** (`functions/src/services/bookingService.ts`)
- Orchestrates booking operations across all carriers
- Handles Firestore persistence
- Manages asynchronous status polling
- Provides unified interface for frontend

#### 4. **Cloud Functions** (`functions/src/index.ts`)
- `createBooking` - Create new booking
- `getBooking` - Get booking details
- `getUserBookings` - List user's bookings
- `updateBooking` - Amend booking
- `cancelBooking` - Cancel booking

### Frontend Components

#### 1. **Create Booking** (`src/pages/CreateBooking.jsx`)
- Multi-step wizard with 5 steps:
  1. Contract Details
  2. Shipper Information
  3. Consignee Information
  4. Cargo Details
  5. Review & Confirm
- Integrates with schedule selection from quotes
- Supports both contract and spot bookings
- Reefer container configuration

#### 2. **Booking Details** (`src/pages/BookingDetails.jsx`)
- Comprehensive booking view
- Real-time status updates
- Amend booking modal
- Cancel booking modal with reason selection
- Timeline view of booking history

#### 3. **Bookings List** (`src/pages/Bookings.jsx`)
- Table view of all user bookings
- Status indicators
- Quick navigation to details
- Links to create new bookings

#### 4. **Quote Integration** (`src/pages/QuoteDetails.jsx`)
- "Book Now" button on each quote
- Passes schedule data to booking creation
- Pre-fills booking form with quote details

## API Configuration

### Environment Variables
```bash
# For Production
MAERSK_CONSUMER_KEY=your_consumer_key
MAERSK_CONSUMER_SECRET=your_consumer_secret

# Environment can be: production, stage, test
MAERSK_ENVIRONMENT=production
```

### Endpoints
- **Production**: https://api.maersk.com/booking/ocean/dcsa/v2
- **Staging**: https://api-stage.maersk.com/booking/ocean/dcsa/v2
- **Test**: https://api-cdt.maersk.com/booking/ocean/dcsa/v2

## Required Customer Codes

To create a booking, users need:
1. **Booking Agent Code** (e.g., HK40729333)
2. **Service Contract Owner Code** (e.g., 40940729333)
3. **Booking Office UN/LOCODE** (e.g., NLAMS)
4. Either:
   - **Service Contract Reference** for contract bookings
   - **Contract Quotation Reference** for spot bookings

## Testing Instructions

### 1. Setup
```bash
# Install dependencies
cd functions
npm install

# Deploy functions
firebase deploy --only functions

# Start frontend
cd ..
npm run dev
```

### 2. Create a Test Booking

1. **Request a Quote**:
   - Go to Dashboard
   - Enter origin/destination
   - Select container type
   - Submit quote request

2. **Select a Schedule**:
   - View quote details
   - Click "Book Now" on a Maersk quote

3. **Complete Booking Form**:
   - Step 1: Enter contract details and customer codes
   - Step 2: Fill shipper information
   - Step 3: Fill consignee information
   - Step 4: Specify cargo details
   - Step 5: Review and submit

4. **Monitor Booking**:
   - View booking in "My Bookings"
   - Check status updates
   - Access detailed view

### 3. Test Amendment

1. Go to booking details
2. Click "Amend" button (only for confirmed bookings)
3. Modify allowed fields:
   - Container quantity
   - Weight
   - Special instructions
4. Submit amendment

### 4. Test Cancellation

1. Go to booking details
2. Click "Cancel" button
3. Select cancellation reason
4. Confirm cancellation

## Booking Flow

```mermaid
graph TD
    A[Quote Selected] --> B[Create Booking Form]
    B --> C[Submit to Maersk API]
    C --> D[Receive Booking Request Reference]
    D --> E[Poll for Status]
    E --> F{Status?}
    F -->|RECEIVED| G[Continue Polling]
    F -->|CONFIRMED| H[Show Confirmed Booking]
    F -->|REJECTED| I[Show Error]
    G --> E
    H --> J[Enable Amend/Cancel]
```

## Status Values

- **RECEIVED**: Booking request received by carrier
- **PENDING_UPDATE**: Update required from customer
- **UPDATE_RECEIVED**: Amendment received
- **CONFIRMED**: Booking confirmed
- **PENDING_AMENDMENT**: Amendment in progress
- **REJECTED**: Booking rejected before confirmation
- **DECLINED**: Booking declined after confirmation
- **CANCELLED**: Booking cancelled
- **COMPLETED**: Transport document surrendered

## Error Handling

The system handles:
- Invalid credentials
- Missing required fields
- Network timeouts
- Rate limiting
- Malformed requests
- Business rule violations

Error messages are user-friendly and actionable.

## Security Considerations

1. **Authentication**:
   - OAuth 2.0 tokens cached server-side
   - Credentials stored in Firestore (encrypted)
   - Consumer keys never exposed to frontend

2. **Authorization**:
   - Users can only access their own bookings
   - Booking operations require authentication
   - Rate limiting per consumer key

3. **Data Validation**:
   - Input validation on both frontend and backend
   - Type checking with TypeScript
   - Schema validation against DCSA spec

## Limitations

Current implementation does not support:
- Dangerous Goods (DG)
- Out of Gauge (OOG) cargo
- SOC (Shipper Owned Containers)
- Instant booking confirmations
- Multiple commodity lines
- SpotFMC bookings

## Future Enhancements

1. **Booking Status Webhook**:
   - Real-time status updates
   - Eliminate polling

2. **Document Management**:
   - Bill of Lading generation
   - Shipping Instructions
   - Transport documents

3. **Advanced Features**:
   - DG/OOG support
   - Value Added Services (VAS)
   - Freetime extensions
   - Multi-commodity support

## Troubleshooting

### Common Issues

1. **"No carrier API keys configured"**
   - Solution: Add Maersk credentials in Profile settings

2. **"Booking Office UN/LOCODE invalid"**
   - Solution: Use valid 5-character UN/LOCODE (e.g., NLAMS)

3. **"Service contract reference required"**
   - Solution: Provide valid contract reference for contract bookings

4. **"Booking stuck in processing"**
   - Solution: Check backend logs, may be awaiting carrier response

### Debug Commands

```bash
# View function logs
firebase functions:log

# Test booking creation
curl -X POST https://your-region-your-project.cloudfunctions.net/createBooking \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d @test-booking.json

# Check Firestore booking document
firebase firestore:get bookings/BOOKING_ID
```

## Support

For issues or questions:
1. Check error messages in browser console
2. Review Cloud Functions logs
3. Verify Maersk API credentials
4. Contact Maersk API support for carrier-specific issues

## Files Added/Modified

### New Files
- `/functions/src/services/carriers/maerskBookingTypes.ts`
- `/functions/src/services/carriers/maerskBookingClient.ts`
- `/functions/src/services/bookingService.ts`
- `/src/pages/CreateBooking.jsx`
- `/src/pages/BookingDetails.jsx`
- `/src/pages/Bookings.jsx`

### Modified Files
- `/functions/src/index.ts` - Added booking endpoints
- `/src/App.jsx` - Added booking routes
- `/src/pages/QuoteDetails.jsx` - Added "Book Now" button

## Deployment

```bash
# Backend deployment
cd functions
npm run build
firebase deploy --only functions

# Frontend deployment
cd ..
npm run build
firebase deploy --only hosting
```

---

This implementation provides a complete, production-ready Maersk Booking v2 integration following DCSA standards, with full support for creating, viewing, amending, and cancelling ocean freight bookings.