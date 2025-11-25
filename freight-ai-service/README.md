# 🤖 Freight AI Service

AI-powered freight price prediction and recommendation service for the Freight Matching Platform.

## 📋 What You Have (Steps 1-4 Complete)

✅ All Python ML code files
✅ Dockerfile ready
✅ Firebase Functions integrated
✅ Frontend component ready

## 🚀 Quick Start - Deploy in 3 Steps

### Option 1: Automated Deployment (Recommended)

```bash
cd /Users/caglarbinici/Freight_Matching/freight-ai-service

# 1. Test locally first
./test_local.sh

# 2. Deploy to Google Cloud Run
./deploy.sh

# 3. Configure Firebase Functions
cd ../functions
firebase functions:config:set ai.service_url="<URL_from_deploy_script>"
firebase deploy --only functions
```

### Option 2: Manual Step-by-Step

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for detailed instructions.

## 📁 Project Structure

```
freight-ai-service/
├── main.py                      # Flask API server
├── freight_ml_model.py          # ML prediction models
├── vertex_ai_integration.py     # Vertex AI & LLM integration
├── train_vertex_model.py        # Script to train Vertex AI AutoML
├── Historical_Data.xlsx         # Training data (2.8MB)
├── requirements.txt             # Python dependencies
├── Dockerfile                   # Container configuration
├── models/                      # Trained model files (created during training)
├── deploy.sh                    # Automated deployment script ⭐
├── test_local.sh               # Local testing script ⭐
├── DEPLOYMENT_GUIDE.md         # Complete deployment guide ⭐
└── README.md                    # This file
```

## 🎯 How It Works

```
Frontend Request
      ↓
Firebase Function (getAIRecommendations)
      ↓
Cloud Run Service (this project)
      ↓
┌─────────────────────────────────────┐
│ 1. ML Model Prediction              │
│    - Price estimation                │
│    - Route analysis                  │
│                                      │
│ 2. Historical Data Analysis          │
│    - Past shipment trends            │
│    - Carrier performance             │
│                                      │
│ 3. LLM Insights (Optional)           │
│    - Market analysis                 │
│    - Recommendations                 │
└─────────────────────────────────────┘
      ↓
Combined AI Recommendations
      ↓
Returned to Frontend
```

## 🔑 What You Need

### Required
- Google Cloud Project ID: `freight-matching` ✅ (you have this)
- gcloud CLI installed
- Docker installed (for local testing)
- Firebase project set up ✅ (you have this)

### Optional (for enhanced features)
- OpenAI API key (for GPT-4 insights)
- Vertex AI endpoint (for AutoML predictions)

## 💰 Cost Breakdown

### Minimal Setup (Start Here)
- **Cloud Run**: ~$5-10/month
- **Total**: **$5-10/month**

Uses simple ML models, no LLM, good for testing.

### Full Production Setup
- **Cloud Run**: ~$20-30/month
- **Vertex AI AutoML Training**: ~$30-50 (one-time)
- **Vertex AI Predictions**: ~$10-20/month
- **OpenAI API**: ~$50-100/month (optional)
- **Storage & Functions**: ~$5-10/month
- **Total**: **$70-150/month**

## 🧪 Testing

### Test Locally

```bash
# Install dependencies and test
./test_local.sh

# Run Flask server
source venv/bin/activate
python main.py

# In another terminal, test endpoints
curl http://localhost:8080/health
curl -X POST http://localhost:8080/predict \
  -H "Content-Type: application/json" \
  -d '{"origin":"IZMIT","destination":"JEDDAH","containerType":"40HC"}'
```

### Test Deployed Service

```bash
# After deployment, test Cloud Run
SERVICE_URL="<your-cloud-run-url>"

curl $SERVICE_URL/health
curl -X POST $SERVICE_URL/predict \
  -H "Content-Type: application/json" \
  -d '{"origin":"IZMIT","destination":"JEDDAH","containerType":"40HC"}'
```

## 📊 API Endpoints

### `GET /health`
Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "model_loaded": true
}
```

### `POST /predict`
Get price predictions for a route.

**Request:**
```json
{
  "origin": "IZMIT",
  "destination": "JEDDAH",
  "containerType": "40HC"
}
```

**Response:**
```json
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
    "priceRange": [2500, 3800],
    "dataPoints": 45
  }
}
```

### `POST /generate-insights`
Get comprehensive AI insights (requires LLM setup).

**Request:**
```json
{
  "origin": "IZMIT",
  "destination": "JEDDAH",
  "containerType": "40HC",
  "urgency": "normal",
  "budget": 3500
}
```

**Response:**
```json
{
  "marketAnalysis": "...",
  "recommendations": [...],
  "riskAssessment": {...},
  "actionItems": [...]
}
```

## 🔧 Configuration

### Environment Variables

Set in Cloud Run deployment:

```bash
PORT=8080                          # Server port
GOOGLE_CLOUD_PROJECT=freight-matching
VERTEX_AI_ENDPOINT=projects/.../endpoints/...  # Optional
OPENAI_API_KEY=sk-...              # Optional
```

### Firebase Functions Configuration

```bash
firebase functions:config:set \
  ai.service_url="https://freight-ai-service-xxx.run.app" \
  ai.openai_key="sk-..." \
  ai.vertex_endpoint="projects/.../endpoints/..."
```

## 📚 Training Data

The service uses `Historical_Data.xlsx` which contains:
- **~10,000 historical shipment records**
- Origin/Destination ports
- Carrier information
- Pricing history
- Transit times
- Container types

### Data Format Expected:
```
Origin Port | Destination Port | Container Type | Selling Rate | Carrier | Transit Time
IZMIT      | JEDDAH           | 40HC          | 3200        | MAERSK  | 18 days
...
```

## 🎓 Training Models

### Option 1: Simple ML Model (Fast, Free)

Already included! The `freight_ml_model.py` trains automatically when the service starts.

### Option 2: Vertex AI AutoML (Advanced, Paid)

```bash
# 1. Convert data to CSV
python3 -c "import pandas as pd; pd.read_excel('Historical_Data.xlsx').to_csv('data.csv', index=False)"

# 2. Upload to GCS
gsutil cp data.csv gs://freight-matching-ml-data/training-data/

# 3. Train model
python train_vertex_model.py  # Takes 2-4 hours, costs ~$30-50
```

## 🔄 Continuous Improvement

### Automated Retraining

The system automatically collects feedback and can retrain models:

```bash
# Set up weekly retraining schedule
gcloud scheduler jobs create http retrain-ml-models \
  --location=us-central1 \
  --schedule="0 2 * * 0" \
  --uri="https://us-central1-freight-matching.cloudfunctions.net/retrainMLModels" \
  --http-method=POST
```

### Feedback Loop

Users can provide feedback on recommendations:

```javascript
// Frontend
submitRecommendationFeedback({
  recommendationId: 'rec_123',
  feedback: 'helpful',
  actualPrice: 3150,
  actualCarrier: 'MAERSK'
});
```

## 🐛 Troubleshooting

### Issue: Deploy script fails

**Check:**
```bash
# Verify gcloud is configured
gcloud config list

# Verify project access
gcloud projects describe freight-matching

# Check Docker is running
docker ps
```

### Issue: Service returns errors

**Check logs:**
```bash
# Cloud Run logs
gcloud run services logs freight-ai-service --region=us-central1

# Firebase Functions logs
firebase functions:log
```

### Issue: Low prediction accuracy

**Solutions:**
1. Check if you have enough historical data (>100 records per route)
2. Retrain models with fresh data
3. Consider upgrading to Vertex AI AutoML
4. Review data quality

## 📈 Performance Optimization

### Caching Common Routes

```python
# Add Redis caching for frequently requested routes
# See DEPLOYMENT_GUIDE.md for details
```

### Response Time Targets

- Health check: <100ms
- Simple prediction: <500ms
- With Vertex AI: <2s
- With LLM insights: <5s

## 🔐 Security

- ✅ Service runs with dedicated service account
- ✅ API keys stored in Secret Manager
- ✅ Authentication required for Firebase Functions
- ✅ HTTPS only for all endpoints

## 🆘 Support

1. **Check documentation**: [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
2. **View logs**: `gcloud run services logs freight-ai-service --region=us-central1`
3. **Test locally**: `./test_local.sh`
4. **Check Firebase logs**: `firebase functions:log`

## 📝 License

Proprietary - Freight Matching Platform

---

## 🎉 Quick Commands Reference

```bash
# Deploy everything
./deploy.sh

# Test locally
./test_local.sh

# View Cloud Run logs
gcloud run services logs freight-ai-service --region=us-central1 --limit=50

# Update deployment
gcloud builds submit --tag gcr.io/freight-matching/freight-ai-service:v2
gcloud run deploy freight-ai-service --image gcr.io/freight-matching/freight-ai-service:v2

# Test endpoints
curl https://your-service.run.app/health
curl -X POST https://your-service.run.app/predict -H "Content-Type: application/json" -d '{"origin":"IZMIT","destination":"JEDDAH","containerType":"40HC"}'
```

---

**Ready to deploy? Run `./deploy.sh` to get started! 🚀**
