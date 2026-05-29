from django.urls import path
from . import views
from .metrics_views import rag_metrics

urlpatterns = [
    path('',         views.ai_search,    name='ai-search'),
    path('weights/', views.get_weights,  name='ai-weights'),
    path('health/',  views.health_check, name='ai-health'),
    path('metrics/', rag_metrics,        name='rag-metrics'),
]