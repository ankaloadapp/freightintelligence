#!/bin/bash
# Test the AI service locally before deploying

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}🧪 Local Testing Script${NC}\n"

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 not found. Please install it first."
    exit 1
fi

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo -e "${YELLOW}📦 Creating virtual environment...${NC}"
    python3 -m venv venv
fi

# Activate virtual environment
echo -e "${YELLOW}🔄 Activating virtual environment...${NC}"
source venv/bin/activate

# Install dependencies
echo -e "${YELLOW}📥 Installing dependencies...${NC}"
pip install --quiet --upgrade pip
pip install --quiet -r requirements.txt

# Create models directory
mkdir -p models

# Test script
echo -e "${YELLOW}🧪 Running tests...${NC}\n"

python3 << 'EOF'
import sys
print("✓ Python imports working")

try:
    import pandas as pd
    import numpy as np
    from sklearn.ensemble import RandomForestRegressor
    print("✓ ML libraries loaded")
except ImportError as e:
    print(f"❌ Error importing libraries: {e}")
    sys.exit(1)

# Test loading historical data from correct sheet
try:
    df = pd.read_excel('Historical_Data.xlsx', sheet_name='Ocean Inquiries')
    print(f"✓ Historical data loaded: {len(df)} records from 'Ocean Inquiries' sheet")
    print(f"  Columns: {', '.join(str(c) for c in df.columns[:5])}...")
except Exception as e:
    print(f"❌ Error loading data: {e}")
    sys.exit(1)

# Test ML model
try:
    from freight_ml_model import FreightRecommendationEngine
    print("\n🔄 Testing ML model...")

    engine = FreightRecommendationEngine('Historical_Data.xlsx')
    print("✓ Model initialized")

    print("\n🔄 Training models (this will take 1-2 minutes)...")
    engine.train_models()
    print("✓ Models trained successfully")

    # Test prediction
    print("\n🔄 Generating test recommendation...")
    result = engine.generate_recommendations(
        origin='IZMIT',
        destination='JEDDAH',
        container_type='40HC'
    )

    print("\n📊 Test Prediction Results:")
    print(f"  Route: {result['route_analysis']['origin']} → {result['route_analysis']['destination']}")
    print(f"  Historical shipments: {result['route_analysis']['historical_shipments']}")
    print(f"  Predicted price: ${result['price_insights']['predicted_range']['most_likely']:.2f}")
    print(f"  Confidence score: {result['confidence_score']}%")
    print(f"  Primary carrier: {result['carrier_recommendations']['primary_carrier']}")
    print(f"  Reliability score: {result['route_analysis']['reliability_score']}")

    print("\n✅ All tests passed!")
    print("\n🎉 Your AI service is ready to deploy!")

except Exception as e:
    print(f"\n❌ Error during testing: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
EOF

echo -e "\n${GREEN}✅ Local testing complete!${NC}"
echo -e "\nNext steps:"
echo "1. Run the Flask app locally:"
echo -e "   ${GREEN}source venv/bin/activate && python main.py${NC}"
echo "2. Test in another terminal:"
echo -e "   ${GREEN}curl http://localhost:8080/health${NC}"
echo "3. Deploy to Cloud Run:"
echo -e "   ${GREEN}./deploy.sh${NC}"

deactivate
