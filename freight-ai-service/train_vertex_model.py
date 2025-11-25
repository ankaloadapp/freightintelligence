# train_vertex_model.py
from google.cloud import aiplatform
import pandas as pd

# Initialize Vertex AI
aiplatform.init(
    project='freight-matching',
    location='us-central1'
)

# Upload dataset
dataset = aiplatform.TabularDataset.create(
    display_name='freight_historical_data',
    gcs_source='gs://freight-matching-data/Historical_Data.csv'
)

# Create training job
job = aiplatform.AutoMLTabularTrainingJob(
    display_name='freight_price_prediction',
    optimization_prediction_type='regression',
    optimization_objective='minimize-mae'
)

# Run training
model = job.run(
    dataset=dataset,
    target_column='Selling Rate',
    training_fraction_split=0.8,
    validation_fraction_split=0.1,
    test_fraction_split=0.1,
    budget_milli_node_hours=1000,
    model_display_name='freight_price_model'
)

# Deploy model
endpoint = model.deploy(
    machine_type='n1-standard-4',
    min_replica_count=1,
    max_replica_count=3
)

print(f"Model endpoint: {endpoint.resource_name}")