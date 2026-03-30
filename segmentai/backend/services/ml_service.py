import pandas as pd
import numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score
import json
import time
import io
from typing import Tuple, Dict, Any


SEGMENT_NAMES = {
    0: {"name": "Premium Loyalists", "color": "#6366f1", "icon": "👑"},
    1: {"name": "Growth Potential", "color": "#22d3ee", "icon": "🚀"},
    2: {"name": "Budget Conscious", "color": "#f59e0b", "icon": "💡"},
    3: {"name": "High Spenders", "color": "#10b981", "icon": "💎"},
    4: {"name": "At-Risk Customers", "color": "#ef4444", "icon": "⚠️"},
}

MARKETING_STRATEGIES = {
    0: "Exclusive VIP programs, early access, personalized offers",
    1: "Targeted upsell campaigns, loyalty rewards, engagement nudges",
    2: "Flash sales, bundles, discount-first messaging",
    3: "Premium product showcases, referral programs",
    4: "Win-back campaigns, re-engagement emails, special discounts",
}


def detect_numeric_columns(df: pd.DataFrame) -> list:
    """Auto-detect numeric columns suitable for clustering."""
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    # Prefer columns with these keywords
    preferred = ['age', 'income', 'spend', 'score', 'salary', 'amount', 'purchase', 'frequency', 'recency', 'monetary']
    preferred_found = [c for c in numeric_cols if any(p in c.lower() for p in preferred)]
    return preferred_found if len(preferred_found) >= 2 else numeric_cols


def find_optimal_k(X_scaled: np.ndarray, max_k: int = 8) -> Tuple[int, list]:
    """Find optimal K using elbow method + silhouette score."""
    inertias = []
    sil_scores = []
    k_range = range(2, min(max_k + 1, len(X_scaled)))

    for k in k_range:
        km = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = km.fit_predict(X_scaled)
        inertias.append(km.inertia_)
        sil_scores.append(silhouette_score(X_scaled, labels))

    # Find elbow using second derivative
    if len(inertias) >= 3:
        diffs = np.diff(inertias)
        diffs2 = np.diff(diffs)
        elbow_idx = np.argmax(diffs2) + 2  # +2 because we start at k=2 and lose 2 from double diff
        optimal_k = list(k_range)[min(elbow_idx, len(k_range) - 1)]
    else:
        # Use best silhouette
        optimal_k = list(k_range)[np.argmax(sil_scores)]

    elbow_data = [
        {"k": k, "inertia": round(inertias[i], 2), "silhouette": round(sil_scores[i], 4)}
        for i, k in enumerate(k_range)
    ]
    return optimal_k, elbow_data


def run_segmentation(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """Main ML pipeline: read CSV → cluster → PCA → return results."""
    start = time.time()

    # Read CSV
    df = pd.read_csv(io.BytesIO(file_bytes))
    df.columns = [c.strip() for c in df.columns]
    total_customers = len(df)

    if total_customers < 5:
        raise ValueError("CSV must have at least 5 rows for clustering.")

    # Select features
    numeric_cols = detect_numeric_columns(df)
    if len(numeric_cols) < 2:
        raise ValueError("CSV must have at least 2 numeric columns for segmentation.")

    X = df[numeric_cols].fillna(df[numeric_cols].median())

    # Scale
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Find optimal K
    max_k = min(8, total_customers // 5)
    optimal_k, elbow_data = find_optimal_k(X_scaled, max_k)

    # Final clustering
    km = KMeans(n_clusters=optimal_k, random_state=42, n_init=10)
    labels = km.fit_predict(X_scaled)
    sil = silhouette_score(X_scaled, labels)
    inertia = km.inertia_

    # PCA for visualization (2D)
    n_components = min(2, X_scaled.shape[1])
    pca = PCA(n_components=n_components)
    X_pca = pca.fit_transform(X_scaled)

    pca_points = []
    for i in range(len(X_pca)):
        point = {"x": round(float(X_pca[i, 0]), 4), "cluster": int(labels[i])}
        if n_components == 2:
            point["y"] = round(float(X_pca[i, 1]), 4)
        else:
            point["y"] = 0.0
        pca_points.append(point)

    # Build segment summaries
    df["_cluster"] = labels
    segments = []
    for k in range(optimal_k):
        mask = labels == k
        cluster_data = X[mask]
        count = int(mask.sum())
        pct = round(count / total_customers * 100, 1)
        meta = SEGMENT_NAMES.get(k, {"name": f"Segment {k+1}", "color": "#8b5cf6", "icon": "📊"})
        
        # Feature means for this cluster
        means = cluster_data.mean().round(2).to_dict()

        segments.append({
            "id": k,
            "name": meta["name"],
            "color": meta["color"],
            "icon": meta["icon"],
            "count": count,
            "percentage": pct,
            "strategy": MARKETING_STRATEGIES.get(k, "Targeted campaigns based on behavior"),
            "avg_features": means,
            "score": round(50 + (sil * 50) + (pct / 10), 1),  # Composite score
        })

    # Feature importance (variance explained by each feature in PCA)
    feature_importance = []
    if hasattr(pca, 'components_'):
        importance = np.abs(pca.components_).mean(axis=0)
        importance = importance / importance.sum()
        for col, imp in zip(numeric_cols, importance):
            feature_importance.append({"feature": col, "importance": round(float(imp), 4)})
        feature_importance.sort(key=lambda x: x["importance"], reverse=True)

    processing_time_ms = int((time.time() - start) * 1000)

    return {
        "total_customers": total_customers,
        "optimal_k": optimal_k,
        "silhouette": round(sil, 4),
        "inertia": round(inertia, 2),
        "processing_time": processing_time_ms,
        "filename": filename,
        "features_used": numeric_cols,
        "segments": segments,
        "pca_points": pca_points,
        "elbow_data": elbow_data,
        "feature_importance": feature_importance,
    }
