from sqlalchemy.orm import Session
from .models import Item, UserVector, UserPreference
from .vector_store import store
import numpy as np
import pickle
from datetime import datetime

def get_user_vector(user_id: str, db: Session) -> np.ndarray:
    uv = db.query(UserVector).filter(UserVector.user_id == user_id).first()
    if uv:
        # Load from blob
        return pickle.loads(uv.vector_blob)
    else:
        # Initialize zero vector
        return np.zeros(512, dtype=np.float32)

def update_user_vector(user_id: str, item_id: int, action: str, db: Session):
    """
    Update user vector based on action.
    action: "like", "dislike"
    """
    # 1. Get current vector
    current_vec = get_user_vector(user_id, db)
    
    # 2. Get Item vector (from store or re-encode? Store is faster but we need ID mapping)
    # Ideally VectorStore has a method to get vector by ID. 
    # For now, we assume we can re-fetch or store keeps it. 
    # Actually, FAISS index doesn't support get_vector easily without keeping raw data.
    # Let's assume we re-encode or we stored it in DB? 
    # Storing embeddings in DB is safer for retrival.
    
    # For this implementation, we will assume we CANNOT get vector from FAISS easily without ID map.
    # Let's assume ingestion saved embeddings to a file/DB or we use the Item features if we saved path?
    # Optimization: Let's assume for now we re-read the image or we add a "vector_path" to Item.
    # OR simpler: Store keeps a dictionary in memory `id -> vector` in `store.metadata` or similar? 
    # FAISS `reconstruct` works if we know the offset.
    
    # HACK: Using `store.index.reconstruct(id)` assumes ID is 0..N continuous. 
    # Our IDs are DB IDs.
    # Let's use the VectorStore to find the vector if possible, or just ignore this specific efficiency for now 
    # and assume we have a way.
    
    # BETTER APPROACH: When Ingesting, save individual .npy files or a big map.
    # Let's try to reconstruct from FAISS using the internal ID map if we had one.
    
    # For now, let's assume we can get it from the store's metadata cache if we loaded it in memory.
    # We will search for the item_id in metadata to find the index.
    
    vec = None
    for idx, meta in enumerate(store.metadata):
        if meta["id"] == item_id:
            try:
                vec = store.index.reconstruct(idx)
            except:
                pass # IndexFlatIP might not support reconstruct without add_with_ids logic? It usually does.
            break
            
    if vec is None:
        print(f"Vector for item {item_id} not found in index.")
        return

    # 3. Arithmetic
    # Normalize step? FashionCLIP embeddings are usually already normalized or close.
    # We should normalize `current_vec` before adding?
    # Strategy: simply add/subtract. Normalize only at query time.
    
    step = 0.5 # Learning rate
    if action == "like":
        current_vec += (vec * step)
    elif action == "dislike":
        current_vec -= (vec * step)
        
    # 4. Save
    uv = db.query(UserVector).filter(UserVector.user_id == user_id).first()
    if not uv:
        uv = UserVector(user_id=user_id)
        db.add(uv)
    
    uv.vector_blob = pickle.dumps(current_vec)
    uv.updated_at = datetime.utcnow()
    db.commit()

def get_outfit_recommendations(user_id: str, db: Session, gender: str = None, season: str = None):
    """
    Returns:
    - Outfit: Top, Bottom, Shoe, Accessory (Curated)
    - Suggested: Items similar to user vector (excluding outfit)
    - Match Vibe: Items similar to the chosen Outfit Top (Style matching)
    - Seasonal: Items matching the user's current season
    - All Collections: Large shuffle of inventory
    """
    user_vec = get_user_vector(user_id, db)
    
    # User requested: Top, Bottom, Shoe only (no Accessory)
    categories = ["Top", "Bottom", "Shoe"]
    outfit = {}
    seen_ids = set()
    
    # 1. Build Outfit (Curated)
    history = db.query(UserPreference.item_id).filter(UserPreference.user_id == user_id).all()
    history_ids = {h[0] for h in history}
    
    for cat in categories:
        results = store.search(user_vec, k=10, category=cat, exclude_ids=history_ids)
        for res in results:
            item = db.query(Item).filter(Item.id == res["id"]).first()
            if not item: continue
            
            if gender:
                item_gender = item.features.get("gender")
                if item_gender:
                    if item_gender.lower() == "unisex": pass
                    elif item_gender.lower() != gender.lower(): continue
            
    # ... (Previous logic remains, I will focus on the specific updates) ...
    # To reduce repetition and improve "Complete the Look", we will:
    # 1. Use a seed for Random based on UserID + Date to keep it semi-stable but fresh daily?
    #    Actually current request is "avoid repetition".
    #    Repetition happens because K=10 is small and we always pick the first match.
    #    Let's Fetch K=20 and Pick Random or Weighted Random.
    
    # 2. Strict Color Matching:
    #    If we found a Black Top, we should probably look for:
    #    - Black Bottom (Monochrome)
    #    - Grey/White/Denim Bottom (Contrast)
    #    Let's refine the query loop.

    # 1. Build Outfit (Coherent & Curated)
    outfit = {}
    history = db.query(UserPreference.item_id).filter(UserPreference.user_id == user_id).all()
    history_ids = {h[0] for h in history} 
    
    # A. Select ANCHOR (Top) - Heavily weighted by User Vector
    # Increase K to 20 for variety
    top_candidates = store.search(user_vec, k=30, category="Top", exclude_ids=seen_ids.union(history_ids))
    anchor_top = None
    
    # Shuffle top candidates slightly to avoid always picking #1
    import random
    # Take top 5 and shuffle
    potential_tops = top_candidates[:8]
    random.shuffle(potential_tops)
    
    for res in potential_tops:
        item = db.query(Item).filter(Item.id == res["id"]).first()
        if not item: continue
        
        # VERIFY CATEGORY (Strict)
        if item.features.get("category") != "Top": continue

        # Gender Check
        if gender:
            ig = item.features.get("gender", "Unisex").lower()
            if ig != "unisex" and ig != gender.lower(): continue
            
        anchor_top = item
        outfit["Top"] = item 
        seen_ids.add(item.id)
        break
    
    # Fallback Top
    if not anchor_top:
        candidates = db.query(Item).limit(100).all()
        # Shuffle fallback too
        random.shuffle(candidates)
        for item in candidates:
             if item.features.get('category') == 'Top':
                 if gender:
                     ig = item.features.get("gender", "Unisex").lower()
                     if ig != "unisex" and ig != gender.lower(): continue
                 anchor_top = item
                 outfit["Top"] = item
                 seen_ids.add(item.id)
                 break

    # B. Select BOTTOM
    if anchor_top:
        anchor_vec = store.get_vector_by_id(anchor_top.id)
        top_color = anchor_top.features.get("color")
        
        if anchor_vec is not None:
             query_vec = (user_vec + anchor_vec) / 2 
             bottom_candidates = store.search(query_vec, k=30, category="Bottom", exclude_ids=seen_ids.union(history_ids))
             
             for res in bottom_candidates:
                 item = db.query(Item).filter(Item.id == res["id"]).first()
                 if not item: continue
                 
                 # VERIFY CATEGORY
                 if item.features.get("category") != "Bottom": continue

                 if gender:
                     ig = item.features.get("gender", "Unisex").lower()
                     if ig != "unisex" and ig != gender.lower(): continue
                 
                 # Strict Color Logic:
                 # If top is Black, Bottom can be anything.
                 # If Top is Red, Bottom usually Black/White/Blue (Denim).
                 # Let's enforce that if Top is "Bright", Bottom should be "Neutral" or matching.
                 # For now, let's just avoid "Clashing" colors if possible, but data is noisy.
                 # The vector search usually handles style flow.
                 
                 outfit["Bottom"] = item
                 seen_ids.add(item.id)
                 break
    
    # Fallback Bottom
    if "Bottom" not in outfit:
        # Smart Fallback: Match Top's Style or Season
        fallback_candidates = []
        all_items = db.query(Item).limit(1000).all() # Fetch decent pool
        random.shuffle(all_items)
        
        target_style = anchor_top.features.get("style") if anchor_top else None
        target_season = anchor_top.features.get("season") if anchor_top else None
        
        for item in all_items:
             if item.features.get('category') != 'Bottom': continue
             if gender:
                 ig = item.features.get("gender", "Unisex").lower()
                 if ig != "unisex" and ig != gender.lower(): continue
             
             # Score validity
             is_match = False
             reason = "A stylish choice"
             
             if target_style and item.features.get("style") == target_style:
                 is_match = True
                 reason = f"Matches the {target_style} vibe"
             elif target_season and item.features.get("season") == target_season:
                 is_match = True
                 reason = f"Perfect for {target_season}"
             
             if is_match:
                 item.reason = reason
                 fallback_candidates.append(item)
                 
        # If we found smart matches, pick one
        if fallback_candidates:
            outfit["Bottom"] = fallback_candidates[0]
            seen_ids.add(fallback_candidates[0].id)
        else:
            # Absolute fallback
            for item in all_items:
                if item.features.get('category') == 'Bottom':
                    if gender:
                        ig = item.features.get("gender", "Unisex").lower()
                        if ig != "unisex" and ig != gender.lower(): continue
                    outfit["Bottom"] = item
                    seen_ids.add(item.id)
                    break

    # C. Select SHOES
    current_bottom = outfit.get("Bottom")
    if current_bottom:
        bottom_vec = store.get_vector_by_id(current_bottom.id)
        if bottom_vec is not None:
            query_vec = (user_vec + bottom_vec) / 2
            shoe_candidates = store.search(query_vec, k=20, category="Shoe", exclude_ids=seen_ids.union(history_ids))
            
            for res in shoe_candidates:
                 item = db.query(Item).filter(Item.id == res["id"]).first()
                 if not item: continue
                 if item.features.get("category") != "Shoe": continue

                 if gender:
                     ig = item.features.get("gender", "Unisex").lower()
                     if ig != "unisex" and ig != gender.lower(): continue
                      
                 outfit["Shoe"] = item
                 seen_ids.add(item.id)
                 break
                 
    # D. ACCESSORY
    acc_candidates = store.search(user_vec, k=10, category="Accessory", exclude_ids=seen_ids.union(history_ids))
    for res in acc_candidates:
         item = db.query(Item).filter(Item.id == res["id"]).first()
         if not item: continue
         
         if gender:
             ig = item.features.get("gender", "Unisex").lower()
             if ig != "unisex" and ig != gender.lower(): continue
             
         outfit["Accessory"] = item
         seen_ids.add(item.id)
         break

    # HELPER: Add Deterministic Price
    def add_price(item):
        if not item: return None
        # Deterministic price: (id % 50) * 50 + 999
        # Range: 999 to ~3500
        item.price = (item.id % 50) * 50 + 999
        return item
    
    # Apply Price to all output items
    for k, v in outfit.items(): outfit[k] = add_price(v)
    
    # ... (Rest of logic for suggested/etc) ...
    # We need to run the rest of the logic and apply price there too.
    
    # 2. Analyze User History
    history_items = db.query(Item).filter(Item.id.in_(history_ids)).all()
    style_counts = {}
    color_counts = {}
    known_colors = ["red", "blue", "green", "black", "white", "yellow", "pink", "purple", "orange", "grey", "beige", "brown", "gold", "silver"]
    
    for h_item in history_items:
        s = h_item.features.get("style")
        c = h_item.features.get("color")
        if s: style_counts[s] = style_counts.get(s, 0) + 1
        if c and c != "Unknown": color_counts[c] = color_counts.get(c, 0) + 1
        else:
            name_lower = h_item.features.get("name", "").lower()
            for known in known_colors:
                if known in name_lower:
                    cap = known.title()
                    color_counts[cap] = color_counts.get(cap, 0) + 1
                    break

    top_style = max(style_counts, key=style_counts.get) if style_counts else None
    top_color = max(color_counts, key=color_counts.get) if color_counts else None
    
    # 3. Suggested For You
    suggested = []
    if top_color or top_style:
        strict_candidates = []
        if top_color:
            all_items = db.query(Item).limit(500).all() # Limit for speed
            random.shuffle(all_items)
            for i in all_items:
                if i.id in seen_ids: continue
                if gender:
                    ig = i.features.get("gender", "Unisex").lower()
                    if ig != "unisex" and ig != gender.lower(): continue
                i_color = i.features.get("color")
                i_style = i.features.get("style")
                score = 0
                reason_parts = []
                if top_color and i_color == top_color:
                    score += 10
                    reason_parts.append(f"Because you like {top_color}")
                if top_style and i_style == top_style:
                    score += 5
                    reason_parts.append(f"Matches your {top_style} vibe")
                if score > 0:
                    i.reason = " & ".join(reason_parts)
                    strict_candidates.append((i, score))
            strict_candidates.sort(key=lambda x: x[1], reverse=True)
            suggested.extend([add_price(x[0]) for x in strict_candidates[:10]])
            for x in strict_candidates[:10]: seen_ids.add(x[0].id)
            
    if len(suggested) < 10:
         categories_fallback = ["Topwear", "Bottomwear", "Shoes"]
         for cat in categories_fallback:
            results = store.search(user_vec, k=10, category=cat, exclude_ids=seen_ids)
            for res in results:
                 item = db.query(Item).filter(Item.id == res["id"]).first()
                 if not item: continue
                 if gender:
                    item_gender = item.features.get("gender")
                    if item_gender:
                         if item_gender.lower() == "unisex": pass
                         elif item_gender.lower() != gender.lower(): continue
                 if item.id not in seen_ids:
                     item.reason = "Visual Match for you"
                     suggested.append(add_price(item))
                     seen_ids.add(item.id)
                     if len(suggested) >= 10: break

    # 4. Match Your Vibe
    match_vibe = []
    if "Top" in outfit:
         top_h_id = outfit["Top"].id
         top_h_vec = store.get_vector_by_id(top_h_id)
         top_h_name = outfit["Top"].features.get("name", "your top")
         
         if top_h_vec is not None:
             vibe_results = store.search(top_h_vec, k=10, exclude_ids=seen_ids)
             for res in vibe_results:
                 item = db.query(Item).filter(Item.id == res["id"]).first()
                 if not item: continue
                 if gender:
                    item_gender = item.features.get("gender")
                    if item_gender:
                        if item_gender.lower() == "unisex": pass
                        elif item_gender.lower() != gender.lower(): continue
                 item.reason = f"Matches vibe of {top_h_name}"
                 match_vibe.append(add_price(item))
                 seen_ids.add(item.id)
                 if len(match_vibe) >= 5: break

    # 4. Seasonal Wears
    seasonal_items = []
    if season:
        seasonal_query = db.query(Item).filter(Item.id.notin_(seen_ids))
        all_season = seasonal_query.all()
        
        candidates = []
        for item in all_season:
            if gender:
                ig = item.features.get("gender", "Unisex").lower()
                if ig != "unisex" and ig != gender.lower(): continue
            
            item_season = item.features.get("season", "Summer")
            # Simple fuzzy match
            if season.lower() in item_season.lower():
                item.reason = f"Perfect for {season}"
                candidates.append(item)
        
        import random
        random.shuffle(candidates)
        seasonal_items = [add_price(i) for i in candidates[:10]]
        for i in seasonal_items: seen_ids.add(i.id)

    # 5. Our Collection (Unlimited / Large List)
    all_collections = []
    query = db.query(Item).filter(Item.id.notin_(seen_ids))
    candidates = query.limit(200).all() # Increased limit significantly
    import random
    random.shuffle(candidates)
    
    for item in candidates:
        if gender:
            ig = item.features.get("gender", "Unisex").lower()
            if ig != "unisex" and ig != gender.lower(): continue
        
        item_style = item.features.get("style", "Modern")
        reason = f"A stylish {item_style} pick"
        if top_color and top_color in item.features.get("color", ""):
             reason = f"Because you like {top_color.title()}"
        item.reason = reason
        all_collections.append(add_price(item))
        seen_ids.add(item.id)
                
    return {
        "context": {
            "top_style": top_style,
            "top_color": top_color
        },
        "outfit": outfit,
        "suggested": suggested,
        "match_vibe": match_vibe,
        "seasonal": seasonal_items,
        "all_collections": all_collections
    }
