from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):
    password  = serializers.CharField(write_only=True, min_length=6)
    password2 = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model  = User
        fields = ['name', 'email', 'company', 'password', 'password2']

    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError("Les mots de passe ne correspondent pas.")
        return data

    def create(self, validated_data):
        validated_data.pop('password2')
        return User.objects.create_user(**validated_data)


class LoginSerializer(serializers.Serializer):
    email    = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = [
            'id', 'name', 'email', 'company', 'role', 'poste',
            'notif_nouveaux_candidats',
            'notif_candidats_selectionnes',
            'notif_questionnaires',
            'deux_facteurs',
            'is_admin',
            'created_at',
        ]


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ['name', 'email', 'poste']


class NotificationsSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = [
            'notif_nouveaux_candidats',
            'notif_candidats_selectionnes',
            'notif_questionnaires',
            'deux_facteurs',
        ]


class PasswordChangeSerializer(serializers.Serializer):
    ancien_password  = serializers.CharField(write_only=True)
    nouveau_password = serializers.CharField(write_only=True, min_length=6)
    
class AdminCreateUserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model  = User
        fields = ['id', 'name', 'email', 'company', 'password']

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)   # hash du mot de passe
        user.role = 'Recruteur RH'
        user.is_staff = False
        user.save()
        return user
    
# ============================================================
# À AJOUTER dans backend/apps/accounts/serializers.py
# (colle ce bloc à la fin du fichier, avec les autres imports en haut si besoin)
# ============================================================

from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers

User = get_user_model()
token_generator = PasswordResetTokenGenerator()


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        # On ne révèle jamais si l'email existe ou non (sécurité anti-énumération)
        return value


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(min_length=8, write_only=True)

    def validate(self, attrs):
        try:
            uid = force_str(urlsafe_base64_decode(attrs['uid']))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError({'uid': "Lien de réinitialisation invalide."})

        if not token_generator.check_token(user, attrs['token']):
            raise serializers.ValidationError({'token': "Ce lien a expiré ou est invalide."})

        attrs['user'] = user
        return attrs