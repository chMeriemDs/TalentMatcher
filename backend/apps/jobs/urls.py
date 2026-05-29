# ══════════════════════════════════════════════
# apps/jobs/urls.py
# ══════════════════════════════════════════════
 
from django.urls import path
from . import views
 
urlpatterns = [
    path('',                       views.jobs_list,            name='jobs-list'),
    path('create/',                views.jobs_create,          name='jobs-create'),
    path('<str:job_id>/',          views.job_detail,           name='job-detail'),
    path('<str:job_id>/update/',   views.job_update,           name='job-update'),
    path('<str:job_id>/delete/',   views.job_delete,           name='job-delete'),
    path('<str:job_id>/match/',    views.job_match_candidates, name='job-match'),
]