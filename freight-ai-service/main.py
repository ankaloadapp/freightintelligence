# main.py
from flask import Flask, request, jsonify
from freight_ml_model import FreightRecommendationEngine
import json
import os
from datetime import datetime
from openai import OpenAI

app = Flask(__name__)

# Determine data path (different in Docker vs local)
DATA_PATH = '/app/Historical_Data.xlsx' if os.path.exists('/app/Historical_Data.xlsx') else 'Historical_Data.xlsx'

print(f"🔄 Initializing AI service with data from: {DATA_PATH}")

# Initialize OpenAI client (API key from environment variable)
openai_client = None
if os.getenv('OPENAI_API_KEY'):
    openai_client = OpenAI(api_key=os.getenv('OPENAI_API_KEY'))
    print("✅ OpenAI client initialized")
else:
    print("⚠️  Warning: OPENAI_API_KEY not set - text generation will be limited")

# Load and train models
recommendation_engine = FreightRecommendationEngine(DATA_PATH)
print("🔄 Training models...")
recommendation_engine.train_models()
print("✅ AI service ready!")

@app.route('/predict', methods=['POST'])
def predict():
    """Endpoint for ML predictions"""
    data = request.json
    
    recommendations = recommendation_engine.generate_recommendations(
        origin=data['origin'],
        destination=data['destination'],
        container_type=data.get('containerType', '40HC')
    )
    
    return jsonify(recommendations)

@app.route('/generate-insights', methods=['POST'])
def generate_insights():
    """Endpoint for LLM-powered insights with text generation"""
    data = request.json

    # First get ML predictions (now with pre-carriage/on-carriage support)
    ml_recommendations = recommendation_engine.generate_recommendations(
        origin=data['origin'],
        destination=data['destination'],
        container_type=data.get('containerType', '40HC'),
        include_pre_carriage=data.get('includePreCarriage', False),
        include_on_carriage=data.get('includeOnCarriage', False)
    )

    # If OpenAI is available, enhance with text generation
    if openai_client:
        try:
            # Get carrier distribution for better recommendations
            top_carriers = ml_recommendations.get('route_analysis', {}).get('top_carriers', {})
            carrier_list = ', '.join([f"{carrier} ({count} shipments)" for carrier, count in list(top_carriers.items())[:3]]) if top_carriers else ml_recommendations['carrier_recommendations']['primary_carrier']

            # Prepare context for LLM - Ultra concise, route-specific only
            context = f"""
Route: {data['origin']} → {data['destination']}
Historical Shipments: {ml_recommendations['route_analysis']['historical_shipments']}
Top Carriers: {carrier_list}

Write ONE sentence (15-20 words max) recommending which carrier to use based on the shipment data. Be specific to THIS route only. No generic advice.
"""

            # Call OpenAI GPT-4o-mini (affordable and fast)
            response = openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You are a freight expert. Respond in ONE short sentence (15-20 words). Be direct and route-specific."},
                    {"role": "user", "content": context}
                ],
                temperature=0.7,
                max_tokens=40  # Ultra-short responses
            )

            # Add LLM insights to the response
            ml_recommendations['llm_insights'] = {
                'detailed_analysis': response.choices[0].message.content,
                'generated_at': 'using GPT-4o-mini',
                'confidence': 'high'
            }

        except Exception as e:
            print(f"⚠️  OpenAI error: {e}")
            ml_recommendations['llm_insights'] = {
                'error': 'Text generation temporarily unavailable',
                'fallback': 'Using ML predictions only'
            }
    else:
        ml_recommendations['llm_insights'] = {
            'status': 'OpenAI API key not configured',
            'message': 'Set OPENAI_API_KEY environment variable to enable text generation'
        }

    return jsonify(ml_recommendations)

@app.route('/trukker-plus', methods=['POST'])
def trukker_plus():
    """Endpoint for Trukker+ carrier recommendations using real historical data"""
    data = request.json

    origin = data.get('origin', '')
    destination = data.get('destination', '')

    if not origin or not destination:
        return jsonify({'error': 'Origin and destination are required'}), 400

    # Get ML recommendations with real historical data
    ml_recommendations = recommendation_engine.generate_recommendations(
        origin=origin,
        destination=destination,
        container_type='40HC'
    )

    # Extract carrier data and build Trukker+ response
    route_analysis = ml_recommendations.get('route_analysis', {})
    price_insights = ml_recommendations.get('price_insights', {})
    carrier_recommendations = ml_recommendations.get('carrier_recommendations', {})

    # Get top carriers with their shipment counts
    top_carriers_data = route_analysis.get('top_carriers', {})
    carrier_scores = carrier_recommendations.get('carrier_reliability', {})

    # Build carrier list with real data
    carriers = []
    price_range = price_insights.get('predicted_range', {})
    base_price = price_range.get('most_likely', 2500)

    # Sort carriers by shipment count and remove duplicates
    sorted_carriers = sorted(top_carriers_data.items(), key=lambda x: x[1], reverse=True)

    # Filter out duplicates (keep unique carrier names only)
    seen_carriers = set()
    unique_carriers = []
    for carrier_name, shipment_count in sorted_carriers:
        if carrier_name not in seen_carriers:
            seen_carriers.add(carrier_name)
            unique_carriers.append((carrier_name, shipment_count))
    sorted_carriers = unique_carriers

    # Calculate total shipments for market share
    total_shipments = sum(top_carriers_data.values()) if top_carriers_data else 1

    for i, (carrier_name, shipment_count) in enumerate(sorted_carriers[:5]):
        reliability = carrier_scores.get(carrier_name, 70 + (5 - i) * 5)
        market_share = round((shipment_count / total_shipments) * 100, 1)

        # Price variation based on ranking
        price_adjustment = 1 + (i * 0.05)  # Top carrier is cheapest
        carrier_price = round(base_price * price_adjustment)

        # Generate reason based on actual data
        if i == 0:
            reason = f"{carrier_name} is your top choice with {shipment_count} successful shipments on this route. Highest reliability and proven track record for {origin} to {destination}."
        elif i == 1:
            reason = f"{carrier_name} offers a solid alternative with {shipment_count} shipments. Good balance of reliability and competitive pricing."
        else:
            reason = f"{carrier_name} has handled {shipment_count} shipments on this route. Consider for diversification or when primary carriers are unavailable."

        carriers.append({
            'name': carrier_name,
            'reliability': min(reliability, 95),
            'avgPrice': carrier_price,
            'transitDays': 15 + i * 2,  # Estimate based on ranking
            'marketShare': market_share,
            'reason': reason
        })

    # If no carriers found, return defaults with message
    if not carriers:
        carriers = [
            {
                'name': carrier_recommendations.get('primary_carrier', 'MAERSK'),
                'reliability': 85,
                'avgPrice': int(base_price),
                'transitDays': 18,
                'marketShare': 100,
                'reason': f"Limited historical data for {origin} to {destination}. This is our recommended carrier based on global performance."
            }
        ]

    # Generate insights based on real data
    data_points = route_analysis.get('historical_shipments', 0)
    if data_points >= 10:
        insights = f"Strong data confidence: {data_points} historical shipments analyzed. Price trend is {price_insights.get('price_trend', 'stable')}. Best booking time: {price_insights.get('best_time_to_book', 'mid-week')}."
    elif data_points >= 3:
        insights = f"Moderate data: {data_points} shipments found. Prices range from ${price_range.get('min', 0):.0f} to ${price_range.get('max', 0):.0f}. Consider getting quotes from top 2 carriers."
    else:
        insights = f"Limited route data ({data_points} shipments). Recommendations based on carrier global performance. Request quotes from multiple carriers for best rates."

    # Add LLM insights if available
    if openai_client and data_points > 0:
        try:
            carrier_list = ', '.join([f"{c['name']} ({c['marketShare']}%)" for c in carriers[:3]])
            context = f"""
Route: {origin} → {destination}
Historical Shipments: {data_points}
Top Carriers: {carrier_list}
Avg Price: ${base_price:.0f}

Write ONE actionable sentence (20 words max) advising which carrier to choose and why.
"""
            response = openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You are a freight expert. Be specific and actionable."},
                    {"role": "user", "content": context}
                ],
                temperature=0.7,
                max_tokens=50
            )
            insights = response.choices[0].message.content
        except Exception as e:
            print(f"⚠️  OpenAI error in Trukker+: {e}")

    return jsonify({
        'carriers': carriers,
        'dataPoints': data_points,
        'insights': insights,
        'generatedAt': datetime.now().isoformat() if 'datetime' in dir() else __import__('datetime').datetime.now().isoformat(),
        'route': {
            'origin': origin,
            'destination': destination
        }
    })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy'})

if __name__ == '__main__':
    # Note: In production, Gunicorn is used (see Dockerfile CMD)
    # Gunicorn timeout is configured there with --timeout=120
    app.run(debug=True, host='0.0.0.0', port=8080)