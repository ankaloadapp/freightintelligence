#!/bin/bash
# Quick deployment script for Freight AI Service
# Run this script to deploy your AI service to Google Cloud Run

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Freight AI Service Deployment Script${NC}\n"

# Configuration
PROJECT_ID="freight-matching"
REGION="us-central1"
SERVICE_NAME="freight-ai-service"
BUCKET_NAME="freight-matching-ml-data"

# Check if gcloud is installed
if ! command -v gcloud &> /dev/null; then
    echo -e "${RED}❌ gcloud CLI not found. Please install it first.${NC}"
    exit 1
fi

# Check if in correct directory
if [ ! -f "Dockerfile" ]; then
    echo -e "${RED}❌ Dockerfile not found. Please run this script from the freight-ai-service directory.${NC}"
    exit 1
fi

# Set the project
echo -e "${YELLOW}📋 Setting project to $PROJECT_ID...${NC}"
gcloud config set project $PROJECT_ID

# Enable required APIs
echo -e "${YELLOW}🔧 Enabling required Google Cloud APIs...${NC}"
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable storage-api.googleapis.com
gcloud services enable aiplatform.googleapis.com

# Create storage bucket for ML data
echo -e "${YELLOW}🗄️  Creating storage bucket...${NC}"
gsutil mb -p $PROJECT_ID -l $REGION gs://$BUCKET_NAME/ 2>/dev/null || echo "Bucket already exists"

# Create service account if it doesn't exist
echo -e "${YELLOW}👤 Creating service account...${NC}"
gcloud iam service-accounts create freight-ai-service \
    --display-name="Freight AI Service Account" 2>/dev/null || echo "Service account already exists"

# Grant permissions
gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:freight-ai-service@${PROJECT_ID}.iam.gserviceaccount.com" \
    --role="roles/aiplatform.user" 2>/dev/null || true

gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:freight-ai-service@${PROJECT_ID}.iam.gserviceaccount.com" \
    --role="roles/storage.objectAdmin" 2>/dev/null || true

# Create models directory if it doesn't exist
echo -e "${YELLOW}📁 Preparing directories...${NC}"
mkdir -p models

# Check for OpenAI API key
if [ -z "$OPENAI_API_KEY" ]; then
    echo -e "${YELLOW}⚠️  Warning: OPENAI_API_KEY not set${NC}"
    echo -e "${YELLOW}   Text generation features will be disabled${NC}"
    echo -e "${YELLOW}   To enable: export OPENAI_API_KEY='your-key-here'${NC}\n"
    read -p "Continue deployment without text generation? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${RED}Deployment cancelled${NC}"
        exit 1
    fi
fi

# Build and submit to Cloud Build
echo -e "${YELLOW}🏗️  Building Docker container (this may take 5-10 minutes)...${NC}"
gcloud builds submit --tag gcr.io/$PROJECT_ID/$SERVICE_NAME:v1

# Deploy to Cloud Run
echo -e "${YELLOW}🚀 Deploying to Cloud Run...${NC}"

# Build deploy command
DEPLOY_CMD="gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME:v1 \
  --platform managed \
  --region $REGION \
  --memory 2Gi \
  --cpu 2 \
  --timeout 120 \
  --allow-unauthenticated \
  --service-account freight-ai-service@${PROJECT_ID}.iam.gserviceaccount.com"

# Add OpenAI API key if set
if [ ! -z "$OPENAI_API_KEY" ]; then
    echo -e "${GREEN}✅ Adding OpenAI API key to deployment${NC}"
    DEPLOY_CMD="$DEPLOY_CMD --set-env-vars OPENAI_API_KEY=$OPENAI_API_KEY"
fi

# Execute deployment
eval $DEPLOY_CMD

# Get the service URL
SERVICE_URL=$(gcloud run services describe $SERVICE_NAME --region=$REGION --format='value(status.url)')

echo -e "\n${GREEN}✅ Deployment successful!${NC}\n"
echo -e "${GREEN}Service URL: $SERVICE_URL${NC}\n"

# Test the service
echo -e "${YELLOW}🧪 Testing the service...${NC}"
HEALTH_CHECK=$(curl -s $SERVICE_URL/health)
echo "Health check response: $HEALTH_CHECK"

# Save URL to file
echo "AI_SERVICE_URL=$SERVICE_URL" > .env.production
echo -e "\n${GREEN}📝 Service URL saved to .env.production${NC}"

# Instructions for Firebase
echo -e "\n${YELLOW}📋 Next steps:${NC}"
echo "1. Update Firebase Functions configuration:"
echo -e "   ${GREEN}cd ../functions${NC}"
echo -e "   ${GREEN}firebase functions:config:set ai.service_url=\"$SERVICE_URL\"${NC}"
echo -e "   ${GREEN}firebase deploy --only functions${NC}"
echo ""
echo "2. Test the endpoint:"
echo -e "   ${GREEN}curl $SERVICE_URL/health${NC}"
echo ""
echo "3. Test predictions:"
echo -e "   ${GREEN}curl -X POST $SERVICE_URL/predict -H 'Content-Type: application/json' -d '{\"origin\":\"IZMIT\",\"destination\":\"JEDDAH\",\"containerType\":\"40HC\"}'${NC}"
echo ""
echo -e "${GREEN}🎉 All done! Your AI service is ready to use.${NC}\n"
