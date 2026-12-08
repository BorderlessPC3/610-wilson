#!/usr/bin/env python3
"""Estimativa Fintec de Pagamento · MVP 21 / Robusta 28 · Drive dia 07 + estimativa (610)."""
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
OUT_PATH = Path(__file__).resolve().parent / "Estimativa-Fintec-de-Pagamento.docx"

MVP_TOTAL = 21
ROBUSTA_TOTAL = 28

MODULE_STARTS = [11, 17, 23, 29, 35, 41, 47]
RESUMO_HEADER = 57
RESUMO_MVP_TITLE = 58
RESUMO_MVP_BODY = 59
RESUMO_ROBUSTA_TITLE = 60
RESUMO_ROBUSTA_BODY = 61
DISCLAIMER_START = 98
DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

DAY_FOLDER_ID = "1O2Y0xD6RzzJcSh09MQmrmXwUtudODdHG"  # 610/2026/dezembro/07 (+ estimativa)
DOC_DRIVE_NAME = "Estimativa Fintec de Pagamento"
DAY_FOLDER_NAME = "07 + estimativa"

META = {
    "visao": (
        "Fintech de pagamento para receber, movimentar e conciliar dinheiro: "
        "conta do merchant, carteira/saldo, Pix/boleto, checkout e links de cobrança, "
        "split de taxas, webhooks e painel operacional. "
        "Esta estimativa é o passo a passo de programação (backend + frontend + "
        "integrações) até um MVP em 21 dias úteis e uma Robusta em 28 dias úteis, "
        "com margens para bugs, homologação e hardening."
    ),
    "mvp_txt": (
        f"{MVP_TOTAL} dias úteis para um MVP programável de ponta a ponta: "
        "conta/KYC leve, carteira, Pix/boleto, checkout básico, split simples, "
        "painel merchant, webhooks e deploy com ambiente sandbox."
    ),
    "robusta_txt": (
        f"{ROBUSTA_TOTAL} dias úteis incluindo cartão/link avançado, conciliação "
        "rica, antifraude, API pública versionada, observabilidade, compliance "
        "operacional e go-live com checklist de produção."
    ),
    "resumo_mvp": (
        "Passo a passo MVP: (1) auth+KYC, (2) wallet/saldo, (3) Pix/boleto, "
        "(4) checkout/link, (5) taxas/split, (6) painel+webhooks, (7) segurança/QA/deploy. "
        "Resultado: merchant cria cobrança, recebe Pix/boleto, vê saldo e eventos."
    ),
    "resumo_robusta": (
        "Todo o MVP mais cartão/retenção, conciliação automática, antifraude, "
        "API para integradores, dashboards financeiros e operação pronta para produção."
    ),
    "modules": [
        {
            "title": "1- Fundação, conta e KYC leve",
            "desc": (
                "Base do produto e primeiro passo do código: monorepo, auth, "
                "cadastro do merchant e onboarding com KYC mínimo."
            ),
            "bullets": [
                "Passo 1: subir monorepo (web + API/functions) com TypeScript e ambientes DEMO/SANDBOX/PROD",
                "Passo 2: Auth (e-mail/senha ou magic link) + papéis merchant/admin",
                "Passo 3: Cadastro da empresa (razão, CNPJ/CPF, contatos) e status de conta",
                "Passo 4: KYC leve (upload docs + fila de revisão manual no admin)",
                "Passo 5: Shell do app (layout, navegação, banner de ambiente sandbox)",
                "Passo 6: Seed de merchants demo e regras de acesso iniciais",
            ],
            "robusta_bullets": [
                "Onboarding guiado com checklist de ativação",
                "Webhooks internos de mudança de status KYC",
                "Campos extras de compliance (PEP, endereço, sócios)",
            ],
            "mvp": 3,
            "robusta": 3,
        },
        {
            "title": "2- Carteira, saldo e ledger",
            "desc": (
                "Segundo passo: modelar o dinheiro. Ledger imutável, saldo "
                "disponível/a liberar e extrato do merchant."
            ),
            "bullets": [
                "Passo 1: Modelo de ledger (crédito/débito, moeda BRL, idempotency key)",
                "Passo 2: Conta wallet por merchant (disponível / bloqueado / a liquidar)",
                "Passo 3: Extrato com filtros por período e tipo de movimento",
                "Passo 4: Serviços de crédito/débito atômicos (transação no banco)",
                "Passo 5: Telas de saldo e últimos lançamentos no painel",
                "Passo 6: Testes unitários do ledger (saldo nunca negativo sem regra)",
            ],
            "robusta_bullets": [
                "Multi-carteira (operacional vs reserva)",
                "Exportação CSV/OFX do extrato",
                "Saldos por dia (snapshot) para conciliação",
            ],
            "mvp": 3,
            "robusta": 4,
        },
        {
            "title": "3- Pix e boleto (receber dinheiro)",
            "desc": (
                "Terceiro passo: integrar provedor de open finance/pagamentos "
                "para gerar cobranças Pix e boleto e confirmar via webhook."
            ),
            "bullets": [
                "Passo 1: Escolher e configurar provedor sandbox (chaves, webhooks)",
                "Passo 2: API interna createCharge (valor, descrição, expiração, payer)",
                "Passo 3: Gerar Pix (QR/copia-e-cola) e boleto (linha digitável/PDF)",
                "Passo 4: Webhook de status (criado → pago → expirado/cancelado)",
                "Passo 5: Ao pagar, lançar crédito no ledger e notificar o merchant",
                "Passo 6: Telas: nova cobrança, detalhe, QR e histórico de status",
            ],
            "robusta_bullets": [
                "Pix automático / recorrência simples",
                "Retry e DLQ de webhooks com reprocessamento",
                "Devolução (refund) parcial/total no Pix",
            ],
            "mvp": 4,
            "robusta": 5,
        },
        {
            "title": "4- Checkout, link de pagamento e cartão",
            "desc": (
                "Quarto passo: experiência de cobrança para o pagador final "
                "(link público e checkout hospedado)."
            ),
            "bullets": [
                "Passo 1: Link de pagamento compartilhável (URL pública + valor/descrição)",
                "Passo 2: Página de checkout (Pix/boleto no MVP; cartão na Robusta)",
                "Passo 3: Estados da cobrança na UI do pagador (aguardando/pago/expirado)",
                "Passo 4: E-mail/recibo simples após pagamento confirmado",
                "Passo 5: Proteção do link (token, expiração, anti-enumeration)",
                "Passo 6: Integração do fluxo no painel (criar link em 1 clique)",
            ],
            "robusta_bullets": [
                "Cartão crédito/débito (tokenização via provedor)",
                "Checkout brandável (logo/cores do merchant)",
                "Salvar método / one-click em retornos do mesmo pagador",
            ],
            "mvp": 3,
            "robusta": 4,
        },
        {
            "title": "5- Taxas, split e conciliação",
            "desc": (
                "Quinto passo: regras de preço e divisão do valor entre plataforma, "
                "merchant e parceiros."
            ),
            "bullets": [
                "Passo 1: Cadastro de tabela de taxas (%, fixo, por método Pix/boleto)",
                "Passo 2: Cálculo automático na criação da cobrança (gross/net/fee)",
                "Passo 3: Split simples plataforma vs merchant no crédito do ledger",
                "Passo 4: Relatório diário de taxas coletadas",
                "Passo 5: Tela admin para ajustar taxa por merchant",
                "Passo 6: Testes de arredondamento e casos de borda",
            ],
            "robusta_bullets": [
                "Split N partes (marketplaces / afiliados)",
                "Conciliação automática arquivo do provedor × ledger",
                "Agenda de liquidação (D+0/D+1) configurável",
            ],
            "mvp": 3,
            "robusta": 4,
        },
        {
            "title": "6- Painel merchant, API e webhooks",
            "desc": (
                "Sexto passo: operação do dia a dia e superfície de integração "
                "para o merchant programar contra a fintech."
            ),
            "bullets": [
                "Passo 1: Dashboard (volume do dia, cobranças abertas, taxa de pagamento)",
                "Passo 2: CRUD de cobranças + busca por id/status/cliente",
                "Passo 3: API REST autenticada (API key) para criar/consultar cobrança",
                "Passo 4: Webhooks de saída para a URL do merchant (assinatura HMAC)",
                "Passo 5: Logs de entrega de webhook (sucesso/falha) no painel",
                "Passo 6: Docs curtas de integração (OpenAPI ou página /docs)",
            ],
            "robusta_bullets": [
                "Versionamento de API (v1) e sandbox keys separadas",
                "Webhooks com retentativa exponencial e reenvio manual",
                "Roles de equipe (owner/financeiro/suporte) no painel",
            ],
            "mvp": 3,
            "robusta": 4,
        },
        {
            "title": "7- Segurança, compliance, QA e go-live",
            "desc": (
                "Sétimo passo: fechar a entrega. Hardening, testes ponta a ponta "
                "e publicação com checklist de produção."
            ),
            "bullets": [
                "Passo 1: Secrets só em env/Secret Manager; nada no front",
                "Passo 2: Rules/ACL: merchant só vê os próprios dados",
                "Passo 3: Rate limit em API pública e checkout",
                "Passo 4: Suíte de testes (ledger, webhook, cobrança Pix sandbox)",
                "Passo 5: Deploy staging + produção com feature flags",
                "Passo 6: Runbook: incidentes, reprocessar webhook, suporte a chargeback",
            ],
            "robusta_bullets": [
                "Antifraude básico (velocity, denylist, score simples)",
                "Observabilidade (métricas de pagamento, alertas de falha de webhook)",
                "Checklist LGPD/PCI-aware (dados de cartão só no provedor)",
            ],
            "mvp": 2,
            "robusta": 4,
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


def set_mvp_robusta_lines(p, mvp: int, robusta: int, size: int = 15):
    p.text = ""
    lines = []
    if mvp > 0:
        unit = "dia" if mvp == 1 else "dias"
        lines.append(("☑️ MVP: ", f"{mvp} {unit}"))
    if robusta > 0:
        unit = "dia" if robusta == 1 else "dias"
        lines.append(("✅ Robusta: ", f"{robusta} {unit}"))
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
    assert sum(m["mvp"] for m in modules) == MVP_TOTAL, sum(m["mvp"] for m in modules)
    assert sum(m["robusta"] for m in modules) == ROBUSTA_TOTAL, sum(
        m["robusta"] for m in modules
    )
    assert all(m["mvp"] > 0 or m["robusta"] > 0 for m in modules)
    assert len(modules) <= len(MODULE_STARTS)

    shutil.copy(TEMPLATE, out_path)
    doc = Document(str(out_path))

    set_text(doc.paragraphs[0], "Estimativa em relação ao escopo do projeto", bold=True, size=17)
    set_text(
        doc.paragraphs[1],
        '(Versão "MVP" e versão "Robusta" com base no escopo gerado a partir das referências do projeto)',
        size=15,
    )
    set_text(doc.paragraphs[4], "1. Visão Geral", bold=True, size=17)
    set_text(doc.paragraphs[5], META["visao"], size=15)
    set_label_value(doc.paragraphs[6], "Estimativa MVP: ", META["mvp_txt"])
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
    set_text(
        doc.paragraphs[RESUMO_MVP_TITLE],
        f"📌 Estimativa MVP: {MVP_TOTAL} dias úteis",
        size=15,
    )
    set_text(doc.paragraphs[RESUMO_MVP_BODY], META["resumo_mvp"], size=15)
    set_text(
        doc.paragraphs[RESUMO_ROBUSTA_TITLE],
        f"📌 Estimativa Robusta: {ROBUSTA_TOTAL} dias úteis",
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
    assert "MVP: 0" not in full_text
    assert "Robusta: 0" not in full_text
    assert f"Estimativa MVP: {MVP_TOTAL}" in full_text or f"📌 Estimativa MVP: {MVP_TOTAL}" in full_text
    assert f"📌 Estimativa Robusta: {ROBUSTA_TOTAL}" in full_text
    assert "7 dias" not in full_text  # template leftovers
    assert "11 dias" not in full_text
    assert "433" not in full_text
    assert "intelilaw" not in full_text.lower()
    assert "smartcity" not in full_text.lower()
    assert "alpr" not in full_text.lower()

    out_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(out_path))
    print(f"Saved {out_path}")
    for mod in modules:
        print(f"  {mod['title']}: MVP {mod['mvp']} / Robusta {mod['robusta']}")
    print(f"TOTAL MVP {MVP_TOTAL} · Robusta {ROBUSTA_TOTAL}")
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
        if n.startswith("estimativa fintec") or n.startswith("estimativa-fintec"):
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
    boundary = "=======borderlessfintec======="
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
