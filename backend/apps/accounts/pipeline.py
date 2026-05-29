from django.contrib.auth import get_user_model

User = get_user_model()

def create_user_from_social(backend, user, response, *args, **kwargs):
    if user and not user.pk:
        return

    if user:
        # Met à jour le nom si vide
        if not user.name:
            first = response.get('given_name') or response.get('localizedFirstName', '')
            last  = response.get('family_name') or response.get('localizedLastName', '')
            user.name = f"{first} {last}".strip() or user.email.split('@')[0]
            user.save()