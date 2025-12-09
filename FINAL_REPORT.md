# Final Report: StyleSwipe - Visual Style Discovery App

## 1. Executive Summary
**StyleSwipe** is a mobile-first fashion discovery application that reimagines the shopping experience. Instead of traditional search filters, it uses a "swipe-right" interface (popularized by dating apps) to learn a user's aesthetic preferences in real-time.

This project was built as an SDE Exercise to demonstrate expertise in **React Native**, **Modern Frontend Architecture**, **Python Backends**, and **Creative AI integration**. The result is a polished, "Elite" feeling application that works seamlessly on both mobile (iOS/Android) and Web.

---

## 2. Methodology & Development Journey

Our development process followed a rigorous **Agentic Workflow**, breaking down complex requirements into iterative cycles of **Planning**, **Execution**, and **Verification**.

### Phase 1: Foundation & Architecture
We started by establishing a **Hybrid Architecture**:
- **Mobile Frontend**: React Native (via Expo) for cross-platform compatibility.
- **Backend API**: FastAPI (Python) for high-performance data serving and ML logic.
- **Database**: SQLite for a self-contained, easy-to-deploy relational data store.

### Phase 2: The TypeScript Migration
One of the most significant technical leaps was the **migration to TypeScript**.
- **Challenge**: The codebase started in JavaScript, leading to loose typing and potential runtime errors.
- **Solution**: We systematically converted the codebase to TypeScript (`.tsx`), adding strict interfaces for `Product`, `Outfit`, and `API Responses`. This eliminated a class of bugs related to undefined props and ensured refactoring confidence.

### Phase 3: "Elite" UI/UX Polish
A key requirement was a "Premium/Elite" aesthetic.
- **Styling Engine**: We adopted **NativeWind (Tailwind CSS)**. This allowed us to write rapid, utility-first styles while maintaining the performance of native stylesheets.
- **Visuals**: We implemented "Glassmorphism" (blur effects), high-quality image cards, and smooth micro-animations using `react-native-reanimated`.
- **Interaction**: The `react-native-gesture-handler` was fine-tuned to make the swiping action feel physical and responsive (60fps).

### Phase 4: Validating the Data
We upgraded the data pipeline to support **Explicit Metadata**.
- Instead of relying on vague tags, we engineered a schema that enforces specific attributes: `Gender` (Men/Women/Unisex), `Color` (extracted via HSV algorithms), and `Style` (Streetwear, Chic, Formal).
- This ensured that "Complete the Look" recommendations were logical (e.g., not pairing brown shoes with a black tuxedo).

---

## 3. Technical Decisions

### Frontend: Expo & NativeWind
We chose **Expo** to accelerate the development loop, allowing us to test on Web and Physical Devices simultaneously. **NativeWind** was chosen over `StyleSheet.create` because it unifies the web and mobile styling syntax, making the codebase cleaner and more declarative.

### Backend: FastAPI & SQLite
**FastAPI** provides automatic Swagger documentation and async capabilities, which is crucial for handling multiple image requests. **SQLite** was chosen for its zero-configuration deployment, making the app easy to ship and run locally without setting up a heavy Postgres server.

### The Recommendation Engine
The core "Visual Vibes" engine is **Content-Based**.
1.  **Vectorization**: Images are analyzed for color and texture.
2.  **User Profile**: A weighted vector is updated with every swipe.
3.  **Matching**: We use Cosine Similarity to find items that mathematically match the user's current "vibe vector."

---

## 4. Challenges & Solutions

| Challenge | Solution |
| :--- | :--- |
| **Babel/Expo Conflicts** | During the NativeWind setup, we faced `babel-preset-expo` conflicts. We resolved this by carefully aligning peer dependencies and clearing the Metro bundler cache. |
| **Performance** | Rendering large lists of images caused stutter. We implemented `FlashList` (or optimized FlatList) and aggressive caching to keep scrolling smooth. |
| **Data Consistency** | The raw dataset had missing fields. We wrote a `mock_ingest.py` script to normalize data and infer missing attributes before they reached the app. |

---

## 5. Key Features
- **Smart Swiping**: Learn your style in seconds.
- **"Complete the Look"**: Automatically generates full outfits (Top + Bottom + Shoes) based on your liked item.
- **Explicit Filtering**: Toggle between Men, Women, or Both.
- **Visual Explanations**: The UI explains *why* you are seeing an item (e.g., "Matches your love for Red").
- **Dark/Light Mode**: Fully responsive design that adapts to system preferences.

---

## 6. Conclusion
The StyleSwipe app stands as a robust example of modern mobile development. It successfully marries a complex backend recommendation algorithm with a buttery-smooth, type-safe frontend. The architecture is modular and ready for future scaling to cloud-native environments.
