# SpamShield.ai 🛡️

A state-of-the-art URL/Email/SMS Spam Detection System. Completely rebuilt with a modern **FastAPI** backend and a beautiful **Glassmorphism Frontend** single-page application.

## 🌟 Features
- **Instant Spam Classification**: Predict if an SMS or Email is spam using advanced Machine Learning (TfidfVectorizer + MultinomialNB).
- **Batch Processing**: Need to classify dozens of messages at once? Paste them into the Batch UI and get instant predictions.
- **Session History & Statistics**: Track your prediction history and view a dynamic spam rate donut chart right on the dashboard.
- **High-Performance Architecture**: Powered by FastAPI, handling complex NLTK preprocessing steps blazingly fast.
- **Premium UI/UX**: Dark mode Glassmorphism design with butter-smooth animations and responsive layout.

## 🚀 Getting Started
<img width="1600" height="788" alt="image" src="https://github.com/user-attachments/assets/3f96e803-1e4b-4d7e-a4e5-0faa9eac8d5a" />
---
<img width="1480" height="1025" alt="image" src="https://github.com/user-attachments/assets/bac89081-f312-43e6-ad53-6a397be7e22b" />
---
<img width="1600" height="818" alt="image" src="https://github.com/user-attachments/assets/152fa638-608d-4310-862e-4db7df76a0a0" />


### 1. Clone the repository
```bash
git clone https://github.com/Sanketx125/SpamShield.ai.git
cd SpamShield.ai
```

### 2. Run the application (Windows)
The easiest way to start the application is using the provided `run.bat` file.
```cmd
.\run.bat
```
Alternatively, if you already have the environment set up:
```cmd
python start.py
```

### 3. Usage
- Go to `http://localhost:8000` in your web browser.
- Paste any suspicious message into the text box and click **Analyze Message!**

## 🧩 Project Structure
- `backend/` - FastAPI routes (`main.py`) and the NLP processing engine (`classifier.py`)
- `frontend/` - HTML, CSS (static files), and Vue/Vanilla JS app (`index.html`, `app.js`)
- `model.pkl` & `vectorizer.pkl` - Pre-trained scikit-learn models
- `retrain.py` - Script to re-train and dump models directly from the dataset
- `spam.csv` - The core dataset used for training
- `start.py` & `run.bat` - Application launchers

## 🛠️ Built With
- **Python 3**
- **FastAPI** + **Uvicorn**
- **Scikit-Learn** & **NLTK**
- **HTML5/CSS3/Vanilla JS**
