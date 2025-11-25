from freight_ml_model import FreightRecommendationEngine

# Test the fix
print('Testing port name normalization fix...')
engine = FreightRecommendationEngine('Historical_Data.xlsx')
engine.train_models()

# Test IZMIT→JEDDAH
print('\n' + '='*60)
print('Testing IZMIT → JEDDAH')
print('='*60)
recommendations = engine.generate_recommendations('IZMIT', 'JEDDAH', '40HC')

print(f"Route frequency: {recommendations['route_analysis']['route_popularity']}")
print(f"Primary carrier: {recommendations['carrier_recommendations']['primary_carrier']}")
print(f"Price range: ${recommendations['price_insights']['predicted_range']['min']:.2f} - ${recommendations['price_insights']['predicted_range']['max']:.2f}")
print(f"Most likely: ${recommendations['price_insights']['predicted_range']['most_likely']:.2f}")
print(f"Confidence: {recommendations['confidence_score']}%")
