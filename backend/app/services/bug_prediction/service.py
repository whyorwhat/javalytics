from pathlib import Path
import pandas as pd
from app.services.bug_prediction.features import extract_bug_feature_vector
from app.services.bug_prediction.model_store import load_bug_prediction_model


def predict_bug_predictions(java_files: list[Path]) -> dict[str, dict]:
    model, feature_columns = load_bug_prediction_model()

    rows = []

    for java_file in java_files:
        features = extract_bug_feature_vector(java_file)
        if features:
            rows.append(features)

    if not rows:
        return {}

    X = pd.DataFrame(rows)

    for column in feature_columns:
        if column not in X.columns:
            X[column] = 0

    X = X[feature_columns]

    labels = model.predict(X)

    if hasattr(model, "predict_proba"):
        probabilities = model.predict_proba(X)[:, 1]
    else:
        probabilities = labels

    return {
        row["class_name"]: {
            "bug_probability": round(float(probability), 4),
            "is_buggy_prediction": bool(label),
        }
        for row, probability, label in zip(rows, probabilities, labels)
    }