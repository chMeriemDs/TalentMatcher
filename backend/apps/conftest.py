"""
Configuration globale des tests pour les apps Django
"""
import os
import pytest
import django
from django.conf import settings
from django.test.utils import get_runner
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from faker import Faker

User = get_user_model()
fake = Faker('fr_FR')  # Locale française


@pytest.fixture(scope='session')
def django_db_setup():
    """Configure la base de données de test"""
    settings.DATABASES['default'] = {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': ':memory:',
    }


@pytest.fixture
def user_factory():
    """Factory pour créer des utilisateurs"""
    def _create_user(username=None, email=None, password='testpass123', **kwargs):
        return User.objects.create_user(
            username=username or fake.user_name(),
            email=email or fake.email(),
            password=password,
            **kwargs
        )
    return _create_user


@pytest.fixture
def authenticated_client(user_factory):
    """Client API authentifié"""
    client = APIClient()
    user = user_factory()
    client.force_authenticate(user=user)
    return client, user


@pytest.fixture
def api_client():
    """Client API non authentifié"""
    return APIClient()


@pytest.fixture
def sample_user(user_factory):
    """Utilisateur de test standard"""
    return user_factory(
        username='testuser',
        email='test@example.com'
    )


@pytest.fixture
def sample_admin_user(user_factory):
    """Utilisateur administrateur de test"""
    return user_factory(
        username='admin',
        email='admin@example.com',
        is_staff=True,
        is_superuser=True
    )


# Markers pour filtrer les tests
def pytest_configure(config):
    """Enregistre les markers personnalisés"""
    config.addinivalue_line(
        "markers", "slow: run slow tests"
    )
    config.addinivalue_line(
        "markers", "integration: run integration tests"
    )
    config.addinivalue_line(
        "markers", "performance: run performance tests"
    )
