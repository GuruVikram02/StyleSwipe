import kagglehub
import os
import shutil
import glob
import random
import csv
import json

DEST_DIR = "backend/static/images"
METADATA_FILE = "backend/static/metadata.json"

def download_and_import():
    print("Downloading Fashion Product Images (High-Res) from Kaggle...")
    # Download the new dataset
    path = kagglehub.dataset_download("paramaggarwal/fashion-product-images-dataset")
    print("Path to dataset files:", path)
    
    # Structure:
    # path/images/ (contains 10000+ .jpg files, e.g. 15970.jpg)
    # path/styles.csv (contains metadata)
    
    source_images_path = os.path.join(path, "images")
    csv_path = os.path.join(path, "styles.csv")
    
    if not os.path.exists(source_images_path) or not os.path.exists(csv_path):
        print("Error: Could not find 'images' dir or 'styles.csv' in dataset.")
        # Fallback search
        found_csv = glob.glob(os.path.join(path, "**", "styles.csv"), recursive=True)
        if found_csv:
            csv_path = found_csv[0]
            print(f"Found styles.csv at {csv_path}")
            # Assume images is sibling
            source_images_path = os.path.join(os.path.dirname(csv_path), "images")
    
    if not os.path.exists(source_images_path):
         print("Critical Error: Images folder not found.")
         return

    print("Parsing styles.csv for metadata...")
    entries = []
    
    # Read CSV, handle potential bad lines
    try:
        with open(csv_path, 'r', encoding='utf-8', errors='ignore') as f:
            reader = csv.DictReader(f)
            for row in reader:
                # We need: id, gender, masterCategory, subCategory, articleType, baseColour, usage, productDisplayName
                # Image filename is {id}.jpg
                
                # Check for image existence later to save IO, or check now?
                # Let's just store the struct first.
                try:
                    item_id = row['id']
                    entries.append({
                        "id": item_id,
                        "filename": f"{item_id}.jpg",
                        "gender": row['gender'],
                        "category": row['masterCategory'], # Apparel, Accessories, Footwear
                        "subCategory": row['subCategory'], # Topwear, Shoes
                        "articleType": row['articleType'], # Tshirts, Shirts
                        "color": row['baseColour'],
                        "usage": row['usage'], # Casual, Ethnic, Formal, Sports
                        "name": row['productDisplayName'],
                        "season": row['season']
                    })
                except KeyError:
                    continue
    except Exception as e:
        print(f"Error reading CSV: {e}")
        return

    print(f"Found {len(entries)} metadata entries.")
    
    # Filter for valid images only
    valid_entries = []
    for e in entries:
        src = os.path.join(source_images_path, e['filename'])
        if os.path.exists(src):
            valid_entries.append(e)
            
    print(f"Entries with valid images: {len(valid_entries)}")
    
    # Select 2000 items (balanced if possible, but random is okay for now)
    # Let's try to get a mix of Men/Women
    men = [e for e in valid_entries if e['gender'] == 'Men']
    women = [e for e in valid_entries if e['gender'] == 'Women']
    unisex = [e for e in valid_entries if e['gender'] == 'Unisex']
    
    selected = []
    # Import ALL valid items for Men, Women, Unisex
    selected.extend(men)
    selected.extend(women)
    selected.extend(unisex)
    
    # selected.extend(random.sample(men, min(700, len(men))))
    # selected.extend(random.sample(women, min(700, len(women))))
    # selected.extend(random.sample(unisex, min(100, len(unisex))))
    
    # Shuffle
    random.shuffle(selected)
    # selected = selected[:1500] # LIMIT REMOVED for High-Res
    
    print(f"Importing ALL {len(selected)} items to {DEST_DIR}...")
    
    if os.path.exists(DEST_DIR):
        shutil.rmtree(DEST_DIR)
    os.makedirs(DEST_DIR)
    
    final_metadata = {}
    
    count = 0
    for item in selected:
        src = os.path.join(source_images_path, item['filename'])
        dst = os.path.join(DEST_DIR, item['filename'])
        shutil.copyfile(src, dst)
        
        # Structure metadata for our app
        # Key: filename
        final_metadata[item['filename']] = {
            "label": item['articleType'], # Use specific type as label (Tshirt)
            "gender": item['gender'],
            "color": item['color'],
            "style": item['usage'], # Casual, Formal...
            "category": item['subCategory'], # Topwear, Bottomwear...
            "name": item['name'],
            "season": item['season']
        }
        count += 1
        
    # Write metadata.json
    with open(METADATA_FILE, "w") as f:
        json.dump(final_metadata, f, indent=2)
        
    print(f"Successfully imported {count} items with explicit metadata!")

if __name__ == "__main__":
    download_and_import()
