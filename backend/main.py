"""
SMS/Email Spam Classifier - FastAPI Backend
Serves ML model predictions via REST API with history and statistics.
"""

import os
import sys
import importlib.util
import time
from datetime import datetime
from typing import List, Optional
from collections import deque

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, field_validator

# Robustly import classifier regardless of how uvicorn loads this module
_BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
_classifier_path = os.path.join(_BACKEND_DIR, 'classifier.py')
_spec = importlib.util.spec_from_file_location('classifier', _classifier_path)
_classifier_module = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_classifier_module)
SpamClassifier = _classifier_module.SpamClassifier

# ── paths ────────────────────────────────────────────────────────────────────
BASE_DIR   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, 'model.pkl')
VECT_PATH  = os.path.join(BASE_DIR, 'vectorizer.pkl')
STATIC_DIR = os.path.join(BASE_DIR, 'frontend', 'static')
INDEX_HTML = os.path.join(BASE_DIR, 'frontend', 'index.html')

# ── bootstrap ────────────────────────────────────────────────────────────────
classifier = SpamClassifier(MODEL_PATH, VECT_PATH)

app = FastAPI(
    title="SpamShield API",
    description="ML-powered SMS/Email Spam Classifier",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount frontend static assets
if os.path.isdir(STATIC_DIR):
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

# ── in-memory history (last 100 predictions) ─────────────────────────────────
history: deque = deque(maxlen=100)
server_start_time = time.time()
total_requests = 0


# ── schemas ──────────────────────────────────────────────────────────────────
class ClassifyRequest(BaseModel):
    message: str

    @field_validator("message")
    @classmethod
    def message_must_not_be_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Message cannot be empty")
        if len(v) > 5000:
            raise ValueError("Message exceeds 5000 character limit")
        return v


class ClassifyResponse(BaseModel):
    label: str
    is_spam: bool
    confidence: float
    preprocessed_text: str
    original_text: str
    timestamp: str


class HistoryItem(ClassifyResponse):
    id: int


class StatsResponse(BaseModel):
    total_predictions: int
    spam_count: int
    ham_count: int
    spam_rate: float
    uptime_seconds: float
    recent_count: int


class BatchRequest(BaseModel):
    messages: List[str]

    @field_validator("messages")
    @classmethod
    def validate_batch(cls, v: List[str]) -> List[str]:
        if not v:
            raise ValueError("Messages list cannot be empty")
        if len(v) > 50:
            raise ValueError("Batch size cannot exceed 50 messages")
        return v


# ── routes ───────────────────────────────────────────────────────────────────

@app.get("/", include_in_schema=False)
async def serve_frontend():
    """Serve the frontend SPA."""
    if os.path.isfile(INDEX_HTML):
        return FileResponse(INDEX_HTML)
    return {"message": "SpamShield API v2.0 — frontend not found, use /docs"}


@app.get("/api/health")
async def health():
    """Health check endpoint."""
    return {
        "status": "ok",
        "version": "2.0.0",
        "uptime_seconds": round(time.time() - server_start_time, 2),
    }


@app.post("/api/classify", response_model=ClassifyResponse)
async def classify(body: ClassifyRequest):
    """
    Classify a single SMS/Email message as spam or legitimate.
    Returns label, confidence score, and preprocessed text.
    """
    global total_requests

    try:
        result = classifier.predict(body.message)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {exc}")

    timestamp = datetime.utcnow().isoformat() + "Z"
    total_requests += 1

    item = {
        **result,
        "timestamp": timestamp,
        "id": total_requests,
    }
    history.append(item)

    return ClassifyResponse(**result, timestamp=timestamp)


@app.post("/api/classify/batch")
async def classify_batch(body: BatchRequest):
    """Classify multiple messages at once (max 50)."""
    global total_requests

    results = []
    timestamp = datetime.utcnow().isoformat() + "Z"

    for msg in body.messages:
        try:
            result = classifier.predict(msg)
        except Exception:
            result = {
                "label": "error",
                "is_spam": False,
                "confidence": 0.0,
                "preprocessed_text": "",
                "original_text": msg,
            }

        total_requests += 1
        item = {**result, "timestamp": timestamp, "id": total_requests}
        history.append(item)
        results.append({**result, "timestamp": timestamp})

    return {"results": results, "count": len(results)}


@app.get("/api/history", response_model=List[HistoryItem])
async def get_history(limit: int = 20):
    """Return the last N predictions (default 20, max 100)."""
    limit = min(limit, 100)
    items = list(history)[-limit:][::-1]
    return items


@app.delete("/api/history")
async def clear_history():
    """Clear prediction history."""
    history.clear()
    return {"message": "History cleared"}


@app.get("/api/stats", response_model=StatsResponse)
async def get_stats():
    """Return aggregate statistics for all predictions made this session."""
    all_items = list(history)
    spam_count = sum(1 for x in all_items if x["is_spam"])
    ham_count  = len(all_items) - spam_count
    spam_rate  = round((spam_count / len(all_items) * 100), 2) if all_items else 0.0

    return StatsResponse(
        total_predictions=total_requests,
        spam_count=spam_count,
        ham_count=ham_count,
        spam_rate=spam_rate,
        uptime_seconds=round(time.time() - server_start_time, 2),
        recent_count=len(all_items),
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
