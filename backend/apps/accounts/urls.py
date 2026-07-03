from django.urls import path
from . import views
from .views import PasswordResetRequestView, PasswordResetConfirmView

urlpatterns = [
    path('register/',        views.register_view),
    path('login/',           views.login_view),
    path('logout/',          views.logout_view),
    path('me/',              views.me_view),
    path('social/callback/', views.social_callback),
    path('profile/',         views.update_profile),        # ← nouveau
    path('notifications/',   views.update_notifications),  # ← nouveau
    path('password/',        views.change_password),       # ← nouveau
    path('password-reset/',         PasswordResetRequestView.as_view(), name='password_reset_request'),
    path('password-reset/confirm/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('admin/users/',                      views.admin_list_users),
    path('admin/users/create/',               views.admin_create_user),
    path('admin/users/<int:user_id>/delete/', views.admin_delete_user),
    path('admin/stats/', views.admin_stats),
    path('export/candidates/csv/', views.export_candidates_csv),
    path('export/candidates/pdf/', views.export_candidates_pdf),
    path('export/jobs/csv/',       views.export_jobs_csv),
    path('export/jobs/pdf/',       views.export_jobs_pdf),
    path('export/users/csv/', views.export_users_csv),
    path('export/users/pdf/', views.export_users_pdf),
    path('admin/users/<str:user_id>/role/', views.update_user_role, name='update-user-role'),
]