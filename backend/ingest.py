import json
import os
import random
import uuid
from datetime import datetime
import numpy as np

# Database setup
from .database import engine, SessionLocal, Base
from .models import Item

# Create Tables
Base.metadata.create_all(bind=engine)

DB = SessionLocal()

IMAGES_DIR = "backend/static/images"
METADATA_PATH = "backend/static/metadata.json"

def mock_ingest_data():
    print("Starting Premium Data Ingestion...")

    # 1. Clear existing items
    deleted = DB.query(Item).delete()
    DB.commit()
    print(f"Cleared {deleted} existing items.")

    # 2. Read Metadata
    if not os.path.exists(METADATA_PATH):
        print("Metadata not found. Please run download_dataset.py first.")
        return

    with open(METADATA_PATH, "r") as f:
        metadata = json.load(f)

    items_to_add = []
    
    # 3. Process Each Item
    # Generate integer IDs starting from 1
    current_id = 1
    
    for filename, meta in metadata.items():
        if not filename:
            continue

        # Verify file existence to prevent broken images
        image_path = os.path.join(IMAGES_DIR, filename)
        if not os.path.exists(image_path):
            # print(f"Skipping {filename} - File not found.")
            continue

        # Mapping Myntra categories to our App categories
        raw_cat = meta.get("category", "Unknown")
        
        if raw_cat == "Topwear":
            outfit_slot = "Top"
        elif raw_cat == "Bottomwear":
            outfit_slot = "Bottom"
        elif raw_cat == "Footwear":
            outfit_slot = "Shoe"
        elif raw_cat == "Accessories" or raw_cat == "Watches":
             outfit_slot = "Accessory"
        else:
             if meta.get("label") == "Innerwear": continue
             outfit_slot = "Accessory"

        # Explicit Attributes from CSV
        gender = meta.get("gender", "Unisex")
        if gender == "Boys": gender = "Men"
        if gender == "Girls": gender = "Women"
        
        color = meta.get("color", "Multi")
        style = meta.get("style", "Casual")
        name = meta.get("name", "Stylish Item")
        
        # Create Item
        # Note: Item model only has id, image_url, features.
        # We store everything else in features.
        
        db_item = Item(
            id=current_id, # Must be Integer
            image_url=f"/static/images/{filename}",
            features={
                "category": outfit_slot, # Core category
                "name": name,
                "gender": gender,
                "color": color,
                "style": style,
                "season": meta.get("season", "Summer"),
                "detailed_category": meta.get("label"), # e.g. Tshirt
                "brand": "Myntra",
                "original_filename": filename
            }
        )
        items_to_add.append(db_item)
        current_id += 1

    # Batch Add
    if items_to_add:
        print(f"Ingesting {len(items_to_add)} premium items...")
        DB.add_all(items_to_add)
        DB.commit()
        print("Ingestion Complete. Inventory is now 100% Verified.")
    else:
        print("No valid items found to ingest.")

if __name__ == "__main__":
    mock_ingest_data()
