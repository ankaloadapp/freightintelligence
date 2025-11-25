# Carrier Credentials System - Implementation Guide

## Overview

The freight matching system retrieves carrier API credentials **from Firestore on a per-user basis**. Each customer has their own API keys stored securely in their user document.

## How It Works

### 1. User Storage (Firestore)

Credentials are stored in the `users` collection under each user's document:

```
users/{userId}/carrierApiKeys
```

### 2. Data Structure

Each carrier has its own nested object with the required authentication fields:

```typescript
{
  carrierApiKeys: {
    maersk: {
      consumerKey: "user's maersk consumer key",
      consumerSecret: "user's maersk consumer secret"
    },
    msc: {
      apiKey: "user's msc api key",
      username: "user's msc username",
      password: "user's msc password"
    },
    cmaCgm: {
      clientId: "user's cma cgm client id",
      clientSecret: "user's cma cgm client secret"
    },
    hapagLloyd: {
      apiKey: "user's hapag lloyd api key",
      apiSecret: "user's hapag lloyd api secret"
    },
    oocl: {
      apiKey: "user's oocl api key",
      clientId: "user's oocl client id"
    }
  }
}
```

### 3. Authentication Flow

1. **User enters credentials**: Via the Profile page (`src/pages/Profile.jsx`)
2. **Credentials saved**: To Firestore `users/{userId}` document
3. **User requests quote**: Calls `processQuote` or `getQuotes` Firebase Function
4. **Function authenticates user**: Gets `userId` from `context.auth.uid`
5. **Function fetches credentials**: Reads from `users/{userId}/carrierApiKeys`
6. **Function validates credentials**: Checks that required fields exist for each carrier
7. **Function makes API calls**: Uses the user's specific credentials to call carrier APIs

### 4. Validation Logic

Each carrier has different required fields. The validation is handled in:
- **File**: `functions/src/services/quoteProcessing.ts`
- **Method**: `hasValidCredentials(carrier, credentials)`

Validation rules:
- **Maersk**: Requires both `consumerKey` AND `consumerSecret`
- **MSC**: Requires `apiKey`, `username`, AND `password`
- **CMA CGM**: Requires both `clientId` AND `clientSecret`
- **Hapag-Lloyd**: Requires both `apiKey` AND `apiSecret`
- **OOCL**: Requires both `apiKey` AND `clientId`

All credential strings must be at least 10 characters long.

## Implementation Details

### Profile Page (Frontend)
**File**: `src/pages/Profile.jsx`

- Displays input fields for all carrier credentials
- Saves credentials to Firestore on form submit
- Uses nested state structure matching Firestore schema

### Firebase Functions (Backend)
**Files**:
- `functions/src/index.ts` - Entry points that fetch user credentials
- `functions/src/services/quoteProcessing.ts` - Validates and uses credentials

**Key Functions**:
- `processQuote`: Processes saved quote requests with user credentials
- `getQuotes`: Gets real-time quotes using user credentials

### Security Considerations

1. **User Isolation**: Each user can only access their own credentials
2. **Authentication Required**: All functions require authenticated Firebase user
3. **Validation**: Empty or invalid credentials are skipped (carrier won't be queried)
4. **Firestore Rules**: Should restrict read/write to authenticated user's own document

Example Firestore security rule:
```javascript
match /users/{userId} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

## Getting API Keys from Carriers

### Maersk
1. Visit: https://developer.maersk.com/
2. Register and create an application
3. Subscribe to required APIs
4. Get Consumer Key & Consumer Secret

### MSC
1. Visit: https://www.mymsc.com/
2. Contact: api.support@msc.com
3. Request API access
4. Get API Key, Username, and Password

### CMA CGM
1. Visit: https://ecommerce.cma-cgm.com/
2. Contact: digital.services@cma-cgm.com
3. Request API access
4. Get Client ID & Client Secret

### Hapag-Lloyd
1. Visit: https://developer.hapag-lloyd.com/
2. Register and create application
3. Select required APIs
4. Get API Key & API Secret

### OOCL
1. Visit: https://www.cargosmart.com/
2. Contact: ecom@oocl.com
3. Request API access
4. Get API Key & Client ID (Customer Code)

## Making Real API Calls

Currently, the system uses **mock data** for quotes. To implement real API calls:

1. Open: `functions/src/services/quoteProcessing.ts`
2. Find method: `getQuoteFromCarrier()`
3. Replace mock implementation with actual HTTP calls using the credentials
4. See the detailed documentation comment in that method for each carrier's:
   - API endpoints
   - Authentication methods
   - Required headers
   - Request/response formats

Example for Maersk (OAuth 2.0):
```typescript
// 1. Get OAuth token
const tokenResponse = await axios.post(
  'https://api.maersk.com/oauth2/access_token',
  {
    grant_type: 'client_credentials',
    client_id: credentials.consumerKey,
    client_secret: credentials.consumerSecret
  }
);

// 2. Make API call with token
const quoteResponse = await axios.post(
  'https://api.maersk.com/products/ocean-products',
  quoteRequestData,
  {
    headers: {
      Authorization: `Bearer ${tokenResponse.data.access_token}`
    }
  }
);
```

## Testing

To test the credential system:

1. **Add test credentials**: Go to Profile page and enter test API keys
2. **Check Firestore**: Verify credentials are saved with correct structure
3. **Request quote**: Submit a quote request
4. **Check logs**: Firebase Functions logs will show which carriers were queried
5. **Verify results**: Only carriers with valid credentials will return quotes

## Troubleshooting

### No quotes returned
- Check that user has entered credentials in Profile
- Verify credentials meet minimum length requirements (10+ characters)
- Check Firebase Functions logs for validation errors

### Wrong credential structure
- Ensure Firestore data matches the nested structure shown above
- Each carrier should be an object, not a string
- All required fields for the carrier must be present

### API calls failing
- Verify credentials are valid with the carrier
- Check carrier API documentation for changes
- Review Firebase Functions logs for error details
- Test credentials directly with carrier's API documentation

## Future Enhancements

1. **Credential Encryption**: Add encryption at rest for stored credentials
2. **Credential Validation**: Test credentials with carrier APIs before saving
3. **Credential Expiry**: Handle OAuth token refresh automatically
4. **Rate Limiting**: Per-user rate limiting based on carrier quotas
5. **Credential Health**: Monitor and alert if credentials become invalid
