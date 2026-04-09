"""
SMS/Email Spam Classifier - Core ML Engine
Handles model loading, text preprocessing, and prediction.
"""

import os
import pickle
import string
import nltk
from nltk.corpus import stopwords
from nltk.stem.porter import PorterStemmer

# Ensure NLTK data is downloaded
NLTK_DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'nltk_data')
os.makedirs(NLTK_DATA_DIR, exist_ok=True)
nltk.data.path.insert(0, NLTK_DATA_DIR)

def ensure_nltk_data():
    """Download required NLTK data if not present."""
    for resource in ['punkt', 'stopwords', 'punkt_tab']:
        try:
            nltk.data.find(f'tokenizers/{resource}' if 'punkt' in resource else f'corpora/{resource}')
        except LookupError:
            nltk.download(resource, download_dir=NLTK_DATA_DIR, quiet=True)

ensure_nltk_data()


class SpamClassifier:
    """Encapsulates the spam classification pipeline."""

    def __init__(self, model_path: str, vectorizer_path: str):
        """
        Initialize the classifier with pre-trained model and vectorizer.
        
        Args:
            model_path: Path to the pickled sklearn model.
            vectorizer_path: Path to the pickled TF-IDF vectorizer.
        """
        self.stemmer = PorterStemmer()
        self._stop_words = set(stopwords.words('english'))

        with open(model_path, 'rb') as f:
            self.model = pickle.load(f)
        with open(vectorizer_path, 'rb') as f:
            self.vectorizer = pickle.load(f)

    def preprocess(self, text: str) -> str:
        """
        Transform raw text through the NLP pipeline:
        lowercase → tokenize → filter alnum → remove stopwords → stem.
        
        Args:
            text: Raw input message string.
            
        Returns:
            Preprocessed, stemmed text string.
        """
        text = text.lower()
        tokens = nltk.word_tokenize(text)

        # Keep only alphanumeric tokens
        tokens = [t for t in tokens if t.isalnum()]

        # Remove stopwords and punctuation
        tokens = [t for t in tokens if t not in self._stop_words and t not in string.punctuation]

        # Apply stemming
        tokens = [self.stemmer.stem(t) for t in tokens]

        return " ".join(tokens)

    def predict(self, message: str) -> dict:
        """
        Run the full prediction pipeline on a message.
        
        Args:
            message: Raw SMS/Email text to classify.
            
        Returns:
            Dictionary with prediction result, label, and confidence score.
        """
        if not message or not message.strip():
            return {
                "label": "unknown",
                "is_spam": False,
                "confidence": 0.0,
                "preprocessed_text": "",
                "original_text": message or ""
            }

        preprocessed = self.preprocess(message)
        vector = self.vectorizer.transform([preprocessed])

        prediction = self.model.predict(vector)[0]
        is_spam = bool(prediction == 1)

        # Get probability scores if the model supports it
        confidence = 0.0
        try:
            probabilities = self.model.predict_proba(vector)[0]
            confidence = float(probabilities[1] if is_spam else probabilities[0])
        except AttributeError:
            confidence = 1.0  # Model doesn't support predict_proba

        return {
            "label": "spam" if is_spam else "ham",
            "is_spam": is_spam,
            "confidence": round(confidence * 100, 2),
            "preprocessed_text": preprocessed,
            "original_text": message
        }
