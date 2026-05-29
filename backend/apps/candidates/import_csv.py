"""
Script pour importer les candidats GitHub depuis le CSV vers MongoDB.
Lancer depuis le dossier backend :
    python apps/candidates/import_csv.py
"""
import csv
import os
import sys
import django

# Setup Django
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.candidates.models import Candidate


def import_from_csv(filepath: str):
    # Vérifier que le fichier existe
    if not os.path.exists(filepath):
        print(f"❌ Fichier introuvable : {filepath}")
        return

    # Supprimer les anciens candidats GitHub
    deleted = Candidate.objects(source='GitHub').delete()
    print(f"🗑️  {deleted} anciens candidats GitHub supprimés")

    count = 0
    errors = 0

    with open(filepath, encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)

        for row in reader:
            try:
                # Nettoyer les compétences
                competences = [
                    c.strip() for c in row['competences'].split('|')
                    if c.strip() and c.strip() != 'Inconnu'
                ]

                # Nettoyer les soft skills
                soft_skills = [
                    s.strip() for s in row['soft_skills'].split('|')
                    if s.strip() and s.strip() != 'Inconnu'
                ]

                Candidate(
                    nom               = row['nom'].strip(),
                    prenom            = row['prenom'].strip(),
                    etablissement     = row['etablissement'].strip() or 'Inconnu',
                    niveau            = row['niveau'].strip() or 'Inconnu',
                    competences       = competences,
                    nb_competences    = int(row['nb_competences'] or 0),
                    experience_annees = int(row['experience_annees'] or 0),
                    langue_francais   = int(row['langue_francais'] or 0),
                    langue_anglais    = int(row['langue_anglais'] or 0),
                    langue_arabe      = int(row['langue_arabe'] or 0),
                    soft_skills       = soft_skills,
                    nb_soft_skills    = int(row['nb_soft_skills'] or 0),
                    source            = row['source'].strip() or 'GitHub',
                    score_global      = int(row['score_global'] or 0),
                    github_url        = row.get('github_url', '').strip(),       # ← nouveau
                    github_username   = row.get('github_username', '').strip(),  # ← nouveau
                    email             = row.get('email', '').strip(),            # ← nouveau
                    statut            = 'En attente',
                ).save()

                count += 1
                print(f"✅ [{count}] {row['prenom']} {row['nom']} — score: {row['score_global']}")

            except Exception as e:
                errors += 1
                print(f"❌ Erreur ligne {count + errors}: {e}")

    print(f"\n🎉 Import terminé : {count} candidats importés, {errors} erreurs")


if __name__ == '__main__':
    # Cherche le CSV dans le dossier backend
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    csv_path = os.path.join(base_dir, 'data', '30_candidats_github.csv')
    import_from_csv(csv_path)