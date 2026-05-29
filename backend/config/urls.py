from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('apps.accounts.urls')),
    path('api/candidates/', include('apps.candidates.urls')),
    path('api/import/', include('apps.ingestion.urls')),
    path('auth/', include('social_django.urls', namespace='social')),
    path('api/search/', include('apps.scoring.urls')),
    path('api/jobs/', include('apps.jobs.urls')),
]