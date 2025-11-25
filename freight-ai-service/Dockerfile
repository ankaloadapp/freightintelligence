# Dockerfile
FROM python:3.9-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application files
COPY main.py .
COPY freight_ml_model.py .

# Copy historical data (for training)
COPY Historical_Data.xlsx .

# Create models directory (optional, for saving trained models)
RUN mkdir -p models

# Set environment variables
ENV PORT=8080
ENV PYTHONUNBUFFERED=True

# Expose port
EXPOSE 8080

# Run the service with gunicorn
CMD exec gunicorn --bind :$PORT --workers 1 --threads 8 --timeout 120 --log-level info main:app