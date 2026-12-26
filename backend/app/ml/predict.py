from pathlib import Path
import joblib
from app.ml.features import extract_features
from app.core.config import RISK_THRESHOLD
MODEL=Path(__file__).resolve().parents[3]/'models'/'tracker_rf.joblib'
_model=None

def _fallback_prediction(domain, features):
    """Return a transparent advisory score when no trained artifact is present."""
    length, labels, entropy, digit_ratio, _, _, tracker_hint, _ = features
    score = 0.12
    if tracker_hint:
        score += 0.70
    if length > 30:
        score += 0.06
    if labels > 3:
        score += 0.05
    if digit_ratio > 0.15:
        score += 0.04
    if entropy > 3.5:
        score += 0.03
    score = min(score, 0.95)
    suspicious = score >= RISK_THRESHOLD
    return {
        "domain": domain,
        "risk_score": round(score, 4),
        "classification": "suspicious" if suspicious else "likely_legitimate",
        "recommended_action": "administrator_review" if suspicious else "allow_pending_rules",
        "features": features,
        "model_version": "heuristic-fallback-v1",
        "model_source": "transparent heuristic fallback",
    }

def predict(domain):
    global _model
    features=extract_features(domain)
    if _model is None:
        if not MODEL.exists(): return _fallback_prediction(domain, features)
        _model=joblib.load(MODEL)
    score=float(_model.predict_proba([features])[0][1])
    return {"domain":domain,"risk_score":round(score,4),"classification":"suspicious" if score>=RISK_THRESHOLD else "likely_legitimate","recommended_action":"administrator_review" if score>=RISK_THRESHOLD else "allow_pending_rules","features":features,"model_version":"rf-demo-v1","model_source":"trained Random Forest"}

def model_metadata():
    return {
        "model": "RandomForest" if MODEL.exists() else "Heuristic fallback",
        "version": "rf-demo-v1" if MODEL.exists() else "heuristic-fallback-v1",
        "model_available": MODEL.exists(),
        "fallback_available": True,
        "training_data": "synthetic educational dataset",
        "automatic_blocking": False,
    }
