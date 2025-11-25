"""
Vertex AI & LLM Integration for Freight Intelligence System
Combines Google Vertex AI with OpenAI/Claude for enhanced recommendations
"""

import os
import json
import pandas as pd
import numpy as np
from typing import Dict, List, Any, Optional
from datetime import datetime
import vertexai
from vertexai.language_models import TextGenerationModel
from google.cloud import aiplatform
from google.cloud import storage
import openai
from dataclasses import dataclass
import asyncio
import aiohttp


@dataclass
class LLMConfig:
    """Configuration for LLM providers"""
    openai_api_key: Optional[str] = None
    anthropic_api_key: Optional[str] = None
    vertex_project_id: str = "freight-matching"
    vertex_location: str = "us-central1"
    model_preferences: Dict = None
    
    def __post_init__(self):
        if self.model_preferences is None:
            self.model_preferences = {
                'insights': 'gpt-4',  # Best for complex analysis
                'summaries': 'palm-2',  # Cost-effective for summaries
                'risk_assessment': 'claude-3',  # Strong reasoning
            }


class VertexAIFreightModel:
    """Vertex AI model for freight predictions and analysis"""
    
    def __init__(self, config: LLMConfig):
        self.config = config
        self.initialize_vertex()
        
    def initialize_vertex(self):
        """Initialize Vertex AI"""
        vertexai.init(
            project=self.config.vertex_project_id,
            location=self.config.vertex_location
        )
        self.prediction_client = aiplatform.gapic.PredictionServiceClient()
        self.palm_model = TextGenerationModel.from_pretrained("text-bison@001")
        
    def deploy_custom_model(self, model_path: str, model_name: str):
        """Deploy custom TensorFlow/PyTorch model to Vertex AI"""
        
        # Upload model to GCS
        bucket_name = f"{self.config.vertex_project_id}-models"
        blob_name = f"freight-models/{model_name}"
        
        # Create model in Vertex AI
        model = aiplatform.Model.upload(
            display_name=f"freight-{model_name}",
            artifact_uri=f"gs://{bucket_name}/{blob_name}",
            serving_container_image_uri="us-docker.pkg.dev/vertex-ai/prediction/tf2-cpu.2-8:latest",
        )
        
        # Deploy model to endpoint
        endpoint = model.deploy(
            deployed_model_display_name=f"freight-{model_name}-endpoint",
            machine_type="n1-standard-4",
            min_replica_count=1,
            max_replica_count=3,
            accelerator_type=None,
            accelerator_count=0,
        )
        
        return endpoint
    
    def batch_predict(self, input_data: List[Dict], model_endpoint: str) -> List[Dict]:
        """Batch prediction using deployed Vertex AI model"""
        
        instances = [json.dumps(item) for item in input_data]
        
        endpoint = aiplatform.Endpoint(model_endpoint)
        predictions = endpoint.predict(instances=instances)
        
        return predictions.predictions
    
    def train_automl_model(self, dataset_path: str, target_column: str):
        """Train AutoML model for freight price prediction"""
        
        # Create dataset
        dataset = aiplatform.TabularDataset.create(
            display_name="freight_historical_data",
            gcs_source=dataset_path,
        )
        
        # Define training job
        job = aiplatform.AutoMLTabularTrainingJob(
            display_name="freight_price_prediction",
            optimization_prediction_type="regression",
            optimization_objective="minimize-rmse",
        )
        
        # Run training
        model = job.run(
            dataset=dataset,
            target_column=target_column,
            training_fraction_split=0.8,
            validation_fraction_split=0.1,
            test_fraction_split=0.1,
            budget_milli_node_hours=1000,
            model_display_name="freight_price_automl",
        )
        
        return model


class LLMInsightsGenerator:
    """Generate natural language insights using multiple LLMs"""
    
    def __init__(self, config: LLMConfig):
        self.config = config
        self.setup_clients()
        
    def setup_clients(self):
        """Setup LLM client connections"""
        if self.config.openai_api_key:
            openai.api_key = self.config.openai_api_key
        
        # Initialize Vertex AI Palm
        self.palm_model = TextGenerationModel.from_pretrained("text-bison@001")
        
    async def generate_comprehensive_insights(
        self, 
        route_data: Dict,
        ml_predictions: Dict,
        historical_context: Dict
    ) -> Dict:
        """Generate comprehensive insights using multiple LLMs"""
        
        # Prepare context for LLMs
        context = self._prepare_context(route_data, ml_predictions, historical_context)
        
        # Generate different types of insights in parallel
        tasks = [
            self._generate_market_analysis(context),
            self._generate_risk_assessment(context),
            self._generate_optimization_strategies(context),
            self._generate_alternative_recommendations(context),
        ]
        
        results = await asyncio.gather(*tasks)
        
        return {
            'market_analysis': results[0],
            'risk_assessment': results[1],
            'optimization_strategies': results[2],
            'alternative_recommendations': results[3],
            'executive_summary': await self._generate_executive_summary(results),
            'confidence_metrics': self._calculate_llm_confidence(results)
        }
    
    def _prepare_context(self, route_data: Dict, ml_predictions: Dict, historical: Dict) -> str:
        """Prepare context for LLM processing"""
        
        context = f"""
        FREIGHT ROUTE ANALYSIS CONTEXT
        ===============================
        
        Route: {route_data['origin']} → {route_data['destination']}
        
        HISTORICAL DATA:
        - Total shipments on route: {historical.get('route_frequency', 0)}
        - Average price: ${historical.get('avg_price', 0):,.2f}
        - Price volatility: {historical.get('price_volatility', 0):.2f}%
        - Primary carrier: {historical.get('primary_carrier', 'Unknown')}
        - Alternative carriers: {', '.join(historical.get('alternative_carriers', []))}
        - Peak shipping days: {', '.join(historical.get('peak_days', []))}
        - Average transit time: {historical.get('avg_transit_time', 'N/A')}
        
        ML PREDICTIONS:
        - Predicted price range: ${ml_predictions.get('price_range', {}).get('min', 0):,.2f} - ${ml_predictions.get('price_range', {}).get('max', 0):,.2f}
        - Reliability score: {ml_predictions.get('reliability_score', 0)}/100
        - Congestion risk: {ml_predictions.get('congestion_risk', 'Unknown')}
        - Seasonal factors: {ml_predictions.get('seasonal_factors', 'None identified')}
        
        MARKET CONDITIONS:
        - Global price trend: {historical.get('global_trend', 'Stable')}
        - Top market carriers: {', '.join(historical.get('top_carriers', []))}
        - Container availability: {historical.get('container_availability', 'Normal')}
        
        SIMILAR ROUTES:
        {self._format_similar_routes(historical.get('similar_routes', []))}
        """
        
        return context
    
    def _format_similar_routes(self, routes: List[Dict]) -> str:
        """Format similar routes for context"""
        if not routes:
            return "No similar routes identified"
        
        formatted = []
        for route in routes[:3]:
            formatted.append(f"- {route['route']}: {route['frequency']} shipments")
        return '\n'.join(formatted)
    
    async def _generate_market_analysis(self, context: str) -> Dict:
        """Generate market analysis using GPT-4"""
        
        prompt = f"""
        {context}
        
        As a freight market analyst, provide a comprehensive market analysis including:
        1. Current market conditions for this route
        2. Price trend analysis and forecast
        3. Carrier market dynamics
        4. Seasonal patterns and their impact
        5. Competitive landscape assessment
        
        Format the response as structured JSON with clear sections.
        Focus on actionable insights and specific recommendations.
        """
        
        if self.config.openai_api_key:
            response = await self._call_openai(prompt, model="gpt-4")
        else:
            response = await self._call_palm(prompt)
        
        return self._parse_llm_response(response, 'market_analysis')
    
    async def _generate_risk_assessment(self, context: str) -> Dict:
        """Generate risk assessment using Claude or Palm"""
        
        prompt = f"""
        {context}
        
        Conduct a comprehensive risk assessment for this freight route:
        
        1. OPERATIONAL RISKS:
           - Port congestion probability
           - Carrier reliability concerns
           - Equipment availability issues
           
        2. FINANCIAL RISKS:
           - Price volatility exposure
           - Currency fluctuation impact
           - Hidden cost factors
           
        3. GEOPOLITICAL RISKS:
           - Trade route disruptions
           - Regulatory changes
           - Regional instabilities
           
        4. ENVIRONMENTAL RISKS:
           - Weather-related delays
           - Seasonal challenges
           - Environmental regulations
           
        5. MITIGATION STRATEGIES:
           - Risk hedging recommendations
           - Alternative routing options
           - Contingency planning
        
        Provide risk scores (1-10) and specific mitigation strategies.
        """
        
        response = await self._call_palm(prompt)
        return self._parse_llm_response(response, 'risk_assessment')
    
    async def _generate_optimization_strategies(self, context: str) -> Dict:
        """Generate cost optimization strategies"""
        
        prompt = f"""
        {context}
        
        Develop comprehensive cost optimization strategies:
        
        1. BOOKING OPTIMIZATION:
           - Optimal booking window (days in advance)
           - Best days of week to book
           - Volume consolidation opportunities
           
        2. CARRIER STRATEGY:
           - Primary vs backup carrier allocation
           - Contract vs spot market mix
           - Negotiation leverage points
           
        3. OPERATIONAL EFFICIENCY:
           - Container type optimization
           - Load planning improvements
           - Documentation streamlining
           
        4. COST REDUCTION TACTICS:
           - Specific cost-saving opportunities
           - Process improvements
           - Technology utilization
           
        5. ROI PROJECTIONS:
           - Expected savings percentage
           - Implementation timeline
           - Resource requirements
        
        Provide specific, actionable recommendations with estimated impact.
        """
        
        if self.config.openai_api_key:
            response = await self._call_openai(prompt, model="gpt-4")
        else:
            response = await self._call_palm(prompt)
            
        return self._parse_llm_response(response, 'optimization')
    
    async def _generate_alternative_recommendations(self, context: str) -> Dict:
        """Generate alternative routing and strategy recommendations"""
        
        prompt = f"""
        {context}
        
        Provide alternative recommendations:
        
        1. ALTERNATIVE ROUTES:
           - Transshipment options with cost/time trade-offs
           - Multi-modal possibilities (sea-air, sea-rail)
           - Regional hub alternatives
           
        2. TIMING ALTERNATIVES:
           - Off-peak shipping windows
           - Seasonal arbitrage opportunities
           - Advanced booking strategies
           
        3. CARRIER ALTERNATIVES:
           - Emerging carrier options
           - Regional specialist advantages
           - Alliance considerations
           
        4. SERVICE LEVEL OPTIONS:
           - Express vs standard trade-offs
           - Direct vs transshipment analysis
           - Equipment type alternatives
           
        Rank alternatives by feasibility and potential impact.
        """
        
        response = await self._call_palm(prompt)
        return self._parse_llm_response(response, 'alternatives')
    
    async def _generate_executive_summary(self, all_insights: List[Dict]) -> str:
        """Generate executive summary combining all insights"""
        
        summary_prompt = f"""
        Based on the following comprehensive freight analysis:
        
        Market Analysis: {json.dumps(all_insights[0], indent=2)}
        Risk Assessment: {json.dumps(all_insights[1], indent=2)}
        Optimization Strategies: {json.dumps(all_insights[2], indent=2)}
        Alternatives: {json.dumps(all_insights[3], indent=2)}
        
        Create a concise executive summary (max 200 words) highlighting:
        1. Key findings
        2. Primary risks and opportunities
        3. Top 3 actionable recommendations
        4. Expected impact/savings
        
        Write in clear, professional language suitable for C-level executives.
        """
        
        if self.config.openai_api_key:
            response = await self._call_openai(summary_prompt, model="gpt-4", max_tokens=250)
        else:
            response = await self._call_palm(summary_prompt, max_output_tokens=250)
            
        return response
    
    async def _call_openai(self, prompt: str, model: str = "gpt-4", max_tokens: int = 1000) -> str:
        """Call OpenAI API"""
        try:
            response = openai.ChatCompletion.create(
                model=model,
                messages=[
                    {"role": "system", "content": "You are a freight logistics expert providing data-driven insights."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=max_tokens
            )
            return response.choices[0].message.content
        except Exception as e:
            print(f"OpenAI API error: {e}")
            return await self._call_palm(prompt)  # Fallback to Palm
    
    async def _call_palm(self, prompt: str, max_output_tokens: int = 1024) -> str:
        """Call Google Palm API through Vertex AI"""
        try:
            response = self.palm_model.predict(
                prompt,
                temperature=0.7,
                max_output_tokens=max_output_tokens,
                top_k=40,
                top_p=0.8,
            )
            return response.text
        except Exception as e:
            print(f"Palm API error: {e}")
            return self._generate_fallback_response()
    
    def _parse_llm_response(self, response: str, response_type: str) -> Dict:
        """Parse LLM response into structured format"""
        try:
            # Try to parse as JSON first
            if response.strip().startswith('{'):
                return json.loads(response)
        except:
            pass
        
        # Fallback to text parsing
        return {
            'type': response_type,
            'content': response,
            'generated_at': datetime.now().isoformat(),
            'confidence': 0.8  # Default confidence
        }
    
    def _calculate_llm_confidence(self, results: List[Dict]) -> Dict:
        """Calculate confidence metrics for LLM outputs"""
        
        confidences = []
        for result in results:
            if isinstance(result, dict) and 'confidence' in result:
                confidences.append(result['confidence'])
            else:
                confidences.append(0.7)  # Default confidence
        
        return {
            'overall_confidence': np.mean(confidences),
            'min_confidence': np.min(confidences),
            'max_confidence': np.max(confidences),
            'confidence_std': np.std(confidences)
        }
    
    def _generate_fallback_response(self) -> str:
        """Generate fallback response if all LLMs fail"""
        return json.dumps({
            'status': 'limited',
            'message': 'Analysis based on historical data only',
            'recommendations': [
                'Consider historical price patterns for this route',
                'Review carrier reliability scores',
                'Evaluate seasonal factors'
            ]
        })


class IntegratedFreightAI:
    """Main integration class combining ML models and LLM insights"""
    
    def __init__(self, historical_data_path: str, config: LLMConfig):
        self.config = config
        self.vertex_model = VertexAIFreightModel(config)
        self.llm_generator = LLMInsightsGenerator(config)
        self.historical_data = pd.read_excel(historical_data_path)
        
    async def generate_comprehensive_recommendation(
        self,
        origin: str,
        destination: str,
        container_type: str = "40HC",
        urgency: str = "normal",
        budget_constraint: Optional[float] = None
    ) -> Dict:
        """Generate comprehensive AI-powered recommendation"""
        
        print(f"🚀 Generating AI recommendations for {origin} → {destination}")
        
        # Step 1: Get ML predictions from custom models
        ml_predictions = await self._get_ml_predictions(origin, destination, container_type)
        
        # Step 2: Analyze historical patterns
        historical_analysis = self._analyze_historical_data(origin, destination)
        
        # Step 3: Generate LLM insights
        route_data = {
            'origin': origin,
            'destination': destination,
            'container_type': container_type,
            'urgency': urgency,
            'budget_constraint': budget_constraint
        }
        
        llm_insights = await self.llm_generator.generate_comprehensive_insights(
            route_data,
            ml_predictions,
            historical_analysis
        )
        
        # Step 4: Combine all insights
        comprehensive_recommendation = {
            'route_info': route_data,
            'ml_predictions': ml_predictions,
            'historical_analysis': historical_analysis,
            'ai_insights': llm_insights,
            'recommendation_summary': {
                'best_carrier': self._determine_best_carrier(ml_predictions, historical_analysis),
                'optimal_booking_window': self._calculate_booking_window(ml_predictions, urgency),
                'expected_cost': ml_predictions['price_range'],
                'reliability_score': ml_predictions.get('reliability_score', 0),
                'risk_level': self._assess_overall_risk(llm_insights),
                'action_items': self._generate_action_items(llm_insights)
            },
            'metadata': {
                'generated_at': datetime.now().isoformat(),
                'data_points_analyzed': len(historical_analysis.get('historical_shipments', [])),
                'confidence_score': llm_insights.get('confidence_metrics', {}).get('overall_confidence', 0),
                'models_used': ['custom_ml', 'vertex_ai', 'gpt-4', 'palm-2']
            }
        }
        
        return comprehensive_recommendation
    
    async def _get_ml_predictions(self, origin: str, destination: str, container_type: str) -> Dict:
        """Get predictions from ML models"""
        
        # This would call your trained models
        # For now, returning mock predictions
        return {
            'price_range': {
                'min': 2500,
                'max': 3500,
                'most_likely': 3000
            },
            'transit_time': '18-22 days',
            'reliability_score': 85,
            'congestion_risk': 'medium',
            'seasonal_factors': 'Peak season approaching'
        }
    
    def _analyze_historical_data(self, origin: str, destination: str) -> Dict:
        """Analyze historical data for the route"""
        
        route_data = self.historical_data[
            (self.historical_data['POL'] == origin) & 
            (self.historical_data['POD'] == destination)
        ]
        
        if len(route_data) == 0:
            # Find similar routes
            similar_origin = self.historical_data[self.historical_data['POL'] == origin]
            similar_dest = self.historical_data[self.historical_data['POD'] == destination]
            
            return {
                'route_frequency': 0,
                'historical_shipments': [],
                'similar_routes_origin': similar_origin['POD'].value_counts().head(3).to_dict(),
                'similar_routes_destination': similar_dest['POL'].value_counts().head(3).to_dict(),
                'data_availability': 'limited'
            }
        
        return {
            'route_frequency': len(route_data),
            'avg_price': float(pd.to_numeric(route_data['Buying Rate'], errors='coerce').mean()),
            'price_volatility': float(pd.to_numeric(route_data['Buying Rate'], errors='coerce').std()),
            'primary_carrier': route_data['Vendor'].mode()[0] if not route_data['Vendor'].mode().empty else 'Unknown',
            'alternative_carriers': route_data['Vendor'].unique().tolist(),
            'historical_shipments': route_data.head(10).to_dict('records'),
            'data_availability': 'good' if len(route_data) >= 5 else 'limited'
        }
    
    def _determine_best_carrier(self, ml_predictions: Dict, historical: Dict) -> str:
        """Determine the best carrier based on all data"""
        if 'primary_carrier' in historical and historical['primary_carrier'] != 'Unknown':
            return historical['primary_carrier']
        return 'MAERSK'  # Default recommendation
    
    def _calculate_booking_window(self, ml_predictions: Dict, urgency: str) -> str:
        """Calculate optimal booking window"""
        if urgency == 'urgent':
            return '1-3 days in advance'
        elif urgency == 'normal':
            return '7-14 days in advance'
        else:
            return '14-21 days in advance'
    
    def _assess_overall_risk(self, llm_insights: Dict) -> str:
        """Assess overall risk level"""
        # Parse risk assessment from LLM insights
        if 'risk_assessment' in llm_insights:
            # Simplified logic - would be more complex in production
            return 'medium'
        return 'low'
    
    def _generate_action_items(self, llm_insights: Dict) -> List[str]:
        """Generate specific action items"""
        action_items = [
            "Request quotes from top 3 recommended carriers",
            "Book 7-14 days in advance for optimal pricing",
            "Consider consolidation opportunities for volume discounts",
            "Monitor market conditions for price fluctuations",
            "Prepare contingency plan for alternative routing"
        ]
        
        # Add insights from LLM if available
        if 'optimization_strategies' in llm_insights:
            # Extract top recommendations from LLM response
            pass
        
        return action_items[:5]  # Return top 5 action items


# Example usage
async def main():
    """Example of using the integrated freight AI system"""
    
    # Configure LLM providers
    config = LLMConfig(
        vertex_project_id="freight-matching",
        vertex_location="us-central1",
        # Add your API keys here
        # openai_api_key="your-openai-key",
        # anthropic_api_key="your-anthropic-key"
    )
    
    # Initialize the integrated AI system
    freight_ai = IntegratedFreightAI(
        historical_data_path='/mnt/user-data/uploads/Historical_Data.xlsx',
        config=config
    )
    
    # Generate comprehensive recommendation
    recommendation = await freight_ai.generate_comprehensive_recommendation(
        origin="IZMIT",
        destination="JEDDAH",
        container_type="40HC",
        urgency="normal",
        budget_constraint=5000
    )
    
    # Display results
    print("\n" + "="*60)
    print("🤖 INTEGRATED AI FREIGHT RECOMMENDATION")
    print("="*60)
    print(json.dumps(recommendation, indent=2, default=str))
    
    return recommendation


if __name__ == "__main__":
    # Run the example
    asyncio.run(main())