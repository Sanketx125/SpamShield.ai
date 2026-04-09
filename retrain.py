import pandas as pd
import pickle
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from backend.classifier import SpamClassifier

# load existing logic for preprocess to ensure consistency
print("Loading data...")
df = pd.read_csv('spam.csv', encoding='latin-1')

# The dataset usually has v1=label, v2=text
# Encode labels
df['target'] = df['v1'].map({'ham':0, 'spam':1})

print("Preprocessing texts (this may take a minute)...")
cls = SpamClassifier('model.pkl', 'vectorizer.pkl')  # Will just use it for .preprocess() method instance
df['transformed_text'] = df['v2'].apply(cls.preprocess)

print("Vectorizing...")
tfidf = TfidfVectorizer(max_features=3000)
X = tfidf.fit_transform(df['transformed_text']).toarray()
y = df['target'].values

print("Training MultinomialNB...")
model = MultinomialNB()
model.fit(X, y)

print("Saving fresh models...")
with open('vectorizer.pkl', 'wb') as f:
    pickle.dump(tfidf, f)
with open('model.pkl', 'wb') as f:
    pickle.dump(model, f)

print("Retraining completed successfully! Models updated.")
