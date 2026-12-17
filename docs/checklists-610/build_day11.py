#!/usr/bin/env python3
"""Um checklist 610 no dia 11/12/2026: 21 tópicos do produto."""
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
DEPLOY = "https://purequiz.web.app"
MONTH_ID = "1paHEm6YPMI3yLlNQAbhH6h2ZTSIHaWqq"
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

TOPICS_21 = [
    (
        "Rodada de 12 perguntas",
        "Cada sessão passa a ter 12 perguntas, no lugar de 10 mais um bloco bônus.",
        ["scoringConfig.mainQuestions = 12", "Sem fase geral no final"],
        ["Partida mais direta", "Mesma regra em tema único ou misto"],
    ),
    (
        "5 segundos por pergunta",
        "O cronômetro visível desce de 5 a 0. No zero, a resposta segue mesmo sem clique.",
        ["Badge 5s no topo do quiz", "Avanço automático"],
        ["Ritmo de jogo claro", "Não trava a rodada"],
    ),
    (
        "Fim do bloco geral",
        "As perguntas extras de outra matéria no final da sessão saíram do fluxo.",
        ["bonusQuestionIds vazio", "Status vai direto para concluído"],
        ["O quiz termina nas 12", "Sem órbita bônus"],
    ),
    (
        "Todos os temas",
        "Além de Esporte, Política, Matemática, Geografia e História, dá para jogar os cinco juntos.",
        ["Card Todos os temas", "Setup com a opção mista"],
        ["Uma entrada só", "Não precisa escolher um universo"],
    ),
    (
        "Temas separados continuam",
        "Quem quiser só História, só Esporte ou outro tema ainda escolhe no select.",
        ["Lista oficial das 5 categorias", "Link direto por categoria"],
        ["Os dois modos convivem", "O misto não apaga o tema único"],
    ),
    (
        "Pergunta 1 de 12",
        "O cabeçalho do quiz mostra o índice sobre 12 e o texto de que não há bloco geral.",
        ["Barra de progresso", "Confirmar resposta"],
        ["O jogador sabe o tamanho da rodada", "O tempo fica visível"],
    ),
    (
        "Site no ar em pure-wilson",
        "O build desta rodada está publicado em https://pure-wilson.web.app.",
        ["Firebase Hosting do projeto wilson-4613f", "Site pure-wilson"],
        ["URL com pure no nome", "Cliente abre sem localhost"],
    ),
    (
        "Feedback Bom a partir de 8",
        "No fim da rodada o selo aparece pelo número de acertos, com texto curto.",
        ["8 acertos: Bom", "Mensagem de base sólida"],
        ["O jogador entende o nível", "Não fica só um número solto"],
    ),
    (
        "Muito bom e Excelente",
        "9 acertos vira Muito bom. 10 acertos vira Excelente, com frase de leitura precisa.",
        ["9: Muito bom", "10: Excelente"],
        ["Escala fácil de lembrar", "Exemplo visível na conclusão"],
    ),
    (
        "Excepcional de 11 a 12",
        "Onze ou doze acertos recebem o selo Excepcional, o topo da escala.",
        ["11 a 12 acertos", "Frase de nível mais alto"],
        ["Quase perfeito tem nome", "Fecha a escala combinada"],
    ),
    (
        "Escala escrita na tela",
        "Abaixo do selo fica a legenda: 8 Bom, 9 Muito bom, 10 Excelente, 11 a 12 Excepcional.",
        ["Legenda fixa", "Banner em destaque"],
        ["O exemplo não depende de memória", "O resultado da rodada fica na frente"],
    ),
    (
        "Planos saíram do menu",
        "O link Planos não aparece mais no header. A rota /planos volta para o início.",
        ["Header: Como funciona e Categorias", "Sem item Planos"],
        ["Navegação mais curta", "Menos desvio comercial no topo"],
    ),
    (
        "Relatórios saíram da área logada",
        "No histórico logado não há mais atalho de relatório ou desbloqueio.",
        ["Lista de sessões", "Sem link Relatório"],
        ["A área logada não vira central de relatórios", "O histórico fica só o rastro da sessão"],
    ),
    (
        "Categorias com o misto na frente",
        "A grade abre com Todos os temas e segue com os cinco universos separados.",
        ["Página /categorias", "Busca continua valendo"],
        ["O modo novo aparece primeiro", "Os temas antigos permanecem"],
    ),
    (
        "Nome do deploy com pure",
        "O Hosting principal desta entrega é pure-wilson.web.app. O id pure sozinho já estava reservado no Firebase.",
        ["Site criado: pure-wilson", "firebase.json aponta o site"],
        ["O nome pure entra na URL", "Não quebra o projeto wilson-4613f"],
    ),
    (
        "Projeto Firebase segue o mesmo",
        "A troca é do site de Hosting, não do projeto. Console continua wilson-4613f.",
        ["Projeto 610-Wilson", "Deploy hosting[pure-wilson]"],
        ["Dados e auth no mesmo projeto", "Só a URL pública mudou"],
    ),
    (
        "Fallback de 12 perguntas",
        "Se a API não devolver 12 perguntas únicas do modo pedido, a sessão usa o banco local de 12, sem bônus.",
        ["Tema único ou todos os temas", "Sem bloco geral no fallback"],
        ["A regra de 12 não depende do lote antigo", "O jogador não cai em 5+bônus"],
    ),
    (
        "Todos os temas no código da API",
        "O start-quiz mistura as cinco categorias e não gera bônus.",
        ["categoryId all", "bonusCount 0"],
        ["Contrato pronto para a API", "O site se protege se o lote vier curto"],
    ),
    (
        "Banner de conclusão com placar",
        "A tela final mostra o selo e a contagem de acertos da rodada.",
        ["Banner de conclusão", "Contagem de acertos"],
        ["O resultado fica na frente", "Não depende só do número solto"],
    ),
    (
        "Como funciona e FAQ no ar",
        "As páginas institucionais continuam no menu no host novo.",
        ["/como-funciona", "/faq"],
        ["Apoio ao jogador permanece", "Sem depender da página de planos"],
    ),
    (
        "Busca na grade de categorias",
        "Na página de categorias a busca filtra os cards sem sair da grade.",
        ["Campo de busca", "Filtro por nome do tema"],
        ["Acha o tema rápido", "O misto e os cinco universos seguem listados"],
    ),
]

DAYS = {
    "11": {
        "folder": "11-1",
        "drive_name": "Checklist 610",
        "topics": TOPICS_21,
        "images": [
            ("01-page-full.png", "Landing com 12 perguntas e 5 segundos"),
            ("02-detalhe-todos.png", "Detalhe — card Todos os temas"),
            ("03-detalhe-setup.png", "Detalhe — setup da rodada mista"),
            ("04-detalhe-timer.png", "Detalhe — pergunta 1 de 12 com 5s"),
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
    return int.from_bytes(data[20:24], "big") / int.from_bytes(data[16:20], "big")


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
    return len(root.findall(".//{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}inline"))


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


def build_day(key: str) -> Path:
    cfg = DAYS[key]
    shots = ROOT / "screenshots" / cfg["folder"]
    out = ROOT / f"Checklist-610-Dezembro-{key}.docx"
    assert len(cfg["topics"]) >= 7
    hashes = set()
    for filename, _ in cfg["images"]:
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
    login.add_text("Firebase: wilson-4613f · site pure-wilson")
    login.add_break()
    login.add_text("Demo Premium: demo@quizintelligence.app")
    login.add_break()
    login.add_text("Senha demo: DemoPremium610!")
    login.add_break()
    header._p.append(hr_run())
    for index, topic in enumerate(cfg["topics"], start=1):
        topic_block(doc, index, *topic)
    images_title = doc.add_paragraph()
    images_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    jump = images_title.add_run()
    jump.add_break(WD_BREAK.PAGE)
    add_text(images_title, "Imagens", 15, bold=True)
    labels = []
    for index, (filename, caption) in enumerate(cfg["images"], start=1):
        label = f"Imagem {index} — {caption}"
        labels.append(label)
        caption_paragraph = doc.add_paragraph()
        caption_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        add_text(caption_paragraph, label, 13, bold=True)
        picture = doc.add_paragraph()
        picture.alignment = WD_ALIGN_PARAGRAPH.CENTER
        image_path = shots / filename
        width = Cm(4.5) if png_ratio(image_path) > 2.5 else Cm(15.5)
        picture.add_run().add_picture(str(image_path), width=width)
    doc.save(out)
    scrub_docx(out)
    assert_no_template_leak(out)
    assert_document(out, labels)
    (shots / "labels.json").write_text(json.dumps(labels, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Saved", out)
    return out


def drive_service():
    creds = Credentials.from_authorized_user_file(str(TOKEN), scopes=["https://www.googleapis.com/auth/drive"])
    if creds.expired and creds.refresh_token:
        creds.refresh(Request())
    return build("drive", "v3", credentials=creds, cache_discovery=False)


def list_children(service, parent):
    files, page = [], None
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


def ensure_folder(service, parent, name):
    for f in list_children(service, parent):
        if f["name"].lower() == name.lower():
            return f["id"]
    created = (
        service.files()
        .create(
            body={"name": name, "mimeType": "application/vnd.google-apps.folder", "parents": [parent]},
            fields="id",
            supportsAllDrives=True,
        )
        .execute()
    )
    return created["id"]


def upload(service, day_id, path: Path, drive_name: str):
    for f in list_children(service, day_id):
        if f["name"].lower() == drive_name.lower():
            service.files().update(fileId=f["id"], body={"trashed": True}, supportsAllDrives=True).execute()
    media = MediaFileUpload(
        str(path),
        mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        resumable=True,
    )
    created = (
        service.files()
        .create(
            body={"name": drive_name, "parents": [day_id]},
            media_body=media,
            fields="id,name",
            supportsAllDrives=True,
        )
        .execute()
    )
    return created


def trash_extra_checklists(service, day_id: str, keep_name: str) -> None:
    keep = keep_name.lower()
    for f in list_children(service, day_id):
        name = (f.get("name") or "").lower()
        if name == keep:
            continue
        if "checklist" in name and "610" in name:
            service.files().update(fileId=f["id"], body={"trashed": True}, supportsAllDrives=True).execute()
            print("Trash", f["name"], f["id"])


def main():
    assert len(TOPICS_21) == 21
    built = {key: build_day(key) for key in DAYS}
    service = drive_service()
    day_id = ensure_folder(service, MONTH_ID, "11")
    print("Pasta dia", day_id)
    trash_extra_checklists(service, day_id, "Checklist 610")
    for key, path in built.items():
        uploaded = upload(service, day_id, path, DAYS[key]["drive_name"])
        print("Upload", DAYS[key]["drive_name"], uploaded["id"])


if __name__ == "__main__":
    main()
