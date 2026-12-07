#!/usr/bin/env python3
"""Estimativa Bet · Site + PWA de palpites esportivos com recompensas · MVP 14 / Robusta 21.

Drive: 610 - Wilson → 2026 → dezembro → 01 (+ estimativa)
Arquivo: Estimativa Bet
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
OUT_PATH = Path(__file__).resolve().parent / "Estimativa-Bet.docx"

MVP_TOTAL = 14
ROBUSTA_TOTAL = 21

MODULE_STARTS = [11, 17, 23, 29, 35, 41, 47]
RESUMO_HEADER = 57
RESUMO_MVP_TITLE = 58
RESUMO_MVP_BODY = 59
RESUMO_ROBUSTA_TITLE = 60
RESUMO_ROBUSTA_BODY = 61
DISCLAIMER_START = 98
FOLDER = "application/vnd.google-apps.folder"
DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

DAY_FOLDER_ID = "17C1bEP16frruiWjbe-0bGm19SO7Vh5xV"  # 610/2026/dezembro/01
DOC_DRIVE_NAME = "Estimativa Bet"
DAY_FOLDER_NAME = "01 + estimativa"

LIGAS = (
    "Serie A (Itália), Serie B, Serie C, Coppa Italia, Champions League, "
    "Europa League, Conference League, Premier League, La Liga e Brasileirão "
    "(10 ligas no escopo inicial)."
)

META = {
    "visao": (
        "Site web + PWA de palpites esportivos com recompensas: o usuário "
        "acompanha jogos de 10 ligas, registra palpites (placar/resultado), "
        "acumula pontos/recompensas e sobe no ranking. Produto mobile-first "
        "instalável (PWA), com painel editorial para jogos e regras de premiação. "
        f"Ligas: {LIGAS} "
        "Stack alinhada ao padrão Borderless: React + Vite + TypeScript, "
        "Firebase (Auth, Firestore, Hosting, Functions) e pagamentos/recompensas "
        "simuláveis no MVP."
    ),
    "mvp_txt": (
        f"{MVP_TOTAL} dias úteis para um MVP usável: auth + PWA, 10 ligas com "
        "jogos/palpites, pontuação e ranking básico, admin mínimo de jogos e "
        "deploy Hosting com instalação PWA."
    ),
    "robusta_txt": (
        f"{ROBUSTA_TOTAL} dias úteis incluindo feed rico por liga, regras "
        "avançadas de recompensa, histórico/estatísticas, notificações push, "
        "hardening de regras Firestore e polish de conversão/retenção."
    ),
    "resumo_mvp": (
        "Conta + PWA instalável; catálogo das 10 ligas e rodadas; palpites por "
        "jogo; pontos/ranking; admin editorial mínimo; URL no Firebase Hosting."
    ),
    "resumo_robusta": (
        "Todo o MVP mais estatísticas, regras de recompensa avançadas, "
        "notificações, UX de retenção e operação editorial mais completa."
    ),
    "modules": [
        {
            "title": "1- Conta, perfil e shell PWA",
            "desc": (
                "Entrada do usuário e base do app instalável: autenticação, "
                "perfil e casca web/PWA (manifest, service worker, offline leve)."
            ),
            "bullets": [
                "Auth Firebase e-mail/senha (cadastro, login, recuperar senha)",
                "Perfil básico (nome, avatar opcional, preferência de ligas)",
                "Layout mobile-first + header/navegação clara",
                "PWA: manifest, ícones, service worker (cache de shell)",
                "Banner DEMO / avisos se ambiente simulado",
                "Deploy Firebase Hosting com HTTPS e install prompt",
            ],
            "robusta_bullets": [
                "Onboarding curto (escolher ligas favoritas)",
                "Tema dark/light e polish visual de retenção",
                "Melhorias de offline (últimos jogos/palpites em cache)",
            ],
            "mvp": 2,
            "robusta": 2,
        },
        {
            "title": "2- Ligas, rodadas e jogos (10 ligas)",
            "desc": (
                "Catálogo esportivo: as 10 ligas do escopo, calendário/rodada e "
                "ficha do jogo para o usuário escolher onde palpitar."
            ),
            "bullets": [
                f"Cadastro das 10 ligas: {LIGAS}",
                "Listagem por liga → rodada/jogos do dia",
                "Ficha do jogo: times, horário, status (agendado/ao vivo/finalizado)",
                "Filtros simples (hoje / próximos / minha liga)",
                "Modelo Firestore de ligas/jogos + seed demo das 10 ligas",
                "Estados vazios e loading amigáveis",
            ],
            "robusta_bullets": [
                "Integração/atualização semi-automática de resultados (API ou job)",
                "Favoritar liga/time e home personalizada",
                "Destaques da rodada e busca por time",
            ],
            "mvp": 3,
            "robusta": 4,
        },
        {
            "title": "3- Fluxo de palpites (início → fim)",
            "desc": (
                "Jornada principal: escolher jogo, registrar palpite antes do "
                "início, acompanhar status e ver acerto/erro após o resultado."
            ),
            "bullets": [
                "Criar palpite (placar ou resultado 1X2) com prazo de fechamento",
                "Bloquear edição após kickoff (regra server/client)",
                "Meus palpites: pendentes, acertados, errados",
                "Tela de detalhe do palpite + vínculo ao jogo",
                "Validação: um palpite ativo por usuário/jogo no MVP",
                "Sem revelar gabarito/resultado pago indevido (se houver upsell)",
            ],
            "robusta_bullets": [
                "Múltiplos mercados (mais/menos gols, ambas marcam)",
                "Palpite ao vivo com regras distintas (se escopo permitir)",
                "Compartilhar palpite/resultado (card imagem)",
            ],
            "mvp": 3,
            "robusta": 4,
        },
        {
            "title": "4- Recompensas, pontos e ranking",
            "desc": (
                "Gamificação: pontos por acerto, ranking e histórico de "
                "recompensas para engajar retorno diário."
            ),
            "bullets": [
                "Tabela de pontos (ex.: acerto simples / placar exato)",
                "Carteira de pontos do usuário (saldo + extrato)",
                "Ranking semanal e/ou por liga (top N)",
                "Conquistas básicas (streak, N acertos)",
                "Regras default deny + entitlement de pontuação no backend/domínio",
                "Tela de recompensas compreensível (sem métrica inventada)",
            ],
            "robusta_bullets": [
                "Temporadas/ligas de ranking com reset e prêmios configuráveis",
                "Loja de recompensas (troca de pontos por benefícios)",
                "Anti-fraude básico (limites, auditoria de alterações admin)",
            ],
            "mvp": 2,
            "robusta": 4,
        },
        {
            "title": "5- Admin editorial (jogos, resultados e regras)",
            "desc": (
                "Operação: cadastrar jogos das 10 ligas, publicar resultados e "
                "ajustar regras de pontuação sem redeploy."
            ),
            "bullets": [
                "Painel admin (role) para CRUD de jogos por liga",
                "Informar resultado final e disparar fechamento de palpites",
                "Config mínima de pontos (acerto / placar exato)",
                "Lista de usuários/palpites para suporte operacional",
                "Seed de conta admin + checklist de operação do dia",
            ],
            "robusta_bullets": [
                "Importação em lote / sync de calendário",
                "Logs de auditoria de mudanças de resultado",
                "Flags de feature (ligar/desligar mercado ou liga)",
            ],
            "mvp": 2,
            "robusta": 3,
        },
        {
            "title": "6- Notificações, QA, segurança e go-live",
            "desc": (
                "Fechamento: testes da jornada, rules Firestore, PWA estável e "
                "publicação com evidências."
            ),
            "bullets": [
                "Testes de domínio (pontuação, prazo de palpite, ranking)",
                "Firestore rules default deny + holdout do crítico",
                "Smoke E2E no browser: cadastro → palpite → resultado → pontos",
                "Deploy Hosting + verificação PWA (Lighthouse básico)",
                "Documentação curta de operação (admin + seed)",
            ],
            "robusta_bullets": [
                "Push (Web Push) para lembrete de jogo e resultado",
                "Observabilidade básica (erros client + Functions logs)",
                "Hardening de performance e acessibilidade",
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
        lines.append(("☑️ MVP: ", f"{mvp} dia(s)"))
    if robusta > 0:
        lines.append(("✅ Robusta: ", f"{robusta} dia(s)"))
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
    set_text(doc.paragraphs[RESUMO_MVP_TITLE], f"📌 Estimativa MVP: {MVP_TOTAL} dias úteis", size=15)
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
    assert "433" not in full_text
    assert "intelilaw" not in full_text.lower()
    assert "smartcity" not in full_text.lower()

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
        if n.startswith("estimativa bet") or n.startswith("estimativa-bet"):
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
    boundary = "=======borderlessbet======="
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
