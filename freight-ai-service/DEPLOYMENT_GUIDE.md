# 🚀 Freight AI Service - Deployment Guide

Complete guide to deploy AI service with ML predictions + GPT-4 text generation.

---

## ✅ What's Ready

- ✅ ML models (PyTorch + TensorFlow) for price prediction
- ✅ 10,117 training samples from Historical_Data.xlsx  
- ✅ OpenAI GPT-4 integration for natural language insights
- ✅ Flask API with `/predict` and `/generate-insights` endpoints
- ✅ Docker container configuration
- ✅ Deployment script with environment variable handling

---

## 🔑 Step 1: Get OpenAI API Key

### Sign Up & Get Key

1. Go to https://platform.openai.com/signup
2. Add payment method (required for GPT-4 access)
3. Go to https://platform.openai.com/api-keys
4. Click "Create new secret key"
5. Copy the key (starts with `sk-`)

### Set Environment Variable

**macOS/Linux:**
```bash
export OPENAI_API_KEY='sk-your-actual-api-key-here'

# Verify it's set
echo $OPENAI_API_KEY
```

**Windows PowerShell:**
```powershell
$env:OPENAI_API_KEY='sk-your-actual-api-key-here'

# Verify it's set
echo $env:OPENAI_API_KEY
```

⚠️ **Important:** Keep this key secret! Never commit to Git.

---

## 🧪 Step 2: Test Locally (Recommended)

```bash
cd /Users/caglarbinici/Freight_Matching/freight-ai-service

# Run the test script (already exists)
./test_local.sh
```

**Expected output:**
```
✓ Historical data loaded: 10268 records from 'Ocean Inquiries' sheet
✓ Model initialized
✓ Training with 10117 samples
✓ Models trained successfully

📊 Test Prediction Results:
  Route: IZMIT → JEDDAH
  Predicted price: $2100.00
  Confidence score: 90.0%
  
✅ All tests passed!
```

---

## 🐳 Step 3: Test Docker Build

```bash
# Build the Docker image
docker build -t freight-ai-service:test .

# Expected output:
# Successfully built [image-id]
# Successfully tagged freight-ai-service:test
```

**Test the container locally (optional):**
```bash
# Run with OpenAI key
docker run -p 8080:8080 \
  -e OPENAI_API_KEY=$OPENAI_API_KEY \
  freight-ai-service:test

# In another terminal, test
curl http://localhost:8080/health
# Expected: {"status":"healthy"}
```

---

## ☁️ Step 4: Deploy to Google Cloud Run

### Prerequisites

- Google Cloud account with billing enabled
- Project ID: `freight-matching`
- `gcloud` CLI installed and authenticated:
  ```bash
  gcloud auth login
  gcloud config set project freight-matching
  ```

### Deploy

```bash
# Make sure OPENAI_API_KEY is still set!
echo $OPENAI_API_KEY

# If not set, set it again:
export OPENAI_API_KEY='sk-your-key'

# Run deployment script
chmod +x deploy.sh
./deploy.sh
```

### What Happens During Deployment

1. ✅ Checks for OpenAI API key (prompts if missing)
2. 🔧 Enables required Google Cloud APIs  
3. 👤 Creates service account with permissions
4. 🗄️ Creates storage bucket
5. 🏗️ Builds Docker container (~5-10 minutes)
6. 🚀 Deploys to Cloud Run with API key as env var
7. 🧪 Tests the deployed service

### Expected Output

```
🚀 Freight AI Service Deployment Script

✅ Adding OpenAI API key to deployment
🏗️ Building Docker container (this may take 5-10 minutes)...
Creating Cloud Build...
Step 1/12 : FROM python:3.9-slim
...
✅ Deployment successful!

Service URL: https://freight-ai-service-xxxxx-uc.a.run.app

📝 Service URL saved to .env.production
```

**⚠️ SAVE THAT URL!** You'll need it for Firebase Functions.

---

## 🔗 Step 5: Configure Firebase Functions

```bash
# Use the service URL from deployment output
cd ../functions

SERVICE_URL="https://freight-ai-service-xxxxx-uc.a.run.app"

# Set Firebase config
firebase functions:config:set ai.service_url="$SERVICE_URL"

# Redeploy functions to pick up new config
firebase deploy --only functions
```

**Expected output:**
```
✔  functions: Finished running predeploy script.
✔  Deploy complete!

Functions:
 - getAIRecommendations
 - submitRecommendationFeedback  
 - retrainMLModels
 - processQuote
 - getQuotes
```

---

## 🧪 Step 6: Test Everything

### Test Cloud Run Service

```bash
SERVICE_URL="<your-service-url>"

# Health check
curl $SERVICE_URL/health
# Expected: {"status":"healthy"}

# ML prediction only
curl -X POST $SERVICE_URL/predict \
  -H "Content-Type: application/json" \
  -d '{"origin":"IZMIT","destination":"JEDDAH","containerType":"40HC"}'

# Full insights with GPT-4 text generation
curl -X POST $SERVICE_URL/generate-insights \
  -H "Content-Type: application/json" \
  -d '{"origin":"IZMIT","destination":"JEDDAH","containerType":"40HC"}'
```

**The `/generate-insights` response should include:**
```json
{
  "route_analysis": {...},
  "price_insights": {...},
  "carrier_recommendations": {...},
  "llm_insights": {
    "detailed_analysis": "Based on the historical data for the IZMIT to JEDDAH route...\n\n1. Market Trends:\n- Strong demand with 80 historical shipments...\n\n2. Risk Factors:...\n\n3. Cost Optimization:...",
    "generated_at": "using GPT-4",
    "confidence": "high"
  }
}
```

### Test Firebase Function

```bash
cd ../functions
firebase functions:shell

# In the shell:
getAIRecommendations({origin:'IZMIT',destination:'JEDDAH',containerType:'40HC'},{auth:{uid:'test'}})
```

### Test Frontend

1. Open your React app
2. Fill out quote request: IZMIT → JEDDAH, 40HC
3. Click "Get AI Recommendations"
4. Verify you see:
   - ✅ Predicted price range
   - ✅ Primary carrier recommendation
   - ✅ **Detailed text insights from GPT-4**
   - ✅ Market analysis paragraph
   - ✅ Risk factors list
   - ✅ Action items

---

## 📊 What Each Endpoint Returns

### `/predict` - ML Only (No OpenAI cost)

```json
{
  "route_analysis": {
    "origin": "IZMIT",
    "destination": "JEDDAH",
    "historical_shipments": 80,
    "reliability_score": 70
  },
  "price_insights": {
    "predicted_range": {
      "min": 1850.00,
      "max": 2350.00,
      "most_likely": 2100.00
    }
  },
  "carrier_recommendations": {
    "primary_carrier": "CSTARLINE"
  },
  "confidence_score": 90.0
}
```

### `/generate-insights` - ML + GPT-4 (Uses OpenAI)

Same as `/predict` PLUS:
```json
{
  "llm_insights": {
    "detailed_analysis": "Natural language analysis from GPT-4:\n\n1. Market Trends:\n- This route demonstrates strong demand...\n\n2. Risk Factors:\n- Seasonal fluctuations in Q4...\n\n3. Cost Optimization Strategies:\n- Book 2-3 weeks in advance...\n\n4. Alternative Routing:\n- Direct route is optimal...\n\n5. Action Items:\n- Request quotes from CSTARLINE\n- Compare with MAERSK and MSC\n- Consider advance booking",
    "generated_at": "using GPT-4",
    "confidence": "high"
  }
}
```

---

## 💰 Cost Estimates

### Google Cloud Run

- **Free tier:** 2M requests/month
- **After free tier:** $0.40/million requests
- **Memory (2GB):** $0.0000025/second  
- **CPU (2 vCPU):** $0.00001/second
- **Avg request time:** 3-5 seconds

**Monthly estimate (10,000 requests):** ~$5-10

### OpenAI GPT-4

- **GPT-4:** $0.03 per 1K input tokens, $0.06 per 1K output tokens
- **Avg request:** ~500 input tokens, ~800 output tokens
- **Cost per insight:** ~$0.06

**Monthly estimate (10,000 insights):** ~$600

**💡 To reduce costs:**
- Use `/predict` for quick quotes (free, ML only)
- Use `/generate-insights` sparingly (GPT-4, detailed analysis)
- Consider GPT-4-turbo (~50% cheaper) - change model in main.py:82

---

## 🔐 Security & Best Practices

### Protect Your OpenAI API Key

**✅ DO:**
- Set as environment variable only
- Rotate keys regularly (every 3-6 months)
- Monitor usage on https://platform.openai.com/usage
- Set spending limits on OpenAI account

**❌ DON'T:**
- Commit to Git
- Share in messages/email
- Store in plaintext files
- Use same key for dev and prod

### Update API Key in Production

```bash
# Update environment variable in Cloud Run
gcloud run services update freight-ai-service \
  --region=us-central1 \
  --set-env-vars OPENAI_API_KEY='sk-new-key-here'
```

---

## 🐛 Troubleshooting

### Issue: "OpenAI API key not configured"

**Symptom:** `/generate-insights` returns warning instead of text

**Solution:**
```bash
# Check if key is set in Cloud Run
gcloud run services describe freight-ai-service \
  --region=us-central1 \
  --format='value(spec.template.spec.containers[0].env)'

# If missing, redeploy with key
export OPENAI_API_KEY='sk-your-key'
./deploy.sh
```

### Issue: "Rate limit exceeded" from OpenAI

**Symptom:** 429 error in Cloud Run logs

**Solution:**
- Check usage: https://platform.openai.com/usage
- Wait a few minutes and retry
- Upgrade to higher tier OpenAI account
- Implement caching for popular routes

### Issue: Predicted prices seem wrong

**Symptom:** Prices too high or too low

**Explanation:** Model is trained on `Selling_Rate` column which includes all container types. Confidence score indicates reliability.

**Action:** This is expected for routes with <10 historical shipments (low confidence). GPT-4 insights will still be valuable.

### Issue: Docker build fails

**Symptom:** Error during `docker build`

**Solution:**
```bash
# Check Docker is running
docker ps

# Clean and rebuild
docker system prune -a
docker build --no-cache -t freight-ai-service:test .
```

---

## 📈 Monitoring

### View Cloud Run Logs

```bash
# Last 50 entries
gcloud run services logs freight-ai-service --region=us-central1 --limit=50

# Follow live logs
gcloud run services logs freight-ai-service --region=us-central1 --tail
```

### Monitor OpenAI Usage

1. Go to https://platform.openai.com/usage
2. Check daily usage and costs
3. Set up billing alerts

### View Metrics

Google Cloud Console → Cloud Run → freight-ai-service → Metrics

Watch for:
- Request count
- Response time
- Error rate
- Memory usage

---

## 🔄 Updating the Service

### Update Code

```bash
cd /Users/caglarbinici/Freight_Matching/freight-ai-service

# Make changes to main.py or freight_ml_model.py

# Test locally
./test_local.sh

# Redeploy
./deploy.sh
```

### Update Training Data

```bash
# Replace Historical_Data.xlsx with new data

# Redeploy (models retrain on startup)
./deploy.sh
```

### Switch to GPT-4-turbo (Cheaper)

Edit `main.py` line 82:
```python
# Change from:
model="gpt-4",

# To:
model="gpt-4-turbo-preview",
```

Then redeploy:
```bash
./deploy.sh
```

---

## ✅ Deployment Checklist

Before going live, verify:

- [ ] OpenAI API key obtained
- [ ] API key set as environment variable
- [ ] Local tests pass (`./test_local.sh`)
- [ ] Docker builds successfully
- [ ] Deployed to Cloud Run
- [ ] Service URL saved
- [ ] Firebase Functions configured
- [ ] `/health` returns `{"status":"healthy"}`
- [ ] `/predict` returns ML predictions
- [ ] `/generate-insights` returns text insights with `llm_insights` field
- [ ] OpenAI spending alerts set up
- [ ] Frontend tested end-to-end

---

## 📞 Quick Reference

### Important URLs

- **OpenAI Dashboard:** https://platform.openai.com/
- **OpenAI Usage:** https://platform.openai.com/usage  
- **Google Cloud Console:** https://console.cloud.google.com/
- **Cloud Run Services:** https://console.cloud.google.com/run

### Key Commands

```bash
# View service URL
gcloud run services describe freight-ai-service --region=us-central1 --format='value(status.url)'

# View logs
gcloud run services logs freight-ai-service --region=us-central1 --tail

# Update API key
gcloud run services update freight-ai-service --region=us-central1 --set-env-vars OPENAI_API_KEY='sk-new-key'

# Redeploy
./deploy.sh
```

---

**Last Updated:** Ready for production with ML + GPT-4
**Estimated Deployment Time:** 15-20 minutes  
**Monthly Cost:** $600-650 (primarily OpenAI)
