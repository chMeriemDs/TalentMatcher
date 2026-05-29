from django.urls import path
from . import views

urlpatterns = [
    path('',                          views.candidates_list,          name='candidates-list'),
    path('stats/',                    views.dashboard_stats,          name='dashboard-stats'),
    path('<str:candidate_id>/',       views.candidate_detail,         name='candidate-detail'),
    path('<str:candidate_id>/delete/', views.candidate_delete,        name='candidate-delete'),
    path('<str:candidate_id>/statut/', views.candidate_update_statut, name='candidate-statut'),
    path('<str:candidate_id>/note/',   views.candidate_update_note,   name='candidate-note'),
]