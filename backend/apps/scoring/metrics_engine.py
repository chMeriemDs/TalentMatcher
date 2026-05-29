"""
apps/scoring/metrics_engine.py
Calcul des métriques MRR et NDCG pour évaluer la qualité du système RAG.
Conforme cahier des charges Phase 3.
"""

import json
import math
import numpy as np
from django.conf import settings
from groq import Groq


# ══════════════════════════════════════════════
# 1. DONNÉES DE TEST (Ground Truth)
# Requêtes avec candidats pertinents attendus
# ══════════════════════════════════════════════

def build_ground_truth(all_candidates: list) -> list:
    """
    Construit automatiquement les données de référence
    en utilisant les vrais candidats MongoDB.
    """
    # Index candidats par compétences
    comp_index = {}
    for c in all_candidates:
        for comp in (c.get('competences') or []):
            comp_lower = comp.lower()
            if comp_lower not in comp_index:
                comp_index[comp_lower] = []
            comp_index[comp_lower].append(c['id'])

    # Index par niveau
    niveau_index = {}
    for c in all_candidates:
        niv = (c.get('niveau') or 'Inconnu').lower()
        if niv not in niveau_index:
            niveau_index[niv] = []
        niveau_index[niv].append(c['id'])

    # Construire les requêtes de test dynamiquement
    queries = []

    # Requête 1 : Python
    python_ids = comp_index.get('python', [])[:5]
    if python_ids:
        queries.append({
            "query":           "Développeur Python expérimenté",
            "relevant_ids":    python_ids,
            "description":     "Doit retourner des candidats maîtrisant Python",
        })

    # Requête 2 : JavaScript / TypeScript
    js_ids = list(set(comp_index.get('javascript', []) + comp_index.get('typescript', [])))[:5]
    if js_ids:
        queries.append({
            "query":        "Développeur Frontend JavaScript TypeScript",
            "relevant_ids": js_ids,
            "description":  "Doit retourner des candidats JS/TS",
        })

    # Requête 3 : Java
    java_ids = comp_index.get('java', [])[:5]
    if java_ids:
        queries.append({
            "query":        "Développeur Java Backend",
            "relevant_ids": java_ids,
            "description":  "Doit retourner des candidats Java",
        })

    # Requête 4 : Master
    master_ids = niveau_index.get('master', [])[:5]
    if master_ids:
        queries.append({
            "query":        "Candidat niveau Master pour stage PFE",
            "relevant_ids": master_ids,
            "description":  "Doit retourner des candidats Master",
        })

    # Requête 5 : Ingénieur
    ingenieur_ids = niveau_index.get('ingénieur', niveau_index.get('ingenieur', []))[:5]
    if ingenieur_ids:
        queries.append({
            "query":        "Ingénieur logiciel senior",
            "relevant_ids": ingenieur_ids,
            "description":  "Doit retourner des ingénieurs",
        })

    # Requête 6 : Data Science
    data_ids = list(set(
        comp_index.get('python', []) +
        comp_index.get('jupyter notebook', []) +
        comp_index.get('tensorflow', [])
    ))[:5]
    if data_ids:
        queries.append({
            "query":        "Data Scientist Machine Learning Python",
            "relevant_ids": data_ids,
            "description":  "Doit retourner des profils Data Science",
        })

    return queries


# ══════════════════════════════════════════════
# 2. CALCUL MRR
# ══════════════════════════════════════════════

def compute_mrr(ranked_ids: list, relevant_ids: list) -> float:
    """
    Mean Reciprocal Rank pour une requête.
    Retourne 1/rank du premier document pertinent trouvé.
    """
    for rank, doc_id in enumerate(ranked_ids, start=1):
        if doc_id in relevant_ids:
            return 1.0 / rank
    return 0.0


# ══════════════════════════════════════════════
# 3. CALCUL NDCG
# ══════════════════════════════════════════════

def compute_dcg(ranked_ids: list, relevant_ids: list, k: int = 10) -> float:
    """Discounted Cumulative Gain."""
    dcg = 0.0
    for rank, doc_id in enumerate(ranked_ids[:k], start=1):
        relevance = 1.0 if doc_id in relevant_ids else 0.0
        dcg += relevance / math.log2(rank + 1)
    return dcg


def compute_ndcg(ranked_ids: list, relevant_ids: list, k: int = 10) -> float:
    """
    Normalized DCG — compare au classement idéal.
    Score entre 0 et 1.
    """
    dcg  = compute_dcg(ranked_ids, relevant_ids, k)
    # Classement idéal : tous les pertinents en premier
    ideal_ids = list(relevant_ids) + [x for x in ranked_ids if x not in relevant_ids]
    idcg = compute_dcg(ideal_ids, relevant_ids, k)
    if idcg == 0:
        return 0.0
    return dcg / idcg


# ══════════════════════════════════════════════
# 4. CALCUL PRECISION@K et RECALL@K
# ══════════════════════════════════════════════

def compute_precision_at_k(ranked_ids: list, relevant_ids: list, k: int = 5) -> float:
    """Proportion de pertinents dans les k premiers résultats."""
    top_k = ranked_ids[:k]
    hits  = sum(1 for doc_id in top_k if doc_id in relevant_ids)
    return hits / k if k > 0 else 0.0


def compute_recall_at_k(ranked_ids: list, relevant_ids: list, k: int = 5) -> float:
    """Proportion de pertinents retrouvés parmi tous les pertinents."""
    if not relevant_ids:
        return 0.0
    top_k = ranked_ids[:k]
    hits  = sum(1 for doc_id in top_k if doc_id in relevant_ids)
    return hits / len(relevant_ids)


# ══════════════════════════════════════════════
# 5. ÉVALUATION COMPLÈTE DU PIPELINE RAG
# ══════════════════════════════════════════════

def evaluate_rag(all_candidates: list, k: int = 10) -> dict:
    """
    Évalue le système RAG sur toutes les requêtes de test.
    Retourne MRR, NDCG@k, Precision@k, Recall@k.
    """
    from apps.scoring.rag_engine import rag_search

    ground_truth = build_ground_truth(all_candidates)

    if not ground_truth:
        return {
            'error': 'Pas assez de candidats pour construire les données de test',
            'nb_candidates': len(all_candidates),
        }

    results = []
    mrr_scores    = []
    ndcg_scores   = []
    precision_scores = []
    recall_scores    = []

    for test_case in ground_truth:
        query        = test_case['query']
        relevant_ids = set(test_case['relevant_ids'])

        print(f"\n[METRICS] Évaluation : '{query}'")
        print(f"[METRICS] Candidats pertinents attendus : {len(relevant_ids)}")

        try:
            # Lancer le pipeline RAG
            result = rag_search(query, all_candidates)
            ranked = result.get('resultats', [])
            ranked_ids = [r['id'] for r in ranked]

            # Calculer les métriques
            mrr       = compute_mrr(ranked_ids, relevant_ids)
            ndcg      = compute_ndcg(ranked_ids, relevant_ids, k=k)
            precision = compute_precision_at_k(ranked_ids, relevant_ids, k=5)
            recall    = compute_recall_at_k(ranked_ids, relevant_ids, k=5)

            mrr_scores.append(mrr)
            ndcg_scores.append(ndcg)
            precision_scores.append(precision)
            recall_scores.append(recall)

            # Top 5 retournés
            top5 = [
                {
                    'rank':      i + 1,
                    'id':        r['id'],
                    'nom':       f"{r.get('prenom', '')} {r.get('nom', '')}".strip(),
                    'score':     r.get('score_match', 0),
                    'pertinent': r['id'] in relevant_ids,
                }
                for i, r in enumerate(ranked[:5])
            ]

            results.append({
                'query':       query,
                'description': test_case['description'],
                'nb_relevant': len(relevant_ids),
                'mrr':         round(mrr, 4),
                'ndcg':        round(ndcg, 4),
                'precision_5': round(precision, 4),
                'recall_5':    round(recall, 4),
                'top5':        top5,
                'status':      'ok',
            })

            print(f"[METRICS] MRR={mrr:.3f} NDCG={ndcg:.3f} P@5={precision:.3f} R@5={recall:.3f}")

        except Exception as e:
            import traceback
            print(f"[METRICS] ERREUR : {e}")
            results.append({
                'query':  query,
                'status': 'error',
                'error':  str(e),
                'mrr': 0, 'ndcg': 0, 'precision_5': 0, 'recall_5': 0,
            })

    # Moyennes globales
    mean_mrr       = round(np.mean(mrr_scores), 4)       if mrr_scores       else 0
    mean_ndcg      = round(np.mean(ndcg_scores), 4)      if ndcg_scores      else 0
    mean_precision = round(np.mean(precision_scores), 4) if precision_scores else 0
    mean_recall    = round(np.mean(recall_scores), 4)    if recall_scores    else 0

    # Interprétation qualitative
    def interpret_mrr(v):
        if v >= 0.8: return "Excellent"
        if v >= 0.6: return "Bon"
        if v >= 0.4: return "Acceptable"
        return "À améliorer"

    def interpret_ndcg(v):
        if v >= 0.8: return "Excellent"
        if v >= 0.6: return "Bon"
        if v >= 0.4: return "Acceptable"
        return "À améliorer"

    print(f"\n[METRICS] === RÉSULTATS GLOBAUX ===")
    print(f"[METRICS] MRR       = {mean_mrr}")
    print(f"[METRICS] NDCG@{k}  = {mean_ndcg}")
    print(f"[METRICS] P@5       = {mean_precision}")
    print(f"[METRICS] R@5       = {mean_recall}")

    return {
        'summary': {
            'mrr':            mean_mrr,
            'ndcg':           mean_ndcg,
            'precision_at_5': mean_precision,
            'recall_at_5':    mean_recall,
            'k':              k,
            'nb_queries':     len(ground_truth),
            'nb_candidates':  len(all_candidates),
            'mrr_label':      interpret_mrr(mean_mrr),
            'ndcg_label':     interpret_ndcg(mean_ndcg),
        },
        'details': results,
    }