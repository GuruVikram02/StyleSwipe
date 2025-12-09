#!/bin/bash

# Exit on error
set -e

echo "=========================================="
echo "🚀 Starting Style Quiz Backend Setup"
echo "=========================================="

# 1. Install Dependencies
echo "📦 [1/5] Installing Dependencies..."
pip3 install -r backend/requirements.txt

# 2. Download Dataset
echo "⬇️  [2/5] Downloading Dataset (Kaggle)..."
python3 backend/download_dataset.py

# 3. Ingest to Database
echo "🗄️  [3/5] Ingesting Items to Database..."
python3 -m backend.ingest

echo "=========================================="
echo "✅ Setup Complete!"
echo "=========================================="
echo "Run the server with:"
echo "python3 -m uvicorn backend.main:app --reload --port 5000"
