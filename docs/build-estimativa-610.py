#!/usr/bin/env python3
"""Estimativa Quiz Intelligence (610) · só Robusta 7 dias · dia 07 + estimativa.

Escopo atualizado: admin de influenciadores + códigos, comissão, bônus/pagamento
por resultado (reunião) e gateway Asaas.
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import urllib.parse
import urllib.request
from pathlib import Path

from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt

TEMPLATE = Path("/home/eduardo/Downloads/Estimativa_433.docx")
OUT_PATH = Path(__file__).resolve().parent / "Estimativa-610.docx"

MVP_TOTAL = 0
ROBUSTA_TOTAL = 7

MODULE_STARTS = [11, 17, 23, 29, 35, 41, 47]
RESUMO_HEADER = 57
RESUMO_MVP_TITLE = 58
RESUMO_MVP_BODY = 59
RESUMO_ROBUSTA_TITLE = 60
RESUMO_ROBUSTA_BODY = 61
DISCLAIMER_START = 98
DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

DAY_FOLDER_ID = "1O2Y0xD6RzzJcSh09MQmrmXwUtudODdHG"  # 610/2026/dezembro/07
DOC_DRIVE_NAME = "Estimativa 610"
DAY_FOLDER_NAME = "07 + estimativa"


def fmt_days(n: float) -> str:
    if float(n).is_integer():
        n_i = int(n)
        return f"{n_i} dia" if n_i == 1 else f"{n_i} dias"
    return f"{n:g} dias"


META = {
    "visao": (
        "Quiz Intelligence já tem portal demo, 5 categorias oficiais, quiz "
        "convidado, paywall de relatório e IA gerando perguntas na hora. "
        "Esta estimativa Robusta (7 dias úteis, sem faixa MVP) fecha a operação "
        "comercial acordada em reunião: painel admin para cadastrar influenciadores "
        "e gerar códigos de cadastro com comissão; motor de bônus e pagamento "
        "conforme resultados obtidos pelo usuário; e gateway Asaas para cobrar "
        "relatório/Premium e liquidar comissões de forma rastreável."
    ),
    "robusta_txt": (
        f"{fmt_days(ROBUSTA_TOTAL)} úteis para entregar admin de influenciadores "
        "com códigos e comissão, regras de bônus/pagamento por resultado, "
        "integração Asaas (checkout + webhooks) e endurecimento de produção."
    ),
    "resumo_robusta": (
        "Admin cadastra influenciador e emite códigos; indicação gera comissão "
        "no pagamento; bônus e liberação de valor seguem o desempenho da sessão; "
        "Asaas processa cobrança e eventos; produto sobe sem mock de pagamento."
    ),
    "modules": [
        {
            "title": "1- Admin: influenciadores e códigos de cadastro",
            "desc": (
                "Seção administrativa para cadastrar influenciadores, gerar códigos "
                "únicos de indicação e controlar status (ativo/pausado)."
            ),
            "bullets": [
                "Tela admin: CRUD de influenciador (nome, contato, % comissão, status)",
                "Geração de códigos de cadastro (único, expiração opcional, limite de usos)",
                "Vínculo código → influenciador e listagem/revogação no painel",
                "Cadastro do usuário final aceita código (query/campo) e grava referral",
                "Rules: só admin gerencia influenciadores; código não vaza dados sensíveis",
            ],
            "robusta_bullets": [
                "Histórico de códigos emitidos e usos por código",
                "Bloqueio automático de código esgotado ou expirado",
            ],
            "mvp": 0,
            "robusta": 1.5,
        },
        {
            "title": "2- Comissão do influenciador",
            "desc": (
                "Quando o indicado paga (relatório/Premium), o influenciador "
                "acumula comissão configurável e vê o extrato no próprio painel."
            ),
            "bullets": [
                "Motor de atribuição: uid do indicado carrega influencerId/código",
                "Evento de pagamento gera lançamento de comissão (valor × %)",
                "Saldo a pagar / pago / cancelado com idempotência por chargeId",
                "Painel do influenciador: códigos, conversões e comissões",
                "Admin: marcar comissão como liquidada (manual ou via Asaas)",
            ],
            "robusta_bullets": [
                "Anti-fraude leve (autoindicação e abuso de código)",
                "Exportação simples do extrato de comissões",
            ],
            "mvp": 0,
            "robusta": 1.5,
        },
        {
            "title": "3- Bônus e pagamento por resultados",
            "desc": (
                "Implementar as lógicas da reunião: ganho de bônus e liberação/"
                "precificação conforme resultados obtidos na sessão (score, "
                "acertos, categorias), sem inventar QI fictício."
            ),
            "bullets": [
                "Regras de bônus pós-sessão (faixas por acerto/pontuação acordadas)",
                "Pagamento/desbloqueio amarrado ao resultado (relatório só após entitlement)",
                "Créditos/recompensas derivados do score.v1 já existente (determinístico)",
                "Registro auditável: sessão → resultado → elegibilidade de bônus",
                "UI do resultado reforçando o que foi conquistado antes/depois do pagamento",
            ],
            "robusta_bullets": [
                "Tabela admin de faixas de bônus editável (sem redeploy)",
                "Simulador interno: dado um score, mostra bônus/comissão esperados",
            ],
            "mvp": 0,
            "robusta": 1.0,
        },
        {
            "title": "4- Gateway Asaas (cobrança e webhooks)",
            "desc": (
                "Substituir o checkout simulado pelo Asaas: criar cobrança, "
                "confirmar pagamento e liberar relatório/Premium."
            ),
            "bullets": [
                "Integração Asaas (sandbox → produção): cliente, cobrança Pix/cartão",
                "Checkout do relatório avulso e planos Premium no fluxo atual",
                "Webhook assinado: pagamento confirmado → entitlement + comissão",
                "Idempotência de eventos e reconciliação básica por paymentId",
                "Remover mock em APP_ENV=PRODUCTION (boot falha se Asaas ausente)",
            ],
            "robusta_bullets": [
                "Estorno/cancelamento refletindo entitlement e comissão",
                "Logs operacionais de falha de webhook com reprocessamento",
            ],
            "mvp": 0,
            "robusta": 2.0,
        },
        {
            "title": "5- Persistência, segurança, QA e go-live",
            "desc": (
                "Fechar dados no Firestore, rules e smoke ponta a ponta do funil "
                "influenciador → cadastro → quiz → Asaas → comissão/bônus."
            ),
            "bullets": [
                "Coleções: influencers, codes, referrals, commissions, payments",
                "Rules: admin, influenciador (só o próprio) e usuário final",
                "Smoke: código → conta → quiz → pagar Asaas sandbox → relatório + comissão",
                "Flags PRODUCTION sem banner DEMO de pagamento mock",
                "Deploy Hosting/API + checklist de secrets Asaas",
            ],
            "robusta_bullets": [
                "Runbook curto de suporte (código inválido, webhook atrasado)",
            ],
            "mvp": 0,
            "robusta": 1.0,
        },
    ],
}


def set_text(p, text: str, bold: bool = False, size: int | None = 15):
    p.text = text
    for run in p.runs:
        run.bold = bold
        if size:
            run.font.size = Pt(size)


def set_label_value(p, label: str, value: str, size: int = 15):
    p.text = ""
    r1 = p.add_run(label)
    r1.bold = True
    r1.font.size = Pt(size)
    r2 = p.add_run(value)
    r2.bold = False
    r2.font.size = Pt(size)


def set_mvp_robusta_lines(p, mvp: float, robusta: float, size: int = 15):
    p.text = ""
    lines = []
    if mvp > 0:
        lines.append(("☑️ MVP: ", fmt_days(mvp)))
    if robusta > 0:
        lines.append(("✅ Robusta: ", fmt_days(robusta)))
    for i, (lab, val) in enumerate(lines):
        if i:
            p.add_run("\n")
        r1 = p.add_run(lab)
        r1.bold = True
        r1.font.size = Pt(size)
        r2 = p.add_run(val)
        r2.bold = False
        r2.font.size = Pt(size)


def add_page_break_before(p):
    r = OxmlElement("w:r")
    br = OxmlElement("w:br")
    br.set(qn("w:type"), "page")
    r.append(br)
    pPr = p._p.find(qn("w:pPr"))
    if pPr is not None:
        pPr.addnext(r)
    else:
        p._p.insert(0, r)


def keep_together(p):
    pPr = p._p.get_or_add_pPr()
    for tag in ("w:keepNext", "w:keepLines"):
        el = pPr.find(qn(tag))
        if el is None:
            pPr.append(OxmlElement(tag))


def build_doc(out_path: Path):
    modules = [m for m in META["modules"] if m["mvp"] > 0 or m["robusta"] > 0]
    assert abs(sum(m["mvp"] for m in modules) - MVP_TOTAL) < 1e-9
    assert abs(sum(m["robusta"] for m in modules) - ROBUSTA_TOTAL) < 1e-9, sum(
        m["robusta"] for m in modules
    )
    assert all(m["mvp"] > 0 or m["robusta"] > 0 for m in modules)
    assert all(m["mvp"] != 0 or m["robusta"] > 0 for m in modules)
    assert len(modules) <= len(MODULE_STARTS)
    # Nenhum módulo só com zero
    assert all(m["robusta"] > 0 for m in modules)

    shutil.copy(TEMPLATE, out_path)
    doc = Document(str(out_path))

    set_text(doc.paragraphs[0], "Estimativa em relação ao escopo do projeto", bold=True, size=17)
    set_text(
        doc.paragraphs[1],
        '(Versão "Robusta" com base no escopo gerado a partir das referências do projeto)',
        size=15,
    )
    set_text(doc.paragraphs[4], "1. Visão Geral", bold=True, size=17)
    set_text(doc.paragraphs[5], META["visao"], size=15)
    set_text(doc.paragraphs[6], "", size=15)
    set_label_value(doc.paragraphs[7], "Estimativa Robusta: ", META["robusta_txt"])
    set_text(doc.paragraphs[8], "", size=15)
    set_text(doc.paragraphs[10], "2. Módulos do Projeto", bold=True, size=17)

    used_starts = MODULE_STARTS[: len(modules)]
    for start, mod in zip(used_starts, modules):
        bullets = mod["bullets"]
        set_text(doc.paragraphs[start], mod["title"], bold=True, size=17)
        set_text(doc.paragraphs[start + 1], mod["desc"], size=15)
        set_text(doc.paragraphs[start + 2], "• " + "\n• ".join(bullets), size=15)
        if mod.get("robusta_bullets"):
            set_text(
                doc.paragraphs[start + 3],
                "✅ Robusta inclui também:\n"
                + "\n".join(f"• {b}" for b in mod["robusta_bullets"]),
                size=15,
            )
        else:
            set_text(doc.paragraphs[start + 3], "", size=15)
        set_mvp_robusta_lines(doc.paragraphs[start + 4], mod["mvp"], mod["robusta"])

    last = used_starts[-1] + 5
    for i in range(last, RESUMO_HEADER):
        if i < len(doc.paragraphs):
            set_text(doc.paragraphs[i], "", size=15)

    set_text(doc.paragraphs[RESUMO_HEADER], "3. Resumo das Estimativas", bold=True, size=17)
    set_text(doc.paragraphs[RESUMO_MVP_TITLE], "", size=15)
    set_text(doc.paragraphs[RESUMO_MVP_BODY], "", size=15)
    set_text(
        doc.paragraphs[RESUMO_ROBUSTA_TITLE],
        f"📌 Estimativa Robusta: {fmt_days(ROBUSTA_TOTAL)} úteis",
        size=15,
    )
    set_text(doc.paragraphs[RESUMO_ROBUSTA_BODY], META["resumo_robusta"], size=15)

    for i in range(RESUMO_ROBUSTA_BODY + 1, DISCLAIMER_START):
        if i < len(doc.paragraphs):
            set_text(doc.paragraphs[i], "", size=15)

    if DISCLAIMER_START < len(doc.paragraphs):
        add_page_break_before(doc.paragraphs[DISCLAIMER_START])
        for i in range(DISCLAIMER_START, min(DISCLAIMER_START + 5, len(doc.paragraphs))):
            keep_together(doc.paragraphs[i])

    full_text = "\n".join(p.text for p in doc.paragraphs)
    assert not re.search(r"(?:MVP|Robusta):\s*0(?:\s|dia|$)", full_text)
    assert "Estimativa MVP:" not in full_text
    assert "📌 Estimativa MVP:" not in full_text
    assert f"📌 Estimativa Robusta: {fmt_days(ROBUSTA_TOTAL)}" in full_text
    assert "Estimativa Robusta:" in full_text
    assert "Asaas" in full_text
    assert "influenciador" in full_text.lower() or "Influenciador" in full_text
    assert "11 dias" not in full_text
    assert "433" not in full_text
    assert "intelilaw" not in full_text.lower()
    assert "smartcity" not in full_text.lower()
    assert "alpr" not in full_text.lower()

    out_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(out_path))
    print(f"Saved {out_path}")
    for mod in modules:
        print(f"  {mod['title']}: Robusta {mod['robusta']}")
    print(f"TOTAL Robusta {ROBUSTA_TOTAL} (sem MVP)")
    return modules


def get_token() -> str:
    out = subprocess.check_output(
        [
            "gdbus",
            "call",
            "--session",
            "--dest",
            "org.gnome.OnlineAccounts",
            "--object-path",
            "/org/gnome/OnlineAccounts/Accounts/account_1786639014_0",
            "--method",
            "org.gnome.OnlineAccounts.OAuth2Based.GetAccessToken",
        ],
        text=True,
    )
    return re.search(r"'(ya29\.[^']+)'", out).group(1)


def drive_request(method, url, token, data=None, headers=None):
    h = {"Authorization": f"Bearer {token}"}
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, data=data, headers=h, method=method)
    with urllib.request.urlopen(req, timeout=120) as resp:
        body = resp.read()
        return json.loads(body) if body else {}


def drive_list(parent_id, token):
    files, page = [], None
    while True:
        params = {
            "q": f"'{parent_id}' in parents and trashed=false",
            "fields": "nextPageToken,files(id,name,mimeType,webViewLink)",
            "pageSize": "200",
            "supportsAllDrives": "true",
            "includeItemsFromAllDrives": "true",
        }
        if page:
            params["pageToken"] = page
        url = "https://www.googleapis.com/drive/v3/files?" + urllib.parse.urlencode(params)
        data = drive_request("GET", url, token)
        files.extend(data.get("files", []))
        page = data.get("nextPageToken")
        if not page:
            break
    return files


def rename_day_folder(token: str) -> dict:
    meta = drive_request(
        "PATCH",
        f"https://www.googleapis.com/drive/v3/files/{DAY_FOLDER_ID}"
        f"?supportsAllDrives=true&fields=id,name,webViewLink",
        token,
        data=json.dumps({"name": DAY_FOLDER_NAME}).encode(),
        headers={"Content-Type": "application/json"},
    )
    print("Pasta dia:", meta.get("name"), meta.get("webViewLink") or meta["id"])
    return meta


def trash_old_estimativas(parent_id: str, token: str) -> None:
    for f in drive_list(parent_id, token):
        n = (f.get("name") or "").lower()
        if n.startswith("estimativa 610") or n.startswith("estimativa-610"):
            drive_request(
                "PATCH",
                f"https://www.googleapis.com/drive/v3/files/{f['id']}?supportsAllDrives=true",
                token,
                data=json.dumps({"trashed": True}).encode(),
                headers={"Content-Type": "application/json"},
            )
            print("Trash:", f["name"])


def upload_docx(parent_id: str, path: Path, token: str) -> dict:
    meta = {"name": DOC_DRIVE_NAME, "parents": [parent_id]}
    boundary = "=======borderless610est======="
    body = (
        f"--{boundary}\r\n"
        f"Content-Type: application/json; charset=UTF-8\r\n\r\n"
        f"{json.dumps(meta)}\r\n"
        f"--{boundary}\r\n"
        f"Content-Type: {DOCX_MIME}\r\n\r\n"
    ).encode() + path.read_bytes() + f"\r\n--{boundary}--".encode()
    return drive_request(
        "POST",
        "https://www.googleapis.com/upload/drive/v3/files"
        "?uploadType=multipart&supportsAllDrives=true&fields=id,name,webViewLink",
        token,
        data=body,
        headers={"Content-Type": f"multipart/related; boundary={boundary}"},
    )


def main():
    build_doc(OUT_PATH)
    token = get_token()
    day = rename_day_folder(token)
    trash_old_estimativas(day["id"], token)
    up = upload_docx(day["id"], OUT_PATH, token)
    print("\nOK")
    print("Pasta:", day.get("webViewLink") or day["id"])
    print("Arquivo:", up.get("webViewLink") or up["id"])


if __name__ == "__main__":
    main()
