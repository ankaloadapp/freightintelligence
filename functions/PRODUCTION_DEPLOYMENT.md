# Production Deployment Guide

## Overview

Your freight matching system is now production-ready with real API integrations for all major carriers. This guide covers deployment, testing, and monitoring.

## System Architecture

```
User → Firebase Auth → Cloud Functions → Carrier API Clients → Carrier APIs
                              ↓
                          Firestore (User Credentials)
```

### Components

1. **Frontend** (`src/pages/Profile.jsx`)
   - Users enter their carrier API credentials
   - Credentials stored securely in Firestore

2. **Backend** (`functions/src/`)
   - Firebase Cloud Functions handle quote requests
   - Carrier clients make authenticated API calls
   - Results aggregated and returned to user

3. **Carrier Clients** (`functions/src/services/carriers/`)
   - **MaerskClient**: OAuth 2.0 authentication
   - **MSCClient**: API Key + Basic Auth
   - **CMACGMClient**: OAuth 2.0 authentication
   - **HapagLloydClient**: API Key + API Secret
   - **OOCLClient**: API Key + Client ID

## Pre-Deployment Checklist

### 1. Get API Credentials from Carriers

Before deploying, ensure you or your users have valid API credentials:

- ✅ **Maersk**: Consumer Key + Consumer Secret from https://developer.maersk.com/
- ✅ **MSC**: API Key + Username + Password from api.support@msc.com
- ✅ **CMA CGM**: Client ID + Client Secret from digital.services@cma-cgm.com
- ✅ **Hapag-Lloyd**: API Key + API Secret from https://developer.hapag-lloyd.com/
- ✅ **OOCL**: API Key + Client ID from ecom@oocl.com

### 2. Test Carrier APIs

Test each carrier's credentials manually before deploying:

```bash
# Example: Test Maersk OAuth
curl -X POST https://api.maersk.com/oauth2/access_token \
  -d "grant_type=client_credentials" \
  -d "client_id=YOUR_CONSUMER_KEY" \
  -d "client_secret=YOUR_CONSUMER_SECRET"
```

### 3. Configure Firestore Security Rules

Ensure Firestore rules protect user credentials:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own documents
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Quote requests belong to users
    match /quoteRequests/{requestId} {
      allow read, write: if request.auth != null &&
                           resource.data.userId == request.auth.uid;
    }
  }
}
```

## Deployment Steps

### 1. Build the Functions

```bash
cd functions
npm install
npm run build
```

### 2. Deploy to Firebase

```bash
# Deploy only functions
firebase deploy --only functions

# Or deploy everything
firebase deploy
```

### 3. Deploy Frontend

```bash
# Build frontend
npm run build

# Deploy hosting
firebase deploy --only hosting
```

## Testing in Production

### 1. Test with Real Credentials

1. Navigate to Profile page
2. Enter valid API credentials for at least one carrier
3. Save credentials
4. Go to Dashboard and request a quote
5. Verify quotes are returned

### 2. Monitor Firebase Functions Logs

```bash
# Stream logs in real-time
firebase functions:log --only processQuote,getQuotes

# Or view in Firebase Console
# https://console.firebase.google.com/project/YOUR_PROJECT/functions/logs
```

### 3. Check for Errors

Look for these in the logs:

```
✅ Good: "Requesting quote from Maersk"
✅ Good: "Successfully retrieved quote from maersk"
❌ Error: "Maersk authentication failed"
❌ Error: "Maersk API error: 401 Unauthorized"
```

## Common Issues & Solutions

### Issue 1: Authentication Failures

**Symptom**: "Authentication failed" errors in logs

**Solutions**:
- Verify credentials are correct in Profile page
- Check credentials haven't expired
- Ensure credentials have correct permissions with carrier
- Test credentials directly with carrier's API

### Issue 2: No Quotes Returned

**Symptom**: Empty quotes array returned

**Solutions**:
- Check that at least one carrier has valid credentials
- Verify user entered credentials correctly (no extra spaces)
- Check Firebase Functions logs for specific errors
- Verify carrier APIs are accessible (not blocking Firebase IPs)

### Issue 3: Timeout Errors

**Symptom**: Functions timing out

**Solutions**:
- Increase function timeout in `functions/src/index.ts`:
  ```typescript
  export const getQuotes = functions
    .runWith({ timeoutSeconds: 60 }) // Increase from default 30s
    .https.onCall(async (data, context) => {
  ```
- Check if carrier APIs are responding slowly
- Consider implementing caching for frequent requests

### Issue 4: OAuth Token Expiry

**Symptom**: "Token expired" errors after some time

**Solutions**:
- Tokens are automatically refreshed
- Check token expiry logic in carrier clients
- Verify system time is correct (for token validation)

## Monitoring & Observability

### 1. Firebase Console

Monitor in real-time:
- **Functions**: https://console.firebase.google.com/project/YOUR_PROJECT/functions
- **Firestore**: https://console.firebase.google.com/project/YOUR_PROJECT/firestore
- **Authentication**: https://console.firebase.google.com/project/YOUR_PROJECT/authentication

### 2. Key Metrics to Watch

- **Success Rate**: % of successful quote requests
- **Response Time**: Average time to get quotes
- **Error Rate**: % of failed requests by carrier
- **Active Users**: Number of users with configured credentials

### 3. Set Up Alerts

Create alerts in Firebase Console:
- Function error rate > 5%
- Function execution time > 30s
- Authentication failures > 10 per hour

## Performance Optimization

### 1. Enable Caching (Future Enhancement)

Cache carrier responses for identical requests:

```typescript
// Example: Cache quotes for 5 minutes
const cacheKey = `quote_${originCity}_${destCity}_${date}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);

// Get fresh quote
const quote = await carrierClient.getQuote(request);

// Cache for 5 minutes
await redis.setex(cacheKey, 300, JSON.stringify(quote));
```

### 2. Parallel Processing

Quotes from all carriers are already fetched in parallel using `Promise.allSettled()`.

### 3. Regional Deployment

Deploy functions closer to carrier APIs:

```typescript
export const api = functions
  .region('us-central1', 'europe-west1') // Multi-region
  .https.onRequest(app);
```

## Security Best Practices

### 1. API Key Rotation

Encourage users to rotate credentials periodically:
- Add "Last Updated" date in Profile page
- Show warning if credentials haven't been updated in 90 days

### 2. Rate Limiting

Implement per-user rate limiting:

```typescript
const userRequests = await db.collection('rateLimits')
  .doc(userId)
  .get();

if (userRequests.data()?.count > 100) {
  throw new Error('Rate limit exceeded');
}
```

### 3. Audit Logging

Log all API calls for security audits:

```typescript
await db.collection('auditLog').add({
  userId,
  action: 'QUOTE_REQUEST',
  carrier: 'maersk',
  timestamp: admin.firestore.FieldValue.serverTimestamp(),
});
```

## Cost Management

### 1. Firebase Functions Costs

Monitor costs based on:
- **Invocations**: $0.40 per million
- **Compute time**: $0.0000025 per GB-second
- **Networking**: $0.12 per GB

### 2. Carrier API Costs

Each carrier has different pricing:
- Most charge per API call
- Some have monthly minimums
- Some offer free tiers for testing

Check with each carrier for current pricing.

## Carrier-Specific Notes

### Maersk
- OAuth tokens expire after 1 hour
- Rate limit: 100 requests per minute
- Sandbox available: https://sandbox.maersk.com

### MSC
- Basic auth credentials don't expire
- Rate limit: 60 requests per minute
- Test environment requires separate credentials

### CMA CGM
- OAuth tokens expire after 30 minutes
- Rate limit: 50 requests per minute
- Requires business verification

### Hapag-Lloyd
- API keys rotated every 6 months
- Rate limit: 120 requests per minute
- Real-time rate quotes available

### OOCL
- API keys don't expire
- Rate limit: 100 requests per minute
- Customer code required for all requests

## Support & Troubleshooting

### Firebase Support
- Documentation: https://firebase.google.com/docs
- Support: https://firebase.google.com/support

### Carrier API Support
- **Maersk**: https://developer.maersk.com/support
- **MSC**: api.support@msc.com
- **CMA CGM**: digital.services@cma-cgm.com
- **Hapag-Lloyd**: https://developer.hapag-lloyd.com/support
- **OOCL**: ecom@oocl.com

## Rollback Procedure

If issues occur after deployment:

```bash
# View deployment history
firebase hosting:versions:list

# Rollback to previous version
firebase hosting:rollback
```

For Functions:
```bash
# Deploy previous version
git checkout PREVIOUS_COMMIT
cd functions
npm run build
firebase deploy --only functions
```

## Next Steps

1. ✅ Deploy to production
2. ✅ Test with real credentials
3. ✅ Monitor for 24 hours
4. ✅ Gather user feedback
5. 🔄 Iterate and improve

## Production Checklist

Before going live:

- [ ] All carrier credentials tested
- [ ] Firestore security rules deployed
- [ ] Firebase Functions deployed
- [ ] Frontend deployed
- [ ] Monitoring configured
- [ ] Alerts set up
- [ ] Documentation shared with team
- [ ] Support contacts saved
- [ ] Backup strategy in place
- [ ] Cost limits configured

---

**Need Help?** Check the logs first, then contact the carrier's API support team if the issue is carrier-specific.
