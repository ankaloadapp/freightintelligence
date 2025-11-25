# 🏗️ AI System Architecture

## Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     FRONTEND (React)                             │
│  src/components/AIRecommendations.jsx                            │
│                                                                   │
│  User enters: IZMIT → JEDDAH, 40HC container                    │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            │ Firebase Functions Call
                            │ functions.httpsCallable('getAIRecommendations')
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              FIREBASE FUNCTIONS (Node.js)                        │
│  functions/src/ai_integration/firebase_ai_integration.ts         │
│                                                                   │
│  1. Authenticate user                                             │
│  2. Extract historical features from Firestore                   │
│  3. Call ML service for predictions                              │
│  4. Generate insights                                             │
│  5. Store recommendation for learning                            │
└───────────────┬───────────────────┬─────────────────────────────┘
                │                   │
        ┌───────┴────────┐     ┌────┴─────────┐
        │                │     │              │
        ▼                ▼     ▼              ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────┐
│  Firestore   │  │  Cloud Run   │  │  Vertex AI   │  │  OpenAI  │
│  Historical  │  │  ML Service  │  │   AutoML     │  │  GPT-4   │
│     Data     │  │              │  │  (Optional)  │  │(Optional)│
└──────────────┘  └──────┬───────┘  └──────────────┘  └──────────┘
                         │
                         ▼
            ┌─────────────────────────┐
            │ freight-ai-service/     │
            │ - main.py (Flask API)   │
            │ - freight_ml_model.py   │
            │ - Models trained on     │
            │   Historical_Data.xlsx  │
            └─────────────────────────┘
                         │
                         ▼
            ┌─────────────────────────┐
            │   ML Predictions        │
            │   - Price range         │
            │   - Confidence score    │
            │   - Route analysis      │
            │   - Carrier insights    │
            └─────────────────────────┘
```

---

## Data Flow Example

### Request Flow
```javascript
// 1. Frontend Request
{
  origin: "IZMIT",
  destination: "JEDDAH",
  containerType: "40HC",
  urgency: "normal",
  budgetConstraint: 3500
}
```

### Historical Analysis (Firestore)
```
Query: quoteHistory
  where originPort == "IZMIT"
  where destinationPort == "JEDDAH"

Results: 45 historical shipments
- Average price: $3,150
- Price range: $2,500 - $3,800
- Primary carrier: MAERSK
- Average transit: 18 days
```

### ML Prediction (Cloud Run)
```json
POST /predict
{
  "origin": "IZMIT",
  "destination": "JEDDAH",
  "containerType": "40HC"
}

Response:
{
  "predictedPrice": {
    "min": 2800,
    "max": 3600,
    "mostLikely": 3200
  },
  "confidence": 0.85,
  "source": "ml_model",
  "historicalData": {
    "avgPrice": 3150,
    "dataPoints": 45
  }
}
```

### Combined Response (Firebase Function)
```json
{
  "success": true,
  "recommendations": {
    "route": {
      "origin": "IZMIT",
      "destination": "JEDDAH",
      "containerType": "40HC"
    },
    "pricing": {
      "predicted": {
        "min": 2800,
        "max": 3600,
        "mostLikely": 3200
      },
      "historical": {
        "average": 3150,
        "min": 2500,
        "max": 3800
      },
      "recommendation": "Within budget - expected price ~$3200"
    },
    "carriers": {
      "recommended": "MAERSK",
      "alternatives": ["MSC", "CMA CGM", "COSCO"]
    },
    "timing": {
      "transitTime": "15-20 days",
      "optimalBookingWindow": "7-14 days in advance"
    },
    "actionItems": [
      "Request quotes from MAERSK - expected ~$3200",
      "Book 7-14 days in advance",
      "Get comparison quotes from MSC and CMA CGM"
    ]
  },
  "metadata": {
    "generatedAt": "2024-01-18T10:30:00Z",
    "dataPoints": 45,
    "confidenceScore": 0.85
  }
}
```

---

## File Structure

```
Freight_Matching/
├── functions/                          # Firebase Functions
│   ├── src/
│   │   ├── index.ts                   # Main exports ✅
│   │   ├── ai_integration/
│   │   │   └── firebase_ai_integration.ts  # AI orchestration ✅
│   │   └── services/
│   │       └── quoteProcessing.ts
│   └── package.json                   # Updated with AI deps ✅
│
├── freight-ai-service/                # Python ML Service ⭐
│   ├── main.py                        # Flask API server
│   ├── freight_ml_model.py            # ML models
│   ├── vertex_ai_integration.py       # Vertex AI integration
│   ├── train_vertex_model.py          # AutoML training
│   ├── Historical_Data.xlsx           # Training data
│   ├── prepare_data.py               # Data preparation ⭐ NEW
│   ├── requirements.txt               # Python dependencies
│   ├── Dockerfile                     # Container config
│   ├── deploy.sh                      # Automated deployment ⭐ NEW
│   ├── test_local.sh                 # Local testing ⭐ NEW
│   ├── DEPLOYMENT_GUIDE.md           # Detailed guide ⭐ NEW
│   └── README.md                      # Service docs ⭐ NEW
│
├── src/                               # React Frontend
│   ├── components/
│   │   └── AIRecommendations.jsx     # AI UI component ✅
│   └── ...
│
├── NEXT_STEPS.md                      # Your action plan ⭐ NEW
├── AI_IMPLEMENTATION_CHECKLIST.md    # Progress tracker ⭐ NEW
└── AI_ARCHITECTURE.md                # This file ⭐ NEW
```

---

## Component Responsibilities

### 1. Frontend (`AIRecommendations.jsx`)
**Role:** User interface for AI recommendations

**Does:**
- Displays loading state while fetching
- Shows pricing predictions
- Displays carrier recommendations
- Shows market insights
- Allows user feedback

**Calls:** `functions.httpsCallable('getAIRecommendations')`

---

### 2. Firebase Functions (`firebase_ai_integration.ts`)
**Role:** Orchestration and business logic

**Does:**
- Authenticates requests
- Queries Firestore for historical data
- Calls Cloud Run ML service
- Combines insights from multiple sources
- Stores recommendations for learning
- Handles errors gracefully

**Exports:**
- `getAIRecommendations` - Main function
- `submitRecommendationFeedback` - Collect user feedback
- `retrainMLModels` - Scheduled retraining

---

### 3. Cloud Run Service (`freight-ai-service/`)
**Role:** Machine learning predictions

**Does:**
- Trains models on startup (or loads pre-trained)
- Provides `/predict` endpoint for price predictions
- Provides `/generate-insights` for LLM insights
- Returns structured predictions with confidence scores

**Tech Stack:**
- Flask (Python web framework)
- Scikit-learn (ML models)
- TensorFlow (deep learning - optional)
- Vertex AI client (AutoML - optional)

---

### 4. Firestore Database
**Role:** Data storage and retrieval

**Collections:**
- `quoteHistory` - Historical shipment data
- `aiRecommendations` - AI outputs for learning
- `mlLearningData` - Feedback for model improvement
- `users` - User preferences and API keys

---

### 5. Vertex AI (Optional)
**Role:** Advanced ML predictions

**Does:**
- AutoML model training
- Scalable predictions
- Feature importance analysis
- Model versioning

**Cost:** ~$30-50 training + $10-20/month

---

### 6. OpenAI/LLM (Optional)
**Role:** Natural language insights

**Does:**
- Market analysis in plain English
- Risk assessments
- Strategic recommendations
- Alternative routing suggestions

**Cost:** ~$50-100/month

---

## Deployment Targets

| Component | Hosted On | URL Pattern |
|-----------|-----------|-------------|
| Frontend | Firebase Hosting | `freight-matching.web.app` |
| Functions | Firebase Functions | `us-central1-freight-matching.cloudfunctions.net` |
| ML Service | Google Cloud Run | `freight-ai-service-xxx.run.app` |
| Database | Firestore | Managed service |
| ML Models | Cloud Run + Vertex AI | Serverless |

---

## API Endpoints

### Firebase Functions

```
POST https://us-central1-freight-matching.cloudfunctions.net/getAIRecommendations
  - Requires authentication
  - Returns comprehensive recommendations

POST https://us-central1-freight-matching.cloudfunctions.net/submitRecommendationFeedback
  - Requires authentication
  - Collects user feedback

POST https://us-central1-freight-matching.cloudfunctions.net/retrainMLModels
  - Internal only (scheduled)
  - Triggers model retraining
```

### Cloud Run Service

```
GET https://freight-ai-service-xxx.run.app/health
  - Public
  - Health check

POST https://freight-ai-service-xxx.run.app/predict
  - Public
  - ML price predictions

POST https://freight-ai-service-xxx.run.app/generate-insights
  - Public
  - LLM-powered insights
```

---

## Security Model

```
User → Frontend (Firebase Auth)
  ↓
Firebase Functions (Checks auth.uid)
  ↓
Cloud Run (Service account auth)
  ↓
Firestore (Security rules)
  ↓
Vertex AI (IAM permissions)
```

**Security Layers:**
1. Firebase Authentication (user identity)
2. Cloud Functions authentication check
3. Service account permissions (Cloud Run → GCP services)
4. Firestore security rules (data access)
5. API rate limiting (prevent abuse)

---

## Monitoring & Logging

### What to Monitor

1. **Cloud Run Service**
   - Request count
   - Error rate
   - Response time
   - Memory usage
   - Cold starts

2. **Firebase Functions**
   - Invocations
   - Execution time
   - Errors
   - Timeout rate

3. **ML Model Performance**
   - Prediction accuracy
   - Confidence scores
   - Data freshness
   - Model version

### Where to Check

```bash
# Cloud Run logs
gcloud run services logs freight-ai-service --region=us-central1

# Firebase Functions logs
firebase functions:log

# Firestore usage
# → Firebase Console → Firestore → Usage tab

# Costs
# → Google Cloud Console → Billing
```

---

## Scaling Strategy

### Current (Minimal Setup)
- Cloud Run: 0-1 instances (auto-scales)
- Functions: Serverless (auto-scales)
- Cost: ~$5-15/month

### Medium Traffic (100-500 requests/day)
- Cloud Run: 1-3 instances
- Add Redis caching
- Cost: ~$30-50/month

### High Traffic (1000+ requests/day)
- Cloud Run: Min 1, Max 10 instances
- Redis caching (Memorystore)
- CDN for static predictions
- Load balancing
- Cost: ~$200-500/month

---

## Future Enhancements

### Phase 1 (Current) ✅
- Basic ML predictions
- Historical data analysis
- Simple recommendations

### Phase 2 (Next)
- Vertex AI AutoML integration
- LLM-powered insights
- Automated retraining

### Phase 3 (Future)
- Real-time market data
- Multi-modal shipping (air, ocean, rail)
- Dynamic pricing optimization
- Demand forecasting

---

**Ready to implement?** Start with `NEXT_STEPS.md`! 🚀
