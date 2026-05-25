from datetime import datetime, timezone
import json

import joblib
import pandas as pd
from sklearn.metrics import accuracy_score, precision_recall_fscore_support
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

from app.services.bug_prediction.features import FEATURE_COLUMNS
from app.services.bug_prediction.model_store import MODEL_DIR, MODEL_PATH, METADATA_PATH


def train_and_store_bug_prediction_model(csv_path: str):
    df = pd.read_csv(csv_path)

    missing = set(FEATURE_COLUMNS + ["buggy"]) - set(df.columns)
    if missing:
        raise ValueError(f"Missing columns in CSV: {sorted(missing)}")

    df = df.dropna(subset=FEATURE_COLUMNS + ["buggy"])

    X = df[FEATURE_COLUMNS]
    y = df["buggy"].astype(int)

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        stratify=y,
        random_state=42,
    )

    model = DecisionTreeClassifier(
        criterion="gini",
        max_depth=5,
        class_weight="balanced",
        random_state=42,
    )

    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)

    precision, recall, f1, _ = precision_recall_fscore_support(
        y_test,
        y_pred,
        average="binary",
        zero_division=0,
    )

    metadata = {
        "algorithm": "decision_tree",
        "feature_columns": FEATURE_COLUMNS,
        "metrics": {
            "accuracy": float(accuracy_score(y_test, y_pred)),
            "precision": float(precision),
            "recall": float(recall),
            "f1": float(f1),
            "training_rows": int(len(df)),
            "test_rows": int(len(X_test)),
        },
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    joblib.dump(model, MODEL_PATH)

    METADATA_PATH.write_text(
        json.dumps(metadata, indent=2),
        encoding="utf-8",
    )

    return {
        "model_path": str(MODEL_PATH),
        "metadata_path": str(METADATA_PATH),
        "metrics": metadata["metrics"],
    }