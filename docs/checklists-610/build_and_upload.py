#!/usr/bin/env python3
"""Gera e sobe checklists 610 (dias 25, 26, 27, 30/11/2026)."""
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
    "25": {
        "folder": "25",
        "topics": [
            (
                "Estrutura monorepo Quiz Intelligence",
                "Repositório 610-Wilson criado com apps/web, functions, packages e docs Spec-Driven.",
                ["Workspaces npm", "packages/config, contracts e domain"],
                ["Base modular para evolução", "Config comercial centralizada"],
            ),
            (
                "Pesquisa e PROJECT_CONTEXT",
                "Documentos de pesquisa competitiva e contexto consolidado para o time.",
                ["docs/research/*", "docs/PROJECT_CONTEXT.md"],
                ["Decisões rastreáveis", "Design não genérico"],
            ),
            (
                "Direção visual Atlas Noturno",
                "Comparação de três direções e escolha fundamentada com tokens tipográficos.",
                ["Fraunces + Source Sans 3", "Paleta tinta/papel/cobre"],
                ["Identidade própria", "Tema mobile-first"],
            ),
            (
                "Especificações e ADRs",
                "Requirements, design técnico, data model, threat model e ADRs 001–004.",
                ["REQ-AUTH/QUIZ/SCORE/BILLING/AI/SEC", "Matriz de rastreabilidade"],
                ["Aceitação verificável", "Paywall estrutural documentado"],
            ),
            (
                "Motor score.v1",
                "Pontuação, créditos e máquina de estados com testes determinísticos.",
                ["Vitest T03–T07 T31 T33", "Bônus só no índice geral"],
                ["Sem QI/percentil inventado", "Progresso 0–100%"],
            ),
            (
                "Banco editorial de 180 perguntas",
                "Fixtures equilibradas em 18 categorias com status editorial-demo.",
                ["tests/fixtures/questions.json", "Sem gabarito no fluxo free"],
                ["Cliente testa o quiz completo", "IA marcada como em desenvolvimento"],
            ),
            (
                "Landing publicada no Hosting",
                "SPA no Firebase Hosting wilson-4613f com banner DEMO e aviso de IA.",
                [DEPLOY, "robots.txt e sitemap públicos"],
                ["URL oficial para o cliente", "Ambiente simulado explícito"],
            ),
        ],
        "images": [
            ("01-page-full.png", "Landing publicada"),
            ("02-detalhe-hero.png", "Detalhe — hero Atlas intelectual"),
            ("03-detalhe-ia.png", "Detalhe — aviso IA em desenvolvimento"),
            ("04-detalhe-nav.png", "Detalhe — navegação pública"),
        ],
    },
    "26": {
        "folder": "26",
        "topics": [
            (
                "Autenticação Firebase Email/Senha",
                "Cadastro, login e recuperação integrados ao projeto wilson-4613f.",
                ["Auth client SDK", "Contas seed demo e admin"],
                ["Cliente entra sem setup local", "Fluxo real de autenticação"],
            ),
            (
                "Conta Premium de demonstração",
                "Entitlement Premium por e-mail seedado para liberar relatórios sem pagamento.",
                ["demo@quizintelligence.app", "Badge Premium no dashboard"],
                ["Demonstração comercial sem cobrança", "Paywall preservado para free"],
            ),
            (
                "Dashboard de participação",
                "Indicadores free de sessões e categorias exploradas sem vazar desempenho pago.",
                ["Sessões concluídas", "Categorias exploradas"],
                ["Gamificação sem compulsão", "Separação free/premium"],
            ),
            (
                "Exploração de 18 categorias",
                "Grade de categorias com identidade visual e atalho para iniciar quiz.",
                ["categoriesSeed em packages/config", "Rota /categorias"],
                ["Cobertura ampla de saberes", "Entrada rápida no fluxo"],
            ),
            (
                "Planos com preços simulados",
                "Free, avulso e Premium com valores centralizados e rotulados como simulados.",
                ["productsSimulated", "Sem preço hardcoded como fonte de verdade"],
                ["Transparência comercial", "Pronto para trocar valores"],
            ),
            (
                "Firestore rules default deny",
                "Coleções privadas para resultados, relatórios, entitlements e gabaritos.",
                ["firestore.rules", "Deploy rules no projeto"],
                ["Paywall estrutural", "Cliente não escreve pontuação"],
            ),
            (
                "Cloud Functions contrato local",
                "Funções de sessão, relatório protegido, webhook mock e geração IA preparadas.",
                ["functions/src/index.ts", "MockPaymentProvider bloqueado em PRODUCTION"],
                ["Arquitetura pronta para Blaze", "Sem upgrade automático"],
            ),
        ],
        "images": [
            ("01-page-full.png", "Dashboard Premium demo"),
            ("02-detalhe-dashboard.png", "Detalhe — cards de participação"),
            ("03-detalhe-categorias.png", "Detalhe — grade de categorias"),
            ("04-detalhe-planos.png", "Detalhe — planos simulados"),
        ],
    },
    "27": {
        "folder": "27",
        "topics": [
            (
                "Jornada completa de quiz",
                "10 perguntas da categoria + 5 bônus sem feedback de acerto/erro durante a sessão.",
                ["Máquina CREATED→COMPLETED", "Retomada local no DEMO"],
                ["Fluxo jogável de ponta a ponta", "Sem revelar desempenho prematuro"],
            ),
            (
                "Conclusão e paywall seguro",
                "Conclusão confirma participação; paywall comunica valor sem inventar resultado pessoal.",
                ["Página de paywall", "Checkout simulado sem liberação local"],
                ["Sem percentis falsos", "Sucesso no browser não libera relatório"],
            ),
            (
                "Relatório individual Premium",
                "Pontuação, taxa de acertos, explicações e algoritmo score.v1 para conta demo.",
                ["buildProtectedResult", "Somente com entitlement"],
                ["Cliente vê o produto pago", "Dados não vazam no free"],
            ),
            (
                "Atlas de conhecimento",
                "Radar Recharts e créditos por categoria no mapa Premium.",
                ["Rota /app/mapa", "Gráfico real, não imagem estática"],
                ["Metáfora de universo de saberes", "Evidência visual de progresso"],
            ),
            (
                "Assinatura e status Premium",
                "Tela de gerenciamento com status seedado e planos simulados.",
                ["/app/assinatura", "Fonte seed/firestore"],
                ["Demonstração da vigência", "Base para provedor real"],
            ),
            (
                "Correção de resolução de perguntas",
                "Busca da pergunta atual por ID evita falha no bônus e conclui as 15 respostas.",
                ["getPublic(id)", "Redeploy Hosting"],
                ["Sessão completa estável", "Relatório gerável"],
            ),
            (
                "Verificação no navegador real",
                "Login demo, quiz até conclusão e captura de evidências no site publicado.",
                [DEPLOY, "Screenshots do dia 27"],
                ["Evidência reproduzível", "QA visual do fluxo Premium"],
            ),
        ],
        "images": [
            ("01-page-full.png", "Conclusão da sessão"),
            ("02-detalhe-relatorio.png", "Detalhe — relatório individual"),
            ("03-detalhe-atlas.png", "Detalhe — atlas/radar"),
            ("04-detalhe-assinatura.png", "Detalhe — status Premium"),
        ],
    },
    "30": {
        "folder": "30",
        "topics": [
            (
                "Setup de quiz configurável",
                "Seleção de categoria com aviso explícito de relatório pago antes de iniciar.",
                ["/app/quiz/setup", "18 opções"],
                ["Expectativa correta do cliente", "Entrada clara na sessão"],
            ),
            (
                "Página Como funciona",
                "Passo a passo da jornada intelectual e política de feedback.",
                ["7 etapas descritas", "Sem urgência artificial"],
                ["Onboarding transparente", "Confiança comercial"],
            ),
            (
                "FAQ e documentos legais minuta",
                "FAQ, privacidade e termos como minutas sujeitas a revisão jurídica.",
                ["/faq /privacidade /termos", "Sem alegação de conformidade definitiva"],
                ["Base LGPD preparada", "Comunicação honesta"],
            ),
            (
                "Painel administrativo DEMO",
                "Admin por e-mail seedado com visão de categorias, pontuação e flags.",
                ["admin@quizintelligence.app", "/admin"],
                ["Operação editorial visível", "IA ainda desabilitada"],
            ),
            (
                "Harness verify e testes",
                "Vitest de domínio/segurança/holdout e verify do bundle sem segredos.",
                ["npm test", "scripts/verify-bundle.ts"],
                ["Hard gates locais", "Mock bloqueado em PRODUCTION"],
            ),
            (
                "Documentação de integrações futuras",
                "Guias Firebase, Spark→Blaze, OpenAI, pagamento e secrets.",
                ["docs/integrations/*", "DEPLOYMENT_CHECKLIST"],
                ["Handoff sem reconstruir arquitetura", "Sem pedir segredo no chat"],
            ),
            (
                "Publicação GitHub e Drive",
                "Repositório privado 610-wilson e checklists 25/26/27/30 no Drive do projeto 610.",
                ["BorderlessPc2/610-wilson", "Checklist 610 por dia"],
                ["Código e evidências entregues", "Cliente acessa URL + demo"],
            ),
        ],
        "images": [
            ("01-page-full.png", "Setup do quiz"),
            ("02-detalhe-setup.png", "Detalhe — configuração de categoria"),
            ("03-detalhe-como.png", "Detalhe — como funciona"),
            ("04-detalhe-faq.png", "Detalhe — FAQ"),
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
    add_text(heading, f"{number}. {title}", 17, bold=True)
    paragraph = doc.add_paragraph()
    add_text(paragraph, body, 15)
    for diamond in diamonds:
        line = doc.add_paragraph()
        add_text(line, f"🔹 {diamond}", 15)
    benefits_title = doc.add_paragraph()
    add_text(benefits_title, "✔️ Benefícios:", 15, bold=True)
    for benefit in benefits:
        line = doc.add_paragraph()
        add_text(line, benefit, 15)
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
    out = ROOT / f"Checklist-610-Novembro-{day}.docx"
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
    add_text(images_title, "Imagens", 17, bold=True)

    labels = []
    for index, (filename, caption) in enumerate(images, start=1):
        label = f"Imagem {index} — {caption}"
        labels.append(label)
        caption_paragraph = doc.add_paragraph()
        caption_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        add_text(caption_paragraph, label, 15, bold=True)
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
        find_named(month_parent_children, "novembro")
        or find_named(month_parent_children, "Novembro")
        or find_named(month_parent_children, "11")
        or find_named(month_parent_children, "11 - Nov")
    )
    if month:
        month_id = month["id"]
        print("Mês:", month["name"])
    else:
        month_id = ensure_folder(service, month_parent, "novembro")
        print("Criado mês novembro")

    for day, path in built.items():
        day_id = ensure_folder(service, month_id, day)
        uploaded = upload_checklist(service, day_id, path)
        print("Upload", day, uploaded["id"], uploaded["name"])


if __name__ == "__main__":
    main()
