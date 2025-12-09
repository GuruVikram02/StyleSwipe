from sqlalchemy import Column, Integer, String, Boolean, JSON, ForeignKey, DateTime, LargeBinary
from sqlalchemy.orm import relationship
from .database import Base
from datetime import datetime

class Item(Base):
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)
    image_url = Column(String, index=True)
    # Storing features as JSON for flexibility, but expected to contain "category": "Top/Bottom/Shoe/Accessory"
    features = Column(JSON) 
    
    # Relationship to preferences
    preferences = relationship("UserPreference", back_populates="item")

class UserPreference(Base):
    __tablename__ = "user_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True) # UUID for the session/user
    item_id = Column(Integer, ForeignKey("items.id"))
    liked = Column(Boolean) # True = Like, False = Dislike
    timestamp = Column(DateTime, default=datetime.utcnow)

    item = relationship("Item", back_populates="preferences")

class UserVector(Base):
    """
    Stores the current preference vector for a user.
    """
    __tablename__ = "user_vectors"
    
    user_id = Column(String, primary_key=True, index=True)
    vector_blob = Column(LargeBinary) # Store numpy array as bytes
    updated_at = Column(DateTime, default=datetime.utcnow)
