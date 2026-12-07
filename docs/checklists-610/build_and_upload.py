#!/usr/bin/env python3
"""Gera e sobe checklists 610 (dias 04 e 07/12/2026 · entrega de hoje)."""
from __future__ import annotations

import hashlib
import json
import re
import zipfile
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import parse_xml
from docx.shared import Cm, Pt, RGBColor
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from lxml import etree

ROOT = Path(__file__).resolve().parent
TEMPLATE = Path("/home/eduardo/Downloads/433.docx")
TOKEN = Path("/home/eduardo/workspaces/Borderless/docs-head/secrets/token.json")
DEPLOY = "https://wilson-4613f.web.app"
PROJECT = 610
MONTH_NAME = "dezembro"
FORBIDDEN = re.compile(r"smartcity|ajfmonitoramentos|smartcity-ademar", re.I)
REL_TRASH = re.compile(
    r'<Relationship[^>]*Target="(?:mailto:admin@smartcity-ademar\.app|https://ajfmonitoramentos\.com/)"[^>]*/>',
    re.I,
)
NSMAP = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
HR_XML = (
    '<w:r xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
    'xmlns:v="urn:schemas-microsoft-com:vml" '
    'xmlns:o="urn:schemas-microsoft-com:office:office">'
    '<w:pict><v:rect style="width:0.0pt;height:1.5pt" o:hr="t" o:hrstd="t" '
    'o:hralign="center" fillcolor="#A0A0A0" stroked="f"/></w:pict></w:r>'
)

DAYS = {
    "04": {
        "folder": "04",
        "topics": [
            (
                "Quiz convidado sem conta",
                "Fluxo público /quiz permite jogar a sessão completa sem cadastro prévio.",
                ["Rotas públicas no App.tsx", "userId guest na sessão local"],
                ["Barreira de entrada zero", "Conversão só no climax do resultado"],
            ),
            (
                "Modal de desbloqueio R$ 19,90",
                "Ao concluir, UnlockResultModal anima o preço e o CTA de liberar o relatório.",
                ["UnlockResultModal.tsx", "localEntitlements one-shot"],
                ["Monetização no momento de desejo", "Copy clara do valor"],
            ),
            (
                "Conta só depois de decidir pagar",
                "Cadastro/login entram após o interesse no relatório, não antes do quiz.",
                ["QuizCompletePage → cadastro/checkout", "canAccessReport"],
                ["Menos fricção no início", "Conta com propósito explícito"],
            ),
            (
                "Checkout simulado pós-cadastro",
                "Página de checkout mock libera entitlement local e abre o relatório.",
                ["CheckoutPage", "productsSimulated report_oneshot"],
                ["Demo comercial sem cobrança real", "Paywall estrutural preservado"],
            ),
            (
                "API de IA na Vercel (Hobby)",
                "OpenAI fora do Firebase Spark: serviço quiz-intelligence-ai no time 410-borderless.",
                ["apps/ai-api", "OPENAI_API_KEY / AI_ADMIN_TOKEN"],
                ["Sem Blaze obrigatório", "Alias público quiz-intelligence-ai.vercel.app"],
            ),
            (
                "Perguntas geradas ao iniciar",
                "start-quiz cria o lote na hora (main + bônus) quando o usuário entra na sessão.",
                ["POST /api/start-quiz", "createSession async no setup"],
                ["Conteúdo fresco por partida", "Loading explícito na UI"],
            ),
            (
                "Gabarito selado AES-256-GCM",
                "Client recebe só enunciado/opções; respostas corretas ficam no answerSeal.",
                ["sealPrivates / unsealPrivates", "AI_SESSION_SECRET"],
                ["Sem cola no localStorage", "Pontuação só via score-quiz"],
            ),
        ],
        "images": [
            ("01-page-full.png", "Landing com os 5 universos"),
            ("02-detalhe-categorias.png", "Detalhe — grade Esporte a História"),
            ("03-detalhe-setup.png", "Detalhe — setup gerando perguntas com IA"),
            ("04-detalhe-modal.png", "Detalhe — modal de desbloqueio do resultado"),
        ],
    },
    "07": {
        "folder": "07",
        "topics": [
            (
                "Pontuação via score-quiz",
                "Relatório chama a Vercel para abrir o selo e devolver acertos/explicações.",
                ["POST /api/score-quiz", "buildProtectedResult async"],
                ["Algoritmo score.v1 no servidor", "Explicações só no relatório pago"],
            ),
            (
                "Fallback editorial se a IA falhar",
                "Se start-quiz cair, a sessão usa o banco fixture das 5 categorias.",
                ["createFixtureSession", "console.warn com motivo"],
                ["Quiz não trava offline da API", "Experiência contínua"],
            ),
            (
                "Escopo oficial de 5 categorias",
                "Produto limitado a Esporte, Política, Matemática, Geografia e História.",
                ["categoriesSeed em packages/config", "ALLOWED_CATEGORY_IDS"],
                ["Promessa comercial clara", "Sem universos fora do briefing"],
            ),
            (
                "Capas e landing alinhadas",
                "Landing, capas e copy falam só dos 5 conteúdos oficiais.",
                ["categoryCovers.ts", "LandingPage Os 5 universos"],
                ["Portal coerente com o briefing", "Menos ruído visual"],
            ),
            (
                "Fixture filtrado (50 perguntas)",
                "Banco demo reduzido: 10 perguntas por categoria, inclusive Política.",
                ["tests/fixtures/questions.json", "politics mapeado"],
                ["Fallback com cobertura completa", "Sem lixo de categorias antigas"],
            ),
            (
                "Docs e redeploy da API",
                "VERCEL_AI_API / OPENAI_SETUP atualizados; start-quiz e score-quiz em produção.",
                ["docs/integrations/*", "Alias quiz-intelligence-ai.vercel.app"],
                ["Handoff reproduzível", "Smoke test HTTP 200"],
            ),
            (
                "Validação de categoria no client",
                "createSession rejeita ids fora do escopo antes de chamar a IA.",
                ["assertAllowedCategory", "QuizSetup só lista as 5"],
                ["API e UI com o mesmo contrato", "Evita sessão órfã"],
            ),
        ],
        "images": [
            ("01-page-full.png", "Categorias oficiais no portal"),
            ("02-detalhe-quiz.png", "Detalhe — pergunta gerada na sessão"),
            ("03-detalhe-relatorio.png", "Detalhe — relatório com score da API"),
            ("04-detalhe-admin.png", "Detalhe — admin com 5 categorias"),
        ],
    },
}


def hr_run():
    return parse_xml(HR_XML)


def add_text(paragraph, text, size, bold=False):
    run = paragraph.add_run(text)
    run.bold = bold
    run.font.size = Pt(size)
    run.font.name = "Calibri"
    run.font.color.rgb = RGBColor(0x1F, 0x29, 0x37)
    return run


def topic_block(doc, number, title, body, diamonds, benefits):
    heading = doc.add_paragraph()
    add_text(heading, f"{number}. {title}", 15, bold=True)
    paragraph = doc.add_paragraph()
    add_text(paragraph, body, 13)
    for diamond in diamonds:
        line = doc.add_paragraph()
        add_text(line, f"🔹 {diamond}", 13)
    benefits_title = doc.add_paragraph()
    add_text(benefits_title, "✔️ Benefícios:", 13, bold=True)
    for benefit in benefits:
        line = doc.add_paragraph()
        add_text(line, benefit, 13)
    separator = doc.add_paragraph()
    separator._p.append(hr_run())


def png_ratio(path: Path) -> float:
    data = path.read_bytes()
    width = int.from_bytes(data[16:20], "big")
    height = int.from_bytes(data[20:24], "big")
    return height / width


def scrub_docx(path: Path) -> None:
    tmp = path.with_suffix(".scrubbed.docx")
    with zipfile.ZipFile(path) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for info in zin.infolist():
            data = zin.read(info.filename)
            if info.filename.endswith((".xml", ".rels")):
                text = data.decode("utf-8", errors="ignore")
                text = REL_TRASH.sub("", text)
                text = text.replace("mailto:admin@smartcity-ademar.app", "")
                text = text.replace("https://ajfmonitoramentos.com/", "")
                data = text.encode("utf-8")
            zout.writestr(info, data)
    tmp.replace(path)


def assert_no_template_leak(path: Path) -> None:
    with zipfile.ZipFile(path) as zipped:
        blob = b"".join(zipped.read(name) for name in zipped.namelist())
    if FORBIDDEN.search(blob.decode("utf-8", errors="ignore")):
        raise AssertionError("Resíduo do template 433 no docx")


def count_body_drawings(path: Path) -> int:
    with zipfile.ZipFile(path) as zipped:
        xml = zipped.read("word/document.xml")
    root = etree.fromstring(xml)
    return len(
        root.findall(
            ".//{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}inline"
        )
    )


def assert_document(path: Path, labels) -> None:
    doc = Document(path)
    numbered = [p for p in doc.paragraphs if re.match(r"^\d+\.\s+", (p.text or "").strip())]
    assert len(numbered) >= 7, len(numbered)
    assert len(labels) == 4
    assert count_body_drawings(path) == 4
    centered = WD_ALIGN_PARAGRAPH.CENTER
    title_ok = False
    for paragraph in doc.paragraphs:
        text = (paragraph.text or "").strip()
        has_drawing = bool(
            paragraph._element.findall(
                ".//{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}inline"
            )
        )
        if text.startswith("Checklist"):
            assert paragraph.alignment == centered
            title_ok = True
        if text.startswith("Imagem ") or has_drawing:
            assert paragraph.alignment == centered
    assert title_ok


def build_day(day: str):
    cfg = DAYS[day]
    shots = ROOT / "screenshots" / cfg["folder"]
    out = ROOT / f"Checklist-610-Dezembro-{day}.docx"
    topics = cfg["topics"]
    images = cfg["images"]
    assert len(topics) >= 7
    hashes = set()
    for filename, _ in images:
        path = shots / filename
        assert path.exists(), path
        digest = hashlib.md5(path.read_bytes()).hexdigest()
        assert digest not in hashes, filename
        hashes.add(digest)

    doc = Document(str(TEMPLATE))
    body = doc.element.body
    for child in list(body):
        if child.tag == f'{{{NSMAP["w"]}}}sectPr':
            continue
        body.remove(child)

    header = doc.add_paragraph()
    header.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_text(header, "Checklist", 22, bold=True).add_break()
    header._p.append(hr_run())
    login = header.add_run()
    login.font.size = Pt(11)
    login.font.name = "Calibri"
    login.add_break()
    login.add_text("Projeto: 610 — Wilson (Quiz Intelligence)")
    login.add_break()
    login.add_text(f"Link: {DEPLOY}")
    login.add_break()
    login.add_text("Firebase: wilson-4613f (borderless pc1)")
    login.add_break()
    login.add_text("Demo Premium: demo@quizintelligence.app")
    login.add_break()
    login.add_text("Senha demo: DemoPremium610!")
    login.add_break()
    login.add_text("Admin demo: admin@quizintelligence.app / AdminDemo610!")
    login.add_break()
    header._p.append(hr_run())

    for index, topic in enumerate(topics, start=1):
        topic_block(doc, index, *topic)

    images_title = doc.add_paragraph()
    images_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    jump = images_title.add_run()
    jump.add_break(WD_BREAK.PAGE)
    add_text(images_title, "Imagens", 15, bold=True)

    labels = []
    for index, (filename, caption) in enumerate(images, start=1):
        label = f"Imagem {index} — {caption}"
        labels.append(label)
        caption_paragraph = doc.add_paragraph()
        caption_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        add_text(caption_paragraph, label, 13, bold=True)
        picture = doc.add_paragraph()
        picture.alignment = WD_ALIGN_PARAGRAPH.CENTER
        image_path = shots / filename
        ratio = png_ratio(image_path)
        width = Cm(4.5) if ratio > 2.5 else Cm(15.5)
        picture.add_run().add_picture(str(image_path), width=width)

    doc.save(out)
    scrub_docx(out)
    assert_no_template_leak(out)
    assert_document(out, labels)
    (shots / "labels.json").write_text(json.dumps(labels, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Saved", out)
    return out


def drive_service():
    creds = Credentials.from_authorized_user_file(
        str(TOKEN),
        scopes=["https://www.googleapis.com/auth/drive"],
    )
    if creds.expired and creds.refresh_token:
        creds.refresh(Request())
    return build("drive", "v3", credentials=creds, cache_discovery=False)


def list_children(service, parent):
    files = []
    page = None
    while True:
        resp = (
            service.files()
            .list(
                q=f"'{parent}' in parents and trashed=false",
                fields="nextPageToken, files(id,name,mimeType)",
                pageSize=200,
                pageToken=page,
                supportsAllDrives=True,
                includeItemsFromAllDrives=True,
            )
            .execute()
        )
        files.extend(resp.get("files", []))
        page = resp.get("nextPageToken")
        if not page:
            break
    return files


def find_named(files, name: str):
    for f in files:
        if f["name"].lower() == name.lower():
            return f
    return None


def ensure_folder(service, parent, name):
    existing = find_named(list_children(service, parent), name)
    if existing:
        return existing["id"]
    meta = {
        "name": name,
        "mimeType": "application/vnd.google-apps.folder",
        "parents": [parent],
    }
    created = (
        service.files()
        .create(body=meta, fields="id", supportsAllDrives=True)
        .execute()
    )
    return created["id"]


def find_project_610(service):
    resp = (
        service.files()
        .list(
            q="name contains '610' and mimeType='application/vnd.google-apps.folder' and trashed=false",
            fields="files(id,name)",
            pageSize=50,
            supportsAllDrives=True,
            includeItemsFromAllDrives=True,
        )
        .execute()
    )
    for f in resp.get("files", []):
        if f["name"].startswith("610") or "610" in f["name"]:
            return f
    raise RuntimeError("Pasta 610 não encontrada no Drive")


def upload_checklist(service, day_folder_id, path: Path):
    for f in list_children(service, day_folder_id):
        if f["name"].startswith("Checklist 610") or f["name"].startswith("Checklist-610"):
            service.files().update(fileId=f["id"], body={"trashed": True}, supportsAllDrives=True).execute()
    media = MediaFileUpload(
        str(path),
        mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        resumable=True,
    )
    meta = {
        "name": "Checklist 610",
        "parents": [day_folder_id],
    }
    created = (
        service.files()
        .create(body=meta, media_body=media, fields="id,name", supportsAllDrives=True)
        .execute()
    )
    return created


def main():
    built = {day: build_day(day) for day in DAYS}
    service = drive_service()
    project = find_project_610(service)
    print("Projeto Drive:", project["name"], project["id"])
    children = list_children(service, project["id"])
    checklist_folder = find_named(children, "checklist") or find_named(children, "checklists")
    base_id = checklist_folder["id"] if checklist_folder else project["id"]
    if checklist_folder:
        print("Usando pasta", checklist_folder["name"])
    base_children = list_children(service, base_id)
    year = find_named(base_children, "2026")
    month_parent = year["id"] if year else base_id
    if year:
        month_parent_children = list_children(service, month_parent)
    else:
        month_parent_children = base_children
    month = (
        find_named(month_parent_children, MONTH_NAME)
        or find_named(month_parent_children, MONTH_NAME.capitalize())
        or find_named(month_parent_children, "12")
        or find_named(month_parent_children, "12 - Dez")
    )
    if month:
        month_id = month["id"]
        print("Mês:", month["name"])
    else:
        month_id = ensure_folder(service, month_parent, MONTH_NAME)
        print("Criado mês", MONTH_NAME)

    for day, path in built.items():
        # pastas 04/12 e 07/12 (virada dezembro)
        day_names = [day, f"{day}/12", f"{day}-12"]
        day_id = None
        kids = list_children(service, month_id)
        for name in day_names:
            found = find_named(kids, name)
            if found:
                day_id = found["id"]
                print("Pasta dia:", found["name"])
                break
        if not day_id:
            day_id = ensure_folder(service, month_id, day)
            print("Criado dia", day)
        uploaded = upload_checklist(service, day_id, path)
        print("Upload", day, uploaded["id"], uploaded["name"])


if __name__ == "__main__":
    main()
