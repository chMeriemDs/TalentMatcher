from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models

class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email obligatoire')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    email      = models.EmailField(unique=True)
    name       = models.CharField(max_length=100)
    company    = models.CharField(max_length=100, blank=True)
    role       = models.CharField(max_length=50, default='Recruteur RH')
    is_active  = models.BooleanField(default=True)
    is_staff   = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    # ── Nouveaux champs Settings ───────────────────────────
    poste                        = models.CharField(max_length=100, blank=True, default='Recruteur RH')
    notif_nouveaux_candidats     = models.BooleanField(default=True)
    notif_candidats_selectionnes = models.BooleanField(default=True)
    notif_questionnaires         = models.BooleanField(default=False)
    deux_facteurs                = models.BooleanField(default=False)

    objects = UserManager()

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = ['name']

    def __str__(self):
        return self.email
    
    @property
    def is_admin(self):
        return self.role == 'Admin'