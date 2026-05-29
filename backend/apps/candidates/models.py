import mongoengine as me
from datetime import datetime


class Candidate(me.Document):
    nom               = me.StringField(default='', null=True)
    prenom            = me.StringField(default='', null=True)
    etablissement     = me.StringField(default='Inconnu', null=True)
    niveau            = me.StringField(default='Inconnu', null=True)
    phone             = me.StringField(required=False)
    competences       = me.ListField(me.StringField(), default=list)
    nb_competences    = me.IntField(default=0, null=True)
    experience_annees = me.IntField(default=0, null=True)
    langue_francais   = me.IntField(default=0, null=True)
    langue_anglais    = me.IntField(default=0, null=True)
    langue_arabe      = me.IntField(default=0, null=True)
    soft_skills       = me.ListField(me.StringField(), default=list)
    nb_soft_skills    = me.IntField(default=0, null=True)
    source            = me.StringField(default='GitHub', null=True)

    # ── Score global ──────────────────────────────────────
    score_global      = me.IntField(default=0, null=True)

    # ── Décomposition détaillée du score ─────────────────
    score_competences = me.FloatField(default=0)
    score_experience  = me.FloatField(default=0)
    score_ecole       = me.FloatField(default=0)
    score_langues     = me.FloatField(default=0)
    score_soft_skills = me.FloatField(default=0)

    created_at        = me.DateTimeField(default=datetime.utcnow)
    statut            = me.StringField(default='En attente', null=True)
    github_url        = me.StringField(default='', null=True)
    github_username   = me.StringField(default='', null=True)
    email             = me.StringField(default='', null=True)
    raw_text          = me.StringField(default='', null=True)
    photo_base64      = me.StringField(default='', null=True)
    note              = me.IntField(default=0)
    commentaire       = me.StringField(default='')

    meta = {
        'collection': 'candidates',
        'ordering': ['-score_global'],
        'strict': False
    }

    def __str__(self):
        return f"{self.prenom or ''} {self.nom or ''}".strip()