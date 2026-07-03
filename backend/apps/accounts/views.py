import io
import csv
from io import BytesIO
from django.http import HttpResponse
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from datetime import datetime
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate, get_user_model
from django.shortcuts import redirect , get_object_or_404
from .permissions import IsAdmin
from .serializers import (
    RegisterSerializer, LoginSerializer, UserSerializer,
    ProfileUpdateSerializer, NotificationsSerializer,AdminCreateUserSerializer,
)
from .models import User

User = get_user_model()


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'user': UserSerializer(user).data,
            'access':  str(refresh.access_token),
            'refresh': str(refresh),
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    serializer = LoginSerializer(data=request.data)
    if serializer.is_valid():
        email    = serializer.validated_data['email']
        password = serializer.validated_data['password']
        user     = authenticate(request, username=email, password=password)
        if user:
            refresh = RefreshToken.for_user(user)
            return Response({
                'user': UserSerializer(user).data,
                'access':  str(refresh.access_token),
                'refresh': str(refresh),
            })
        return Response({'error': 'Email ou mot de passe incorrect'},
                        status=status.HTTP_401_UNAUTHORIZED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    try:
        refresh_token = request.data.get('refresh')
        if refresh_token:
            token = RefreshToken(refresh_token)
            token.blacklist()
    except Exception:
        pass
    # ← vide la session Django (important pour OAuth)
    request.session.flush()
    return Response({'message': 'Déconnexion réussie'})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me_view(request):
    return Response(UserSerializer(request.user).data)


def social_callback(request):
    user_id = request.session.get('_auth_user_id')

    if user_id:
        try:
            user = User.objects.get(pk=user_id)
            refresh = RefreshToken.for_user(user)
            access  = str(refresh.access_token)
            request.session.flush()  # ← nettoie la session
            return redirect(
                f"http://localhost:5173/auth/callback?access={access}&refresh={str(refresh)}"
            )
        except User.DoesNotExist:
            pass

    return redirect('http://localhost:5173/login?error=auth_failed')
# ── Settings ───────────────────────────────────────────────

@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_profile(request):
    serializer = ProfileUpdateSerializer(
        request.user, data=request.data, partial=True
    )
    if serializer.is_valid():
        serializer.save()
        return Response(UserSerializer(request.user).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_notifications(request):
    serializer = NotificationsSerializer(
        request.user, data=request.data, partial=True
    )
    if serializer.is_valid():
        serializer.save()
        return Response({'message': 'Notifications mises à jour'})
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def change_password(request):
    user    = request.user
    ancien  = request.data.get('ancien_password')
    nouveau = request.data.get('nouveau_password')

    if not user.check_password(ancien):
        return Response(
            {'error': 'Ancien mot de passe incorrect'},
            status=status.HTTP_400_BAD_REQUEST
        )
    user.set_password(nouveau)
    user.save()
    return Response({'message': 'Mot de passe modifié avec succès'})

# ── Administration : gestion des comptes recruteurs ──────────

@api_view(['GET'])
@permission_classes([IsAdmin])
def admin_list_users(request):
    users = User.objects.exclude(role='Admin').order_by('-created_at')
    return Response(UserSerializer(users, many=True).data)


@api_view(['POST'])
@permission_classes([IsAdmin])
def admin_create_user(request):
    serializer = AdminCreateUserSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['DELETE'])
@permission_classes([IsAdmin])
def admin_delete_user(request, user_id):
    if str(request.user.id) == str(user_id):
        return Response(
            {'error': "Vous ne pouvez pas supprimer votre propre compte."},
            status=status.HTTP_400_BAD_REQUEST
        )

    user = get_object_or_404(User, pk=user_id)

    from django.db import connection
    with connection.cursor() as cursor:
        cursor.execute("PRAGMA foreign_keys = OFF;")
        cursor.execute("DELETE FROM accounts_user_groups WHERE user_id = %s", [user_id])
        cursor.execute("DELETE FROM accounts_user_user_permissions WHERE user_id = %s", [user_id])
        cursor.execute("DELETE FROM admin_panel_activitylog WHERE user_id = %s", [user_id])
        cursor.execute("DELETE FROM admin_panel_systemconfig WHERE updated_by_id = %s", [user_id])
        cursor.execute("DELETE FROM django_admin_log WHERE user_id = %s", [user_id])
        cursor.execute("DELETE FROM social_auth_usersocialauth WHERE user_id = %s", [user_id])
        cursor.execute("PRAGMA foreign_keys = ON;")

    user.delete()
    return Response({'message': 'Compte supprimé avec succès'})

from apps.candidates.models import Candidate
from apps.jobs.models import JobOffer

@api_view(['GET'])
@permission_classes([IsAdmin])
def admin_stats(request):
    # ── Recruteurs ────────────────────────────────────────
    total_recruteurs = User.objects.exclude(role='Admin').count()

    # ── Candidats ─────────────────────────────────────────
    all_candidates   = Candidate.objects()
    total_candidats  = all_candidates.count()
    selectionnes     = all_candidates.filter(statut='Sélectionné').count()
    en_attente       = all_candidates.filter(statut='En attente').count()
    rejetes          = all_candidates.filter(statut='Rejeté').count()

    scores = [c.score_global for c in all_candidates if c.score_global]
    score_moyen = round(sum(scores) / len(scores), 1) if scores else 0

    # Répartition par source
    sources = {}
    for c in all_candidates:
        s = c.source or 'Inconnu'
        sources[s] = sources.get(s, 0) + 1

    # Top 5 compétences
    competences_count = {}
    for c in all_candidates:
        for comp in (c.competences or []):
            competences_count[comp] = competences_count.get(comp, 0) + 1
    top_competences = sorted(competences_count.items(), key=lambda x: x[1], reverse=True)[:5]

    # ── Offres ────────────────────────────────────────────
    all_jobs      = JobOffer.objects()
    total_offres  = all_jobs.count()
    offres_active = all_jobs.filter(statut='Active').count()
    offres_closes = all_jobs.filter(statut='Clôturée').count()

    # Répartition par département
    departements = {}
    for j in all_jobs:
        d = j.departement or 'Non défini'
        departements[d] = departements.get(d, 0) + 1

    return Response({
        'recruteurs': {
            'total': total_recruteurs,
        },
        'candidats': {
            'total':        total_candidats,
            'selectionnes': selectionnes,
            'en_attente':   en_attente,
            'rejetes':      rejetes,
            'score_moyen':  score_moyen,
            'par_source':   sources,
            'top_competences': [
                {'nom': k, 'count': v} for k, v in top_competences
            ],
        },
        'offres': {
            'total':   total_offres,
            'actives': offres_active,
            'closes':  offres_closes,
            'par_departement': departements,
        },
    })
    
    # ── Export Candidats ──────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdmin])
def export_candidates_csv(request):
    candidates = Candidate.objects()
    response = HttpResponse(content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = 'attachment; filename="candidats.csv"'
    response.write('\ufeff')  # BOM pour Excel

    writer = csv.writer(response)
    writer.writerow([
        'Prénom', 'Nom', 'Email', 'Établissement', 'Niveau',
        'Score Global', 'Expérience (ans)', 'Source', 'Statut',
        'Compétences', 'Soft Skills',
        'Français', 'Anglais', 'Arabe',
    ])
    for c in candidates:
        writer.writerow([
            c.prenom, c.nom, c.email, c.etablissement, c.niveau,
            c.score_global, c.experience_annees, c.source, c.statut,
            ', '.join(c.competences or []),
            ', '.join(c.soft_skills or []),
            c.langue_francais, c.langue_anglais, c.langue_arabe,
        ])
    return response


@api_view(['GET'])
@permission_classes([IsAdmin])
def export_candidates_pdf(request):
    candidates = list(Candidate.objects())
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4),
                            leftMargin=1*cm, rightMargin=1*cm,
                            topMargin=1.5*cm, bottomMargin=1.5*cm)
    styles = getSampleStyleSheet()
    elements = []

    elements.append(Paragraph("Export Candidats — TalentMatcher", styles['Title']))
    elements.append(Paragraph(
        f"Généré le {datetime.now().strftime('%d/%m/%Y à %H:%M')} — {len(candidates)} candidats",
        styles['Normal']
    ))
    elements.append(Spacer(1, 0.5*cm))

    headers = ['Prénom', 'Nom', 'Établissement', 'Niveau',
               'Score', 'Expérience', 'Source', 'Statut']
    data = [headers]
    for c in candidates:
        data.append([
            c.prenom or '', c.nom or '',
            (c.etablissement or '')[:22],
            c.niveau or '',
            str(c.score_global),
            f"{c.experience_annees} an(s)",
            c.source or '',
            c.statut or '',
        ])

    col_widths = [3*cm, 3*cm, 5*cm, 3*cm, 2*cm, 2.5*cm, 2.5*cm, 3*cm]
    table = Table(data, colWidths=col_widths, repeatRows=1)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4f46e5')),
        ('TEXTCOLOR',  (0, 0), (-1, 0), colors.white),
        ('FONTNAME',   (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE',   (0, 0), (-1, 0), 9),
        ('FONTSIZE',   (0, 1), (-1, -1), 8),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f8f8ff')]),
        ('GRID',       (0, 0), (-1, -1), 0.4, colors.HexColor('#e2e8f0')),
        ('ALIGN',      (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN',     (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(table)

    doc.build(elements)
    buffer.seek(0)
    return HttpResponse(buffer, content_type='application/pdf',
                        headers={'Content-Disposition': 'attachment; filename="candidats.pdf"'})


# ── Export Offres ─────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdmin])
def export_jobs_csv(request):
    jobs = JobOffer.objects()
    response = HttpResponse(content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = 'attachment; filename="offres.csv"'
    response.write('\ufeff')

    writer = csv.writer(response)
    writer.writerow([
        'Titre', 'Département', 'Niveau', 'Expérience min (ans)',
        'Statut', 'Compétences requises', 'Date création',
    ])
    for j in jobs:
        writer.writerow([
            j.titre, j.departement, j.niveau, j.experience_min,
            j.statut, ', '.join(j.competences or []),
            j.created_at.strftime('%d/%m/%Y') if j.created_at else '',
        ])
    return response


@api_view(['GET'])
@permission_classes([IsAdmin])
def export_jobs_pdf(request):
    jobs = list(JobOffer.objects())
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4),
                            leftMargin=1*cm, rightMargin=1*cm,
                            topMargin=1.5*cm, bottomMargin=1.5*cm)
    styles = getSampleStyleSheet()
    elements = []

    elements.append(Paragraph("Export Offres d'emploi — TalentMatcher", styles['Title']))
    elements.append(Paragraph(
        f"Généré le {datetime.now().strftime('%d/%m/%Y à %H:%M')} — {len(jobs)} offres",
        styles['Normal']
    ))
    elements.append(Spacer(1, 0.5*cm))

    headers = ['Titre', 'Département', 'Niveau', 'Exp. min', 'Statut', 'Date création']
    data = [headers]
    for j in jobs:
        data.append([
            (j.titre or '')[:30], j.departement or '',
            j.niveau or '', f"{j.experience_min} an(s)",
            j.statut or '',
            j.created_at.strftime('%d/%m/%Y') if j.created_at else '',
        ])

    col_widths = [7*cm, 4*cm, 3*cm, 2.5*cm, 3*cm, 3.5*cm]
    table = Table(data, colWidths=col_widths, repeatRows=1)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#7c3aed')),
        ('TEXTCOLOR',  (0, 0), (-1, 0), colors.white),
        ('FONTNAME',   (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE',   (0, 0), (-1, 0), 9),
        ('FONTSIZE',   (0, 1), (-1, -1), 8),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#faf5ff')]),
        ('GRID',       (0, 0), (-1, -1), 0.4, colors.HexColor('#e2e8f0')),
        ('ALIGN',      (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN',     (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(table)

    doc.build(elements)
    buffer.seek(0)
    return HttpResponse(buffer, content_type='application/pdf',
                        headers={'Content-Disposition': 'attachment; filename="offres.pdf"'})


# ── Export Recruteurs ─────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdmin])
def export_users_csv(request):
    users = User.objects.exclude(role='Admin').order_by('-created_at')
    response = HttpResponse(content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = 'attachment; filename="recruteurs.csv"'
    response.write('\ufeff')

    writer = csv.writer(response)
    writer.writerow(['Nom', 'Email', 'Entreprise', 'Poste', 'Rôle', 'Date inscription'])
    for u in users:
        writer.writerow([
            u.name, u.email, u.company, u.poste, u.role,
            u.created_at.strftime('%d/%m/%Y') if u.created_at else '',
        ])
    return response


@api_view(['GET'])
@permission_classes([IsAdmin])
def export_users_pdf(request):
    users = list(User.objects.exclude(role='Admin').order_by('-created_at'))
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4,
                            leftMargin=1.5*cm, rightMargin=1.5*cm,
                            topMargin=1.5*cm, bottomMargin=1.5*cm)
    styles = getSampleStyleSheet()
    elements = []

    elements.append(Paragraph("Export Recruteurs — TalentMatcher", styles['Title']))
    elements.append(Paragraph(
        f"Généré le {datetime.now().strftime('%d/%m/%Y à %H:%M')} — {len(users)} recruteurs",
        styles['Normal']
    ))
    elements.append(Spacer(1, 0.5*cm))

    headers = ['Nom', 'Email', 'Entreprise', 'Poste', 'Date inscription']
    data = [headers]
    for u in users:
        data.append([
            u.name or '', u.email or '',
            (u.company or '')[:20], u.poste or '',
            u.created_at.strftime('%d/%m/%Y') if u.created_at else '',
        ])

    col_widths = [4*cm, 5.5*cm, 4*cm, 3.5*cm, 3.5*cm]
    table = Table(data, colWidths=col_widths, repeatRows=1)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0f172a')),
        ('TEXTCOLOR',  (0, 0), (-1, 0), colors.white),
        ('FONTNAME',   (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE',   (0, 0), (-1, 0), 9),
        ('FONTSIZE',   (0, 1), (-1, -1), 8),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f8fafc')]),
        ('GRID',       (0, 0), (-1, -1), 0.4, colors.HexColor('#e2e8f0')),
        ('ALIGN',      (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN',     (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(table)

    doc.build(elements)
    buffer.seek(0)
    return HttpResponse(buffer, content_type='application/pdf',
                        headers={'Content-Disposition': 'attachment; filename="recruteurs.pdf"'})
    
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_user_role(request, user_id):
    if not request.user.is_admin:
        return Response({'detail': 'Accès refusé.'}, status=403)
    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'Utilisateur introuvable.'}, status=404)

    # Seul is_staff change (= is_admin dans ton modèle)
    user.is_staff = request.data.get('is_admin', user.is_staff)
    user.save()

    return Response({
        'id':       str(user.id),
        'is_admin': user.is_admin,
    })

# ============================================================
# À AJOUTER dans backend/apps/accounts/views.py
# (colle ce bloc à la fin du fichier)
# ============================================================

from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.core.mail import send_mail
from django.conf import settings
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import PasswordResetRequestSerializer, PasswordResetConfirmSerializer

User = get_user_model()
token_generator = PasswordResetTokenGenerator()



class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]
 
    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']
 
        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            user = None
 
        if user is not None:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = token_generator.make_token(user)
            reset_link = f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}"
 
            send_mail(
                subject="Réinitialisation de votre mot de passe TalentMatcher",
                message=(
                    f"Bonjour,\n\n"
                    f"Vous avez demandé la réinitialisation de votre mot de passe.\n"
                    f"Cliquez sur ce lien pour choisir un nouveau mot de passe :\n{reset_link}\n\n"
                    f"Si vous n'êtes pas à l'origine de cette demande, ignorez cet email."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                fail_silently=False,
            )
        else:
            # Aucun compte trouvé -> on envoie quand même un email informatif
            send_mail(
                subject="Demande de réinitialisation - TalentMatcher",
                message=(
                    f"Bonjour,\n\n"
                    f"Une demande de réinitialisation de mot de passe a été faite avec cette adresse email, "
                    f"mais aucun compte TalentMatcher n'y est associé.\n\n"
                    f"Si vous pensez qu'il s'agit d'une erreur, vérifiez l'adresse utilisée lors de votre inscription."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                fail_silently=False,
            )
 
        return Response(
            {"message": "Un email a été envoyé à l'adresse indiquée."},
            status=status.HTTP_200_OK,
        )
class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']
        new_password = serializer.validated_data['new_password']

        user.set_password(new_password)
        user.save()

        return Response(
            {"message": "Mot de passe réinitialisé avec succès."},
            status=status.HTTP_200_OK,
        )