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