#!/bin/bash

# --- Cloud Run Deployment Script ---
# This script builds and deploys the application to Google Cloud Run.

# --- Configuration ---
# IMPORTANT: Replace these variables with your actual Google Cloud project details.
PROJECT_ID="budget-app-athe"
SERVICE_NAME="budget-app"
REGION="europe-west1" # e.g., us-central1, europe-west1

# --- Script ---
echo "--- Starting Deployment to Cloud Run ---"

# 1. Set the active Google Cloud project.
echo "Step 1/3: Setting active project to $PROJECT_ID..."
gcloud config set project $PROJECT_ID

# 2. Build the container image using Google Cloud Build.
# This command builds the Dockerfile in the current directory and tags the image.
echo "Step 2/3: Building container image..."
gcloud builds submit --tag gcr.io/$PROJECT_ID/$SERVICE_NAME

# 3. Deploy the container image to Cloud Run.
# --platform managed: Specifies the fully managed Cloud Run environment.
# --allow-unauthenticated: Allows public access to the service. Remove if you want to restrict access.
# --region: Specifies the deployment region.
echo "Step 3/3: Deploying to Cloud Run in $REGION..."
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated

echo "--- Deployment Complete ---"
