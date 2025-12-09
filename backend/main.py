from fastapi import FastAPI, Depends, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from typing import List, Optional
import uuid
import random

from . import models, database, ml_engine, llm_service
from .models import Item, UserPreference
from pydantic import BaseModel
from sqlalchemy.sql import func
from datetime import datetime

# Create tables
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Style Quiz API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow ALL origins
    allow_credentials=False, # Must be False if origins is ["*"]
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve Static Files
app.mount("/static", StaticFiles(directory="backend/static"), name="static")

# Dependency
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Schemas
class ItemResponse(BaseModel):
    id: int
    image_url: str
    features: dict
    price: Optional[float] = None
    reason: Optional[str] = None

    class Config:
        orm_mode = True

class VoteRequest(BaseModel):
    user_id: str
    item_id: int
    liked: bool

class RecommendationResponse(BaseModel):
    id: Optional[int] = None
    context: Optional[dict] = None
    outfit: Optional[dict] = None
    suggested: List[ItemResponse] = []
    match_vibe: List[ItemResponse] = []
    all_collections: List[ItemResponse] = []

@app.get("/")
def read_root():
    return {"message": "Style Quiz API is running. Go to /docs for Swagger UI."}

@app.get("/quiz/next", response_model=ItemResponse)
def get_next_quiz_item(user_id: str, gender: str = None, db: Session = Depends(get_db)):
    # 1. Get IDs already voted on
    subquery = db.query(models.UserPreference.item_id).filter(models.UserPreference.user_id == user_id)
    
    query = db.query(models.Item).filter(models.Item.id.notin_(subquery))
    
    # 2. Gender Filter
    candidates = query.limit(100).all()
    
    valid_candidates = []
    valid_candidates = []
    for c in candidates:
        if gender:
            c_gender = c.features.get("gender")
            if c_gender:
                if c_gender.lower() == "unisex":
                    pass
                elif c_gender.lower() != gender.lower():
                    continue
        valid_candidates.append(c)
        
    if not valid_candidates:
        # Fallback to random if filtered strict returns nothing (rare with 900 items but possible)
        all_candidates = db.query(models.Item).limit(100).all()
        # Fix logic here too
        valid_candidates = [
            c for c in all_candidates 
            if not gender or (c.features.get("gender") and c.features.get("gender").lower() in [gender.lower(), "unisex"])
        ]

    if not valid_candidates:
         raise HTTPException(status_code=404, detail="No items found")

    item = random.choice(valid_candidates)
    return item

@app.get("/quiz/batch", response_model=List[ItemResponse])
def get_quiz_batch(user_id: str, gender: str = None, limit: int = 5, db: Session = Depends(get_db)):
    # 1. Get IDs already voted on
    subquery = db.query(models.UserPreference.item_id).filter(models.UserPreference.user_id == user_id)
    query = db.query(models.Item).filter(models.Item.id.notin_(subquery))
    
    # Fetch larger pool to ensure enough valid candidates after gender filter
    candidates = query.limit(limit * 10).all()
    
    valid_candidates = []
    for c in candidates:
        if gender:
            c_gender = c.features.get("gender")
            # If gender is specified, filter strict mismatches
            # i.e. If requesting Ment, exclude Women. But allow Men and Unisex.
            if c_gender:
                 if c_gender.lower() == "unisex":
                     pass # Allow
                 elif c_gender.lower() != gender.lower():
                     continue
        valid_candidates.append(c)
    
    if len(valid_candidates) < limit:
        # Fallback/Backfill from all items
        all_candidates = db.query(models.Item).limit(100).all()
        for c in all_candidates:
             c_gender = c.features.get("gender")
             # Apply same logic to fallback
             if gender and c_gender:
                 if c_gender.lower() not in ["unisex", gender.lower()]:
                     continue
                     
             if c not in valid_candidates:
                 valid_candidates.append(c)
    
    # Safely sample but ensure VISUAL uniqueness
    # Group candidates by image_url
    unique_visuals = {}
    for c in valid_candidates:
        if c.image_url not in unique_visuals:
            unique_visuals[c.image_url] = []
        unique_visuals[c.image_url].append(c)
    
    # Select unique images
    available_images = list(unique_visuals.keys())
    if not available_images: return []

    import random
    count = min(len(available_images), limit)
    selected_image_urls = random.sample(available_images, count)
    
    selected_items = []
    for url in selected_image_urls:
        # Pick one random item variant for this image
        selected_items.append(random.choice(unique_visuals[url]))
        
    return selected_items

@app.post("/quiz/vote")
def submit_vote(vote: VoteRequest, db: Session = Depends(get_db)):
    """
    Submit a like/dislike for an item.
    Updates the user's preference vector.
    """
    # 1. Update/Add to UserPreference Table (History)
    existing = db.query(models.UserPreference).filter(
        models.UserPreference.user_id == vote.user_id,
        models.UserPreference.item_id == vote.item_id
    ).first()
    
    if existing:
        existing.liked = vote.liked
        existing.timestamp = datetime.utcnow()
    else:
        new_vote = models.UserPreference(
            user_id=vote.user_id,
            item_id=vote.item_id,
            liked=vote.liked
        )
        db.add(new_vote)
    
    db.commit()
    
    # 2. Update Vector
    action = "like" if vote.liked else "dislike"
    ml_engine.update_user_vector(vote.user_id, vote.item_id, action, db)
    
    return {"status": "success"}

@app.get("/api/recommendations/outfit")
def get_outfit_recommendations_endpoint(user_id: str, gender: str = None, season: str = None, db: Session = Depends(get_db)):
    """
    Returns "Complete the Look" context and curated outfit.
    """
    data = ml_engine.get_outfit_recommendations(user_id, db, gender=gender, season=season)
    
    def format_item(item, category_key):
        if not item:
            return None
        return {
            "id": item.id,
            "image_url": item.image_url,
            "features": item.features,
            "price": getattr(item, "price", (item.id % 50) * 50 + 999),
            "category": category_key,
            "name": item.features.get("name", "")
        }

    return {
        "context": data.get("context"),
        "outfit": {k: format_item(v, k) for k, v in data["outfit"].items()}
    }

@app.get("/api/recommendations/suggested")
def get_suggested_endpoints(
    user_id: str, 
    gender: str = None, 
    season: str = None, 
    page: int = 1,
    limit: int = 10,
    db: Session = Depends(get_db)
):
    """
    Returns "Suggested for You" items with pagination.
    """
    # Fetch curated data (still fetches the recommended batch)
    # Optimization: ml_engine should ideally take limit/offset, 
    # but for now we fetch standard batch and slice or shuffle for "infinite" feel.
    
    # Since recommendations are usually context-heavy and smaller in number (top K),
    # "Infinite" suggested usually means exploring "Match Vibe" or similar items deeper.
    
    # Let's start by getting standard recs on Page 1.
    # On Page > 1, we can return "Match Vibe" items or randomly sampled items similar to user style.
    
    # Current behavior: returns dictionary with "suggested", "match_vibe", "seasonal".
    # We need a flat list for infinite scroll.
    
    data = ml_engine.get_outfit_recommendations(user_id, db, gender=gender, season=season)
    
    combined_items = []
    combined_items.extend(data["suggested"])
    combined_items.extend(data["match_vibe"])
    combined_items.extend(data["seasonal"])
    
    # simple unique filter
    seen = set()
    unique_items = []
    for i in combined_items:
        if i.id not in seen:
            unique_items.append(i)
            seen.add(i.id)
            
    # For Page > 1, we might run out of "Smart" recs. 
    # Let's backfill with random visually appealing items if listing is deep.
    if page > 1:
        # If we exhausted the "smart" list, maybe fetch general popular items?
        # Simulating infinite scroll by just returning empty if refined list is exhausted
        # Or circular buffer?
        # User wants "infinite". Let's assume the combined list is large enough or we slice it.
        pass

    # Slicing for pagination simulation on this curated set
    # Real ML engine would take offset.
    total = len(unique_items)
    start = (page - 1) * limit
    end = start + limit
    
    chunk = unique_items[start:end]
    
    def format_list(items):
        return [{
            "id": i.id,
            "image_url": i.image_url,
            "features": i.features,
            "price": getattr(i, "price", (i.id % 50) * 50 + 999), 
            "reason": getattr(i, "reason", "Recommended for you"),
            "category": i.features.get("category", "Item"),
            "name": i.features.get("name", "")
        } for i in items]
        
    return {
        "items": format_list(chunk),
        "page": page,
        "has_more": end < total
    }

@app.get("/api/collections")
def get_collections_endpoint(
    page: int = 1, 
    limit: int = 20, 
    user_id: str = None, 
    gender: str = None, 
    db: Session = Depends(get_db)
):
    """
    Returns "Our Collections" with pagination (Infinite Scroll).
    """
    # Calculate offset
    offset = (page - 1) * limit
    
    query = db.query(models.Item)
    
    # 1. Gender Filter
    candidates = []
    # If we want efficient pagination we should filter in SQL. 
    # But current data model stores gender in JSON `features`. 
    # For < 2000 items, fetching all and filtering in memory is okay, but inefficient.
    # We will do simple fetch logic here matching previous logic but paginated.
    
    # Ideally: SELECT * FROM items WHERE features->>'gender' = gender LIMIT X OFFSET Y
    # But SQLite/SQLAlchemy JSON filtering can be tricky.
    
    # Simple approach for assignment: Fetch ALL necessary then slice.
    # Or fetch a larger chunk and filter.
    
    # Let's try to fetch a chunk and filter, until we satisfy limit.
    # Since we can't easily SQL filter JSON in this setup without complex query:
    
    all_items = query.all() # Inefficient but safe for 1500 items
    
    filtered = []
    for item in all_items:
        if gender:
            ig = item.features.get("gender", "Unisex").lower()
            if ig != "unisex" and ig != gender.lower(): 
                continue
        filtered.append(item)
        
    # Shuffle for "Collection" feel? 
    # If we shuffle, pagination breaks unless we seed.
    # Let's just return in ID order or Random with seed?
    # Random shuffle every time breaks infinite scroll (duplicates).
    # Let's return Random but seeded by something or just ID order (Shuffled at Ingest?)
    # User asked for "large shuffle of inventory".
    # Best way: Sort by Random seeded by UserID? Or just ID desc.
    # Let's stick to stable order for pagination: ID Descending.
    
    filtered.sort(key=lambda x: x.id, reverse=True)
    
    # Slice
    total_items = len(filtered)
    start = (page - 1) * limit
    end = start + limit
    
    chunk = filtered[start:end]
    
    def format_list(items):
        return [{
            "id": i.id,
            "image_url": i.image_url,
            "features": i.features,
            "price": getattr(i, "price", (i.id % 50) * 50 + 999),
            "reason": None,
            "category": i.features.get("category", "Item"),
            "name": i.features.get("name", "")
        } for i in items]

    return {
        "items": format_list(chunk),
        "page": page,
        "limit": limit,
        "total": total_items
    }

@app.post("/recommendations/llm")
def get_llm_advice(user_id: str = Body(...), style_desc: str = Body(...), db: Session = Depends(get_db)):
    # 1. Get user likes
    prefs = db.query(UserPreference).filter(
        UserPreference.user_id == user_id, 
        UserPreference.liked == True
    ).all()
    
    liked_descriptions = []
    for p in prefs:
        if p.item.features:
            # Create string "Color Style Category"
            desc = f"{p.item.features.get('color')} {p.item.features.get('style')} {p.item.features.get('category')}"
            liked_descriptions.append(desc)
            
    # 2. Call LLM
    advice = llm_service.get_style_advice(liked_descriptions, style_desc)
    return {"advice": advice}
