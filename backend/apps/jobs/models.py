# ══════════════════════════════════════════════
# apps/jobs/models.py
# ══════════════════════════════════════════════
 
import mongoengine as me
from datetime import datetime
 
 
class JobOffer(me.Document):
    titre         = me.StringField(required=True)
    departement   = me.StringField(default='')
    description   = me.StringField(default='')
    competences   = me.ListField(me.StringField(), default=list)
    niveau        = me.StringField(default='Inconnu')
    experience_min = me.IntField(default=0)
    statut        = me.StringField(default='Active')  # Active / Clôturée
    created_at    = me.DateTimeField(default=datetime.utcnow)
 
    # Pondérations scoring pour cette offre
    poids_ecole       = me.IntField(default=3)
    poids_competences = me.IntField(default=4)
    poids_langues     = me.IntField(default=2)
    poids_soft_skills = me.IntField(default=2)
    poids_experience  = me.IntField(default=2)
 
    meta = {
        'collection': 'job_offers',
        'ordering': ['-created_at'],
        'strict': False,
    }
 
    def __str__(self):
        return self.titre