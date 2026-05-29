from django.urls import path
from . import views

urlpatterns = [
    path('register/',        views.register_view),
    path('login/',           views.login_view),
    path('logout/',          views.logout_view),
    path('me/',              views.me_view),
    path('social/callback/', views.social_callback),
    path('profile/',         views.update_profile),        # ← nouveau
    path('notifications/',   views.update_notifications),  # ← nouveau
    path('password/',        views.change_password),       # ← nouveau
]