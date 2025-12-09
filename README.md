# Style Quiz App - Visual AI Fashion

## 🏠 Overview
A smart fashion recommendation app that learns your style through a "Tinder-like" swipe interface. It uses **Computer Vision (Visual Vectors)** to analyze the color and texture of clothing, recommending outfits that match your exact "vibe".

**Features:**
- **Swipe to Style**: Fun, interactive swipe card interface.
- **Visual Intelligence**: Recommendations based on visual similarity, not just text tags.
- **Smart Catalog**: 1000+ real fashion items (from Kaggle) with auto-inferred styles (Chic, Streetwear, etc.).
- **True Color Intelligence**: Uses an **HSV-based Algorithm** to extract true colors (e.g., "Navy", "Maroon") from image pixels, ensuring recommendations match your preferred palette.
- **Dynamic Explanations**: Tells you *why* an item was picked (e.g., "Matches vibe of Blue Shirt").

---

## 🚀 Setup & Run

### Prerequisites
- Python 3.9+
- Node.js & npm
- Repo cloned locally

### 1. Backend Setup
The backend powers the AI, Database, and API.

1.  Navigate to the project root:
    ```bash
    cd QuizApp
    ```
2.  Install Python dependencies:
    ```bash
    pip3 install -r backend/requirements.txt
    ```
3.  **Run the One-Click Setup**:
    This script downloads data, extracts colors, builds the DB, and generates AI vectors.
    ```bash
    ./backend/setup.sh
    ```
    *(Or run the individual python commands manually if preferred)*
4.  **Start the Server**:
    ```bash
    python3 -m uvicorn backend.main:app --reload --port 5000
    ```
    *The API will be live at `http://127.0.0.1:8000`*

### 2. Mobile App Setup
The frontend is a beautifully designed Expo React Native app.

1.  Open a new terminal tab and navigate to `mobile-app`:
    ```bash
    cd mobile-app
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  **Start the App**:
    ```bash
    npm run web
    ```
    *or*
    ```bash
    npx expo start
    ```
    (Press `w` in the terminal to open in Web Browser, or scanning the QR code with the Expo Go app on your phone).

---

## 🧠 Documentation & Architecture
- **[FINAL_REPORT.md](FINAL_REPORT.md)**: **Read this first!** A comprehensive journey report covering our methodology, challenges, and technical decisions. (The "Final PDF" content).
- **[DESIGN_DOC.md](DESIGN_DOC.md)**: Deep dive into the "Visual Vibes" algorithm, architectural decisions, and ML implementation details.

### How It Works
1.  **Ingest**: We ingest 1000 real images from the Kaggle Fashion Dataset.
2.  **Vectorize**: We use OpenCV to extract a 512-dim "Visual Vector" representing color and texture.
3.  **Swipe**: User likes/dislikes build a preference profile.
4.  **Recommend**:
    - **KNN Search**: Finds nearest neighbors in vector space.
    - **Template Matching**: Builds outfits (Top + Bottom + Shoe).

---

## 🛠 Tech Stack
- **Frontend**: React Native (Expo), Reanimated, Gesture Handler.
- **Backend**: FastAPI (Python), SQLAlchemy, SQLite.
- **AI/ML**: NumPy, OpenCV (Visual Features), Scikit-Learn.
