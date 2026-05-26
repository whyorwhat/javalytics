from pathlib import Path
import json
import joblib


MODEL_DIR = Path(__file__).resolve().parents[2] / "ml_models"
MODEL_PATH = MODEL_DIR / "bug_prediction_decision_tree.joblib"
METADATA_PATH = MODEL_DIR / "bug_prediction_decision_tree.metadata.json"

_cached_model = None
_cached_feature_columns = None


def load_bug_prediction_model():
    global _cached_model, _cached_feature_columns

    if _cached_model is not None:
        return _cached_model, _cached_feature_columns

    if not MODEL_PATH.exists():
        raise RuntimeError(f"Bug prediction model file not found: {MODEL_PATH}")

    if not METADATA_PATH.exists():
        raise RuntimeError(f"Bug prediction metadata file not found: {METADATA_PATH}")

    metadata = json.loads(METADATA_PATH.read_text())

    _cached_model = joblib.load(MODEL_PATH)
    _cached_feature_columns = metadata["feature_columns"]

    return _cached_model, _cached_feature_columns