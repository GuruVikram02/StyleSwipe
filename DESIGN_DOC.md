# Design Document - Style Quiz App

## 1. Problem Statement
The goal is to build a mobile app that learns a user's fashion preferences through a "Tinder-like" swipe interface and recommends a personalized outfit and similar items. The system must be scalable, handle 1000+ items, and explain its recommendations.

## 2. Approach & Architecture
I chose a **Hybrid Architecture** combining a React Native mobile app with a Python FastAPI backend.

### Frontend (Mobile)
- **Framework**: React Native (Expo)
- **Key Features**:
    - **Swipe Interface**: `react-native-gesture-handler` + `reanimated` for 60fps card swiping.
    - **Dynamic UI**: Hover effects, Hero animations, and adaptive layouts (Grid/Scroll).
- **Communication**: REST API calls to the Python backend.

### Backend (API & ML)
- **Framework**: FastAPI (Python)
- **Database**: SQLite (SQLAlchemy ORM) for managing the 1000+ item catalog.
- **ML Engine**: A custom Content-Based Filtering engine.

## 3. Recommendation Algorithm
The core innovation is the **Visual Vibes Engine**. Instead of relying solely on text tags (which can be messy), we use computer vision to understand the *look* of an item.

### A. Visual Vectors (Deep Learning)
For every image, we compute a 512-dimensional vector using **FashionCLIP**, a model fine-tuned for fashion imagery.
- **Visual Embeddings**: Unlike generic models (ResNet), FashionCLIP understands attributes like "sleeve length", "texture", and "style context".
- **Vector Database**: We use **FAISS (Facebook AI Similarity Search)** to store and index these vectors. FAISS allows for lightning-fast "Nearest Neighbor" searches, scaling easily to millions of items.

### B. User Profiling
- As the user swipes **Right (Like)**, we aggregate the vectors of liked items to build a `User Profile Vector`.
- As the user swipes **Left (Dislike)**, we subtract a fraction of that vector, refining the preference.

### C. Matching Logic
1.  **The Complete Look**: Since we don't have a generative GAN for outfits, we use a template-based builder. We pick the highest-scored "Top" and find matching "Bottoms" and "Shoes" that are visually compatible (complementary vectors).
2.  **Match Your Vibe**: We take the user's favorite item and perform a K-Nearest Neighbors (KNN) search in the vector space to find visually similar items.

## 4. Data Pipeline
1.  **Source**: Kaggle `agrigorev/clothing-dataset-full`.
2.  **Ingestion**: 
    - `download_dataset.py`: Fetches raw images and `images.csv` metadata.
    - `mock_ingest.py`: Normalizes metadata, infers "Style" (e.g., Sneakers -> Streetwear, Blazers -> Chic), and populates SQLite.
    - `fashion_clip_ingest.py`: Computes visuals vectors for all items.

## 5. Scalability & Performance
- **1000+ Items**: The current FAISS architecture handles the dataset with <20ms query time.
- **Future Scale**: FAISS is industry-standard and can scale to billions of vectors using quantization.
- **Stable AI**: We optimized the model inference to run efficiently on CPU, ensuring compatibility with standard cloud instances.

## 6. Assumptions
- **User Cold Start**: We show a random mix of popular categories to initialize the profile.
- **Gender**: We support "Men", "Women", and "Unisex". Unisex items (bags, hats) are shown to everyone.

## 7. Future Improvements
If I had more time, I would:
1.  **CLIP Model**: Re-integrate OpenAI's CLIP model (once hardware constraints are lifted) for true text-to-image understanding (e.g., "Find me a vintage floral dress").
2.  **User Accounts**: Move from `user_id` query params to JWT Authentication.
3.  **Cloud Deployment**: Dockerize the app and deploy to AWS Lambda + RDS.
