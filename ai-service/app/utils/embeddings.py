from sentence_transformers import SentenceTransformer
from app.core.config import settings
import numpy as np
from typing import List, Optional
import faiss
import logging

logger = logging.getLogger(__name__)

class EmbeddingsService:
    """Service for generating and managing embeddings for semantic search"""
    
    def __init__(self):
        self.model = None
        self.index = None
        self._initialize_model()
    
    def _initialize_model(self):
        """Initialize the sentence transformer model"""
        try:
            self.model = SentenceTransformer(settings.EMBEDDING_MODEL)
        except Exception as e:
            logger.error(f"Error initializing embedding model: {str(e)}")
            raise
    
    def generate_embedding(self, text: str) -> List[float]:
        """Generate embedding for a single text"""
        try:
            embedding = self.model.encode(text, convert_to_tensor=False)
            return embedding.tolist()
        except Exception as e:
            logger.error(f"Error generating embedding: {str(e)}")
            return []
    
    def generate_embeddings_batch(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for multiple texts"""
        try:
            embeddings = self.model.encode(texts, convert_to_tensor=False)
            return [emb.tolist() for emb in embeddings]
        except Exception as e:
            logger.error(f"Error generating batch embeddings: {str(e)}")
            return []
    
    def create_faiss_index(self, embeddings: List[List[float]]) -> faiss.Index:
        """Create a FAISS index from embeddings"""
        try:
            dimension = len(embeddings[0])
            embeddings_array = np.array(embeddings).astype('float32')
            
            # Use IndexFlatL2 for exact search (good for smaller datasets)
            index = faiss.IndexFlatL2(dimension)
            index.add(embeddings_array)
            
            return index
        except Exception as e:
            logger.error(f"Error creating FAISS index: {str(e)}")
            return None
    
    def search_similar(
        self, 
        query_embedding: List[float], 
        index: faiss.Index, 
        k: int = 10
    ) -> tuple[List[float], List[int]]:
        """
        Search for k most similar embeddings
        Returns: (distances, indices)
        """
        try:
            query_array = np.array([query_embedding]).astype('float32')
            distances, indices = index.search(query_array, k)
            return distances[0].tolist(), indices[0].tolist()
        except Exception as e:
            logger.error(f"Error searching similar embeddings: {str(e)}")
            return [], []
    
    def calculate_cosine_similarity(
        self, 
        embedding1: List[float], 
        embedding2: List[float]
    ) -> float:
        """Calculate cosine similarity between two embeddings"""
        try:
            vec1 = np.array(embedding1)
            vec2 = np.array(embedding2)
            
            # Cosine similarity
            similarity = np.dot(vec1, vec2) / (np.linalg.norm(vec1) * np.linalg.norm(vec2))
            return float(similarity)
        except Exception as e:
            logger.error(f"Error calculating cosine similarity: {str(e)}")
            return 0.0

# Global instance
embeddings_service = EmbeddingsService()
