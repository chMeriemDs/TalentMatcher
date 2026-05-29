from django.urls import path
from .views import ImportPDFView, ImportOCRView, ImportGithubView

urlpatterns = [
    path('pdf/',    ImportPDFView.as_view(),    name='import-pdf'),
    path('ocr/',    ImportOCRView.as_view(),    name='import-ocr'),
    path('github/', ImportGithubView.as_view(), name='import-github'),
]