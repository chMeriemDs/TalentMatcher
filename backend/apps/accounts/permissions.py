from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    """
    Autorise uniquement les utilisateurs dont le rôle est 'Admin'.
    À utiliser sur toutes les vues réservées à l'administration.
    """
    message = "Accès réservé aux administrateurs."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'Admin'
        )