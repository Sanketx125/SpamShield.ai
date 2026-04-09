import pickle

def test_models():
    try:
        vect = pickle.load(open('vectorizer.pkl', 'rb'))
        model = pickle.load(open('model.pkl', 'rb'))
        
        print("Vectorizer type:", type(vect))
        print("Model type:", type(model))
        
        test_text = "Congratulations you won a free trip!"
        
        try:
            vectorized = vect.transform([test_text])
            print("Vectorized shape:", vectorized.shape)
            
            prediction = model.predict(vectorized)
            print("Prediction:", prediction)
        except Exception as e:
            print("Error during execution:", str(e))
            
    except Exception as e:
        print("Error loading:", str(e))

if __name__ == "__main__":
    test_models()
