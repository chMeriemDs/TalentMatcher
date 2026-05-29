"""
pdf_extractor.py — Hybrid: PDFMiner text + fallback Vision
"""

import io
import base64
from pdfminer.high_level import extract_text
from pdfminer.layout import LAParams
from django.conf import settings
from pdf2image import convert_from_bytes
def extract_text_from_pdf(file_obj) -> str:
    """
    Essaie PDFMiner d'abord.
    Si le texte est trop court/bruité → fallback signal pour Vision.
    """
    try:
        if hasattr(file_obj, 'file'):
            pdf_stream = file_obj.file
        elif isinstance(file_obj, bytes):
            pdf_stream = io.BytesIO(file_obj)
        else:
            pdf_stream = file_obj

        pdf_stream.seek(0)
        laparams = LAParams(
            char_margin=2.0,
            line_margin=0.5,
            word_margin=0.1,
            boxes_flow=0.5,
        )
        text = extract_text(pdf_stream, laparams=laparams)

        # Nettoyage
        import re
        text = re.sub(r'\s*\n\s*', '\n', text)
        text = re.sub(r'\n{3,}', '\n\n', text)
        text = re.sub(r'[ \t]{2,}', ' ', text)
        text = text.strip()

        if len(text) < 200:
            return "__NEEDS_VISION__"

        return text

    except Exception as e:
        return "__NEEDS_VISION__"


def pdf_to_base64_images(file_obj) -> list[str]:
    """
    Convertit un PDF en liste d'images base64 (pour Vision API).
    Nécessite : pip install pdf2image pillow
    """
    import pdf2image
    import io as _io

    if hasattr(file_obj, 'read'):
        file_obj.seek(0)
        pdf_bytes = file_obj.read()
    else:
        pdf_bytes = file_obj

    images = convert_from_bytes(
    pdf_bytes,
    dpi=200,
    poppler_path=settings.POPPLER_PATH  # ← pas besoin de PATH système
)
    result = []
    for img in images:
        buf = _io.BytesIO()
        img.save(buf, format='PNG')
        result.append(base64.b64encode(buf.getvalue()).decode('utf-8'))
    return result