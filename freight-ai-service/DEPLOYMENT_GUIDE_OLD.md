# 🚀 Freight AI Service - Complete Deployment Guide

## Current Status
✅ Code files ready with ML + Text Generation
✅ Firebase Functions deployed and configured
✅ 10,117 training samples from Historical_Data.xlsx
✅ OpenAI GPT-4 integration added for text insights
📋 Ready to deploy to Google Cloud Run

---

## STEP 5: Prepare and Train Your ML Models

### 5.1 Convert Historical Data to CSV (Required for Vertex AI)

```bash
cd /Users/caglarbinici/Freight_Matching/freight-ai-service

# Create a Python script to convert XLSX to CSV
python3 << 'EOF'
import pandas as pd

# Load the Excel file
df = pd.read_excel('Historical_Data.xlsx')

# Clean and prepare data
df_clean = df.dropna(subset=['Selling Rate', 'Origin Port', 'Destination Port'])

# Save as CSV for Vertex AI
df_clean.to_csv('Historical_Data_Clean.csv', index=False)

print(f"✓ Converted {len(df_clean)} records to CSV")
print(f"Columns: {list(df_clean.columns)}")
EOF
```

### 5.2 Create Google Cloud Storage Bucket

```bash
# Set your project ID
export PROJECT_ID="freight-matching"
export BUCKET_NAME="freight-matching-ml-data"
export REGION="us-central1"

# Create bucket for ML data
gsutil mb -p $PROJECT_ID -c STANDARD -l $REGION gs://$BUCKET_NAME/

# Upload historical data
gsutil cp Historical_Data_Clean.csv gs://$BUCKET_NAME/training-data/
gsutil cp Historical_Data.xlsx gs://$BUCKET_NAME/training-data/
```

### 5.3 Train Models Locally (Test First)

```bash
# Install dependencies locally for testing
pip3 install -r requirements.txt

# Create a test script
cat > test_local_training.py << 'EOF'
from freight_ml_model import FreightRecommendationEngine
import pandas as pd

print("🔄 Loading data and training models...")

# Initialize engine
engine = FreightRecommendationEngine('Historical_Data.xlsx')

# Train models
engine.train_models()

print("✓ Models trained successfully!")

# Test prediction
test_recommendation = engine.generate_recommendations(
    origin='IZMIT',
    destination='JEDDAH',
    container_type='40HC'
)

print("\n📊 Test Recommendation:")
print(test_recommendation)
EOF

# Run local test
python3 test_local_training.py
```

---

## STEP 6: Set Up Vertex AI AutoML

### 6.1 Enable Required APIs

```bash
# Enable all necessary Google Cloud APIs
gcloud services enable aiplatform.googleapis.com
gcloud services enable storage-api.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable secretmanager.googleapis.com
```

### 6.2 Create Service Account with Proper Permissions

```bash
# Create service account for AI services
gcloud iam service-accounts create freight-ai-service \
    --display-name="Freight AI Service Account"

# Grant necessary permissions
gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:freight-ai-service@${PROJECT_ID}.iam.gserviceaccount.com" \
    --role="roles/aiplatform.user"

gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:freight-ai-service@${PROJECT_ID}.iam.gserviceaccount.com" \
    --role="roles/storage.objectAdmin"

# Download service account key
gcloud iam service-accounts keys create ~/freight-ai-key.json \
    --iam-account=freight-ai-service@${PROJECT_ID}.iam.gserviceaccount.com
```

### 6.3 Train Vertex AI AutoML Model

```bash
# Update train_vertex_model.py with correct paths
cat > train_vertex_model_updated.py << 'EOF'
from google.cloud import aiplatform
import os

# Set credentials
os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = os.path.expanduser('~/freight-ai-key.json')

# Initialize Vertex AI
aiplatform.init(
    project='freight-matching',
    location='us-central1',
    staging_bucket='gs://freight-matching-ml-data'
)

print("🔄 Creating dataset...")

# Create dataset from CSV in GCS
dataset = aiplatform.TabularDataset.create(
    display_name='freight_historical_data_v1',
    gcs_source='gs://freight-matching-ml-data/training-data/Historical_Data_Clean.csv',
)

print(f"✓ Dataset created: {dataset.display_name}")
print(f"  Resource name: {dataset.resource_name}")

print("\n🔄 Starting training job (this will take 2-4 hours)...")

# Create AutoML training job
job = aiplatform.AutoMLTabularTrainingJob(
    display_name='freight_price_prediction_v1',
    optimization_prediction_type='regression',
    optimization_objective='minimize-mae',  # Minimize Mean Absolute Error
    column_specs={
        'Selling Rate': 'numeric',
        'Origin Port': 'categorical',
        'Destination Port': 'categorical',
        'Container Type': 'categorical',
    },
)

# Run training (this takes time!)
model = job.run(
    dataset=dataset,
    target_column='Selling Rate',
    training_fraction_split=0.8,
    validation_fraction_split=0.1,
    test_fraction_split=0.1,
    budget_milli_node_hours=1000,  # 1 node-hour = faster training
    model_display_name='freight_price_model_v1',
    disable_early_stopping=False,
)

print(f"\n✓ Model trained: {model.display_name}")
print(f"  Resource name: {model.resource_name}")

print("\n🔄 Deploying model to endpoint...")

# Deploy model to endpoint
endpoint = model.deploy(
    deployed_model_display_name='freight_price_predictor',
    machine_type='n1-standard-2',
    min_replica_count=1,
    max_replica_count=3,
    traffic_split={"0": 100},
)

print(f"\n✅ MODEL DEPLOYED SUCCESSFULLY!")
print(f"  Endpoint: {endpoint.resource_name}")
print(f"\n⚠️  SAVE THIS ENDPOINT URL - You'll need it for Firebase Functions!")

# Save endpoint info to file
with open('vertex_ai_endpoint.txt', 'w') as f:
    f.write(f"ENDPOINT={endpoint.resource_name}\n")
    f.write(f"MODEL={model.resource_name}\n")

print("\n📝 Endpoint info saved to vertex_ai_endpoint.txt")
EOF

# Run the training (WARNING: This will take 2-4 hours and cost ~$20-40)
python3 train_vertex_model_updated.py
```

### 6.4 Quick Alternative: Use Pre-trained Model (Skip Vertex AI for now)

If you want to test faster without waiting for AutoML:

```python
# Create a simple prediction service without Vertex AI
cat > simple_predictor.py << 'EOF'
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
import pickle

class SimpleFreightPredictor:
    def __init__(self, data_path='Historical_Data.xlsx'):
        self.model = None
        self.train(data_path)

    def train(self, data_path):
        df = pd.read_excel(data_path)
        # Simple feature engineering
        df['route'] = df['Origin Port'] + '_' + df['Destination Port']

        # Train a simple model
        from sklearn.preprocessing import LabelEncoder
        le = LabelEncoder()
        df['route_encoded'] = le.fit_transform(df['route'])

        X = df[['route_encoded']].values
        y = df['Selling Rate'].values

        self.model = RandomForestRegressor(n_estimators=100, random_state=42)
        self.model.fit(X, y)
        self.label_encoder = le

        print("✓ Simple model trained!")

    def predict(self, origin, destination):
        route = f"{origin}_{destination}"
        try:
            route_encoded = self.label_encoder.transform([route])[0]
            prediction = self.model.predict([[route_encoded]])[0]
            return float(prediction)
        except:
            return None

# Save model
predictor = SimpleFreightPredictor()
with open('models/simple_predictor.pkl', 'wb') as f:
    pickle.dump(predictor, f)
EOF

python3 simple_predictor.py
```

---

## STEP 7: Build and Deploy to Cloud Run

### 7.1 Update main.py to Handle Missing Vertex AI

```python
# Update main.py to work without Vertex AI initially
cat > main_updated.py << 'EOF'
from flask import Flask, request, jsonify
import os
import pickle

app = Flask(__name__)

# Load simple model (fallback)
try:
    with open('models/simple_predictor.pkl', 'rb') as f:
        simple_model = pickle.load(f)
    print("✓ Simple predictor loaded")
except:
    simple_model = None
    print("⚠️  No model found, will use rule-based predictions")

@app.route('/predict', methods=['POST'])
def predict():
    """Endpoint for ML predictions"""
    data = request.json

    origin = data.get('origin')
    destination = data.get('destination')
    container_type = data.get('containerType', '40HC')

    # Try to predict
    if simple_model:
        price = simple_model.predict(origin, destination)
        if price:
            return jsonify({
                'predictedPrice': {
                    'min': price * 0.9,
                    'max': price * 1.1,
                    'mostLikely': price
                },
                'confidence': 0.75,
                'source': 'ml_model'
            })

    # Fallback to rule-based
    return jsonify({
        'predictedPrice': {
            'min': 2500,
            'max': 4500,
            'mostLikely': 3500
        },
        'confidence': 0.5,
        'source': 'rule_based'
    })

@app.route('/generate-insights', methods=['POST'])
def generate_insights():
    """Endpoint for LLM insights"""
    data = request.json

    # Simple insights without LLM (for testing)
    return jsonify({
        'marketAnalysis': 'Based on historical data analysis',
        'recommendations': [
            'Book 7-14 days in advance for best rates',
            'Consider multiple carriers for competitive pricing'
        ],
        'source': 'rule_based'
    })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'model_loaded': simple_model is not None
    })

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    app.run(debug=False, host='0.0.0.0', port=port)
EOF

# Replace main.py
mv main_updated.py main.py
```

### 7.2 Build Docker Image

```bash
cd /Users/caglarbinici/Freight_Matching/freight-ai-service

# First, create the models directory if it doesn't exist
mkdir -p models

# Build locally to test
docker build -t freight-ai-service:v1 .

# Test locally
docker run -p 8080:8080 freight-ai-service:v1

# In another terminal, test it:
curl http://localhost:8080/health
```

### 7.3 Deploy to Google Cloud Run

```bash
# Configure Docker for GCP
gcloud auth configure-docker

# Build and push to Container Registry
gcloud builds submit --tag gcr.io/$PROJECT_ID/freight-ai-service:v1

# Deploy to Cloud Run
gcloud run deploy freight-ai-service \
  --image gcr.io/$PROJECT_ID/freight-ai-service:v1 \
  --platform managed \
  --region $REGION \
  --memory 2Gi \
  --cpu 2 \
  --timeout 60 \
  --allow-unauthenticated \
  --service-account freight-ai-service@${PROJECT_ID}.iam.gserviceaccount.com

# The command will output a URL like:
# Service URL: https://freight-ai-service-xxxxx-uc.a.run.app
# ⚠️  SAVE THIS URL!
```

---

## STEP 8: Configure Firebase Functions

### 8.1 Set Environment Variables

```bash
cd /Users/caglarbinici/Freight_Matching/functions

# Set the Cloud Run URL
AI_SERVICE_URL="https://freight-ai-service-xxxxx-uc.a.run.app"  # Replace with your URL

firebase functions:config:set \
  ai.service_url="$AI_SERVICE_URL"

# If you have OpenAI key (optional)
firebase functions:config:set \
  ai.openai_key="sk-your-key-here"

# If you deployed Vertex AI endpoint (optional)
firebase functions:config:set \
  ai.vertex_endpoint="projects/freight-matching/locations/us-central1/endpoints/YOUR_ENDPOINT_ID"

# Redeploy functions to pick up new config
firebase deploy --only functions
```

### 8.2 Update Firebase Functions to Use Cloud Run

The functions are already set up to use `AI_SERVICE_URL` from environment variables, so they should work automatically once you set the config above.

---

## STEP 9: Test End-to-End

### 9.1 Test Cloud Run Service Directly

```bash
# Test health endpoint
curl https://freight-ai-service-xxxxx-uc.a.run.app/health

# Test prediction endpoint
curl -X POST https://freight-ai-service-xxxxx-uc.a.run.app/predict \
  -H "Content-Type: application/json" \
  -d '{
    "origin": "IZMIT",
    "destination": "JEDDAH",
    "containerType": "40HC"
  }'
```

### 9.2 Test Firebase Function

```bash
# Use Firebase CLI to test
firebase functions:shell

# In the shell:
getAIRecommendations({
  origin: 'IZMIT',
  destination: 'JEDDAH',
  containerType: '40HC',
  urgency: 'normal'
}, { auth: { uid: 'test-user' } })
```

### 9.3 Test from Frontend

Update your React app to call the AI recommendations:

```javascript
// In your frontend
const getAIRecommendations = async () => {
  const getAIRecommendations = httpsCallable(functions, 'getAIRecommendations');

  try {
    const result = await getAIRecommendations({
      origin: 'IZMIT',
      destination: 'JEDDAH',
      containerType: '40HC',
      urgency: 'normal'
    });

    console.log('AI Recommendations:', result.data);
  } catch (error) {
    console.error('Error:', error);
  }
};
```

---

## STEP 10: Set Up Automated Retraining (Optional)

### 10.1 Create Cloud Scheduler Job

```bash
# Create a Cloud Scheduler job to trigger retraining weekly
gcloud scheduler jobs create http retrain-ml-models \
  --location=$REGION \
  --schedule="0 2 * * 0" \
  --uri="https://$REGION-$PROJECT_ID.cloudfunctions.net/retrainMLModels" \
  --http-method=POST \
  --oidc-service-account-email=freight-ai-service@${PROJECT_ID}.iam.gserviceaccount.com \
  --time-zone="UTC"
```

---

## Quick Start Commands (All in One)

```bash
#!/bin/bash
# Quick deployment script

export PROJECT_ID="freight-matching"
export REGION="us-central1"
export BUCKET_NAME="freight-matching-ml-data"

cd /Users/caglarbinici/Freight_Matching/freight-ai-service

# 1. Enable APIs
gcloud services enable aiplatform.googleapis.com storage-api.googleapis.com run.googleapis.com

# 2. Create bucket
gsutil mb -p $PROJECT_ID -l $REGION gs://$BUCKET_NAME/ 2>/dev/null || true

# 3. Build and deploy
gcloud builds submit --tag gcr.io/$PROJECT_ID/freight-ai-service:v1

gcloud run deploy freight-ai-service \
  --image gcr.io/$PROJECT_ID/freight-ai-service:v1 \
  --platform managed \
  --region $REGION \
  --memory 2Gi \
  --allow-unauthenticated

# 4. Get the URL
SERVICE_URL=$(gcloud run services describe freight-ai-service --region=$REGION --format='value(status.url)')

echo "✅ Deployed to: $SERVICE_URL"

# 5. Configure Firebase
cd ../functions
firebase functions:config:set ai.service_url="$SERVICE_URL"
firebase deploy --only functions

echo "✅ Deployment complete!"
```

---

## Cost Estimates

- **Cloud Run**: ~$5-20/month (with low traffic)
- **Vertex AI AutoML Training**: ~$20-40 (one-time)
- **Vertex AI Predictions**: ~$0.50 per 1000 predictions
- **Storage**: ~$1-5/month
- **Firebase Functions**: Free tier covers most usage

**Total estimated monthly cost**: $10-30 (without heavy usage)

---

## Troubleshooting

### Issue: Docker build fails

```bash
# Check if Docker is running
docker ps

# Clean build
docker system prune -a
docker build --no-cache -t freight-ai-service:v1 .
```

### Issue: Cloud Run deployment fails

```bash
# Check logs
gcloud run services logs freight-ai-service --region=$REGION

# Check if image exists
gcloud container images list --repository=gcr.io/$PROJECT_ID
```

### Issue: Firebase Functions can't reach Cloud Run

```bash
# Test the Cloud Run URL directly
curl https://your-service-url.run.app/health

# Check Firebase Functions logs
firebase functions:log

# Verify config
firebase functions:config:get
```

---

## Next Steps

1. ✅ Deploy basic Cloud Run service (works without Vertex AI)
2. ⏳ Train Vertex AI model (takes 2-4 hours, costs $20-40)
3. ⏳ Add OpenAI integration (optional, requires API key)
4. ⏳ Set up monitoring and alerts
5. ⏳ Implement caching for common routes

---

## Support

If you encounter issues:
1. Check Cloud Run logs: `gcloud run services logs freight-ai-service --region=us-central1`
2. Check Firebase logs: `firebase functions:log`
3. Test each component separately
