import numpy as np
import pickle
import os
try:
    import faiss
except ImportError:
    faiss = None
    print("FAISS not found, falling back to Numpy.")

class VectorStore:
    def __init__(self, index_path="backend/index.faiss", meta_path="backend/index_meta.pkl"):
        self.index_path = index_path
        self.meta_path = meta_path
        self.dimension = 512 # FashionCLIP dimension
        self.index = None
        self.metadata = [] # List of dicts matching index position: [{"id": 1, "category": "top"}, ...]
        self.vectors = [] # For Numpy fallback
        
        self.load_index()

    def load_index(self):
        if os.path.exists(self.meta_path):
             with open(self.meta_path, 'rb') as f:
                self.metadata = pickle.load(f)
        else:
             self.metadata = []

        if faiss and os.path.exists(self.index_path):
            self.index = faiss.read_index(self.index_path)
        elif not faiss and os.path.exists(self.index_path + ".npy"):
             # Load numpy vectors if fallback was used
             self.vectors = list(np.load(self.index_path + ".npy"))
             # Create dummy faiss-like index? No, handle in methods.
        else:
            if faiss:
                self.index = faiss.IndexFlatIP(self.dimension)
            else:
                self.vectors = []

    def save_index(self):
        if faiss and self.index:
            faiss.write_index(self.index, self.index_path)
        else:
            # Save as numpy
            np.save(self.index_path + ".npy", np.array(self.vectors))
            
        with open(self.meta_path, 'wb') as f:
            pickle.dump(self.metadata, f)

    def add_item(self, item_id: int, vector: np.ndarray, category: str):
        # Normalize vector for Cosine Similarity
        vec = vector.reshape(1, -1).astype('float32')
        if faiss:
            faiss.normalize_L2(vec)
            self.index.add(vec)
        else:
            # Manual normalization
            norm = np.linalg.norm(vec)
            if norm > 0:
                vec = vec / norm
            self.vectors.append(vec[0])
            
        self.metadata.append({"id": item_id, "category": category})
        self.save_index()

    def search(self, query_vector: np.ndarray, k=10, category=None, exclude_ids=set()):
        """
        Search for items similar to query_vector.
        """
        # Normalize query
        q = query_vector.reshape(1, -1).astype('float32')
        
        if faiss and self.index:
            faiss.normalize_L2(q)
            # We might need to fetch more to filter
            k_fetch = k * 10 # Fetch more to account for filters
            if k_fetch > self.index.ntotal:
                 k_fetch = self.index.ntotal
                 
            if k_fetch == 0: return []
            
            D, I = self.index.search(q, k_fetch)
            dists = D[0]
            indices = I[0]
        else:
            # Numpy Fallback
            if not self.vectors: return []
            
            # Normalize q
            norm = np.linalg.norm(q)
            if norm > 0: q = q / norm
            
            # Matrix multiplication (Cosine Sim if normalized)
            # self.vectors is list of (512,)
            matrix = np.array(self.vectors)
            scores = np.dot(matrix, q.T).flatten()
            
            # Top K similar to FAISS output
            indices = np.argsort(scores)[::-1]
            dists = scores[indices]
            
            # Limit to plausible k_fetch
            k_fetch = min(len(indices), k * 10)
            indices = indices[:k_fetch]
            dists = dists[:k_fetch]
        
        results = []
        for dist, idx in zip(dists, indices):
            if idx == -1: continue
            if idx >= len(self.metadata): continue # Safety
            
            meta = self.metadata[idx]
            if meta["id"] in exclude_ids:
                continue
            if category and meta["category"] != category:
                continue
                
            results.append({
                "id": meta["id"],
                "score": float(dist)
            })
            
            if len(results) >= k:
                break
                
        return results

    def get_vector_by_id(self, item_id: int):
        """Find vector for item_id"""
        for idx, meta in enumerate(self.metadata):
             if meta["id"] == item_id:
                 if faiss and self.index:
                     try:
                         # reconstruct assumes IndexFlat (or similar)
                         return self.index.reconstruct(idx)
                     except:
                         # Some indices don't support reconstruct
                         return None
                 else:
                     if idx < len(self.vectors):
                         return self.vectors[idx]
        return None

# Singleton instance
store = VectorStore()
