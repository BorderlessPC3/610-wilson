#!/usr/bin/env python3
"""Dois checklists 610 no dia 14/12/2026: 21 + 7 tópicos."""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.shared import Cm

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_day11 as b  # noqa: E402

ROOT = Path(__file__).resolve().parent
DEPLOY = "https://purequiz.web.app"


def t(title, body, diamonds, benefits):
    return (title, body, diamonds, benefits)


# Um de 21 (infra + VIP + fluxo do dia) e um de 7 (resumo).
A = [
    t("Site purequiz", "O Hosting público saiu de pure-wilson e foi para purequiz.web.app.", ["firebase.json site purequiz", "Sitemap atualizado"], ["URL sem wilson", "Mesmo projeto wilson-4613f"]),
    t("12 segundos", "Cada pergunta agora tem 12 segundos, não 5.", ["secondsPerQuestion = 12", "Texto da landing"], ["Mais tempo para ler", "Timer visível no quiz"]),
    t("Fim do fixture", "Se a IA falhar, o quiz não abre com pergunta de demonstração.", ["createSession sem fallback", "Erro claro na tela"], ["Não aparece conceito demonstrativo", "O jogador tenta de novo"]),
    t("IA nas Functions", "startQuiz, scoreQuiz e generateQuestions rodam no Blaze.", ["Node 22", "us-central1"], ["Sem Vercel no quiz", "Secret Manager"]),
    t("12 perguntas únicas", "A Function só responde quando fecha 12 enunciados.", ["fillUnique com reposição", "Retry no cliente"], ["Não mostra erro de 10 perguntas", "Pack confiável"]),
    t("Pix do relatório", "O checkout gera QR e copia-e-cola de verdade.", ["createUnlockPix", "CPF obrigatório"], ["Cobrança real", "Sem botão simulado"]),
    t("Preço 7,90", "O primeiro quiz desbloqueia por R$ 7,90 fixo.", ["reportUnlockPricing.fixedReais", "Sem campo de valor livre"], ["Um preço só", "Pix nesse valor"]),
    t("Webhook Asaas", "PAYMENT_RECEIVED e PAYMENT_CONFIRMED liberam o relatório.", ["asaasWebhook", "Token no painel"], ["Confirmação automática", "Poll de reserva"]),
    t("Tema direto", "Clicar num tema abre a página daquele tema, sem select.", ["QuizSetupPage", "Iniciar quiz"], ["Não troca de matéria na hora", "URL com category"]),
    t("Cidade no cadastro", "O formulário exige cidade e grava em users.", ["RegisterPage", "campo city"], ["Dado novo obrigatório", "Rules aceitam city"]),
    t("Dez tentativas", "Dez relatórios abaixo de 8 acertos ligam o modo fácil.", ["qi.sub8Attempts", "noteQuizScore"], ["Conta por sessão", "Zera ao passar de 8"]),
    t("Perguntas fáceis", "A Function recebe ease=true e pede difficulty easy.", ["openaiQuiz prompt", "startQuiz body.ease"], ["Fatos diretos", "Até fechar 8"]),
    t("Modal em 3 segundos", "Relatório com 8 ou mais abre o convite depois de 3s.", ["VipInviteModal", "ReportPage"], ["Não aparece no meio do quiz", "Só depois do pagamento"]),
    t("Frase do convite", "O texto fala em lucrar com a inteligência e no benefício exclusivo.", ["Aceitar", "Recusar"], ["Chamada única", "Regras dos multiplicadores no modal"]),
    t("Aceitar grava VIP", "acceptVip confere o selo com 8 acertos e marca o usuário.", ["users.vipAccepted", "localStorage"], ["Não aceita no chute", "Botão brilha"]),
    t("Recusar trava aposta", "vipDeclined impede o formulário de valor.", ["declineVip", "Tela explica os termos"], ["O botão VIP continua visível", "Sem Pix"]),
    t("Botão Área VIP", "Fica ao lado de Categorias para qualquer visitante.", ["AppShell NavLink /vip", "Classe is-live"], ["Quem aceitou vê o brilho", "Quem não aceitou entra na tela"]),
    t("Pix da aposta", "createVipBet cobra de R$ 20 a R$ 120 na Asaas.", ["produto vip_bet", "order PENDING"], ["Mínimo 20", "Máximo 120"]),
    t("Multiplicadores", "8 paga 3x, 9 paga 5x, 10 ou mais paga 10x. Abaixo de 8 a aposta não volta.", ["settleVipBetCall", "Saldo VIP"], ["Prêmio no servidor", "Sem saque Pix nesta entrega"]),
    t("Quiz da aposta", "Pix confirmado abre 12 perguntas de todos os temas.", ["createSession vipBet", "orderId na sessão"], ["Uma rodada por aposta", "Não cobra 7,90 de novo"]),
    t("Saldo na conta", "vipBalanceReais soma o prêmio no documento do usuário.", ["FieldValue no settle", "Texto no relatório"], ["Vê quanto acumulou", "Pedido settled"]),
]
C = [
    t("purequiz no ar", "O quiz público está em https://purequiz.web.app.", ["Hosting purequiz", "IA nas Functions"], ["Sem Vercel", "12 perguntas e 12 segundos"]),
    t("Pix de 7,90", "Ver o resultado do primeiro quiz custa R$ 7,90.", ["Checkout fixo", "Webhook de cobrança"], ["QR real", "Relatório depois do pagamento"]),
    t("Área VIP", "Quem faz 8 de 12 e aceita o convite pode apostar.", ["Modal Aceitar ou Recusar", "Botão ao lado de Categorias"], ["Recusa não aposta", "Todo mundo abre a tela"]),
    t("Multiplicadores", "8 vira 3x, 9 vira 5x, 10 ou mais vira 10x, entre R$ 20 e R$ 120.", ["settle no servidor", "Saldo VIP"], ["Pix da aposta", "Abaixo de 8 não devolve"]),
    t("Tema sem select", "O card do tema abre Iniciar quiz daquela matéria.", ["Setup com category na URL", "Sem lista para trocar"], ["Escolha fica na grade", "Texto do tema no título"]),
    t("Cidade", "Cadastro novo pede cidade.", ["Campo obrigatório", "users.city"], ["Rules atualizadas", "Conta segue gratuita para jogar"]),
    t("Perguntas fáceis", "Depois de 10 rodadas abaixo de 8, a IA manda perguntas fáceis até acertar.", ["ease=true", "Contador local"], ["Zera ao chegar em 8", "Não usa banco demo"]),
]

DAYS = {
    "14a": {
        "folder": "14-1",
        "drive_name": "Checklist 610",
        "topics": A,
        "images": [
            ("01-page-full.png", "Landing purequiz"),
            ("02-detalhe-hero.png", "Detalhe — chamada da home"),
            ("03-detalhe-cards.png", "Detalhe — cards de tema"),
            ("04-detalhe-iniciar.png", "Detalhe — Iniciar quiz"),
        ],
    },
    "14b": {
        "folder": "14-2",
        "drive_name": "Checklist 610 b",
        "topics": C,
        "images": [
            ("01-page-full.png", "Área VIP"),
            ("02-detalhe-regras.png", "Detalhe — regras da aposta"),
            ("03-detalhe-cidade.png", "Detalhe — cidade no cadastro"),
            ("04-detalhe-nav.png", "Detalhe — Área VIP no menu"),
        ],
    },
}


def build_day(key: str) -> Path:
    cfg = DAYS[key]
    shots = ROOT / "screenshots" / cfg["folder"]
    out = ROOT / f"Checklist-610-Dezembro-{key}.docx"
    assert len(cfg["topics"]) >= 7, key
    hashes = set()
    for filename, _ in cfg["images"]:
        path = shots / filename
        assert path.exists(), path
        digest = hashlib.md5(path.read_bytes()).hexdigest()
        assert digest not in hashes, filename
        hashes.add(digest)
    doc = Document(str(b.TEMPLATE))
    body = doc.element.body
    for child in list(body):
        if child.tag == f'{{{b.NSMAP["w"]}}}sectPr':
            continue
        body.remove(child)
    header = doc.add_paragraph()
    header.alignment = WD_ALIGN_PARAGRAPH.CENTER
    b.add_text(header, "Checklist", 22, bold=True).add_break()
    header._p.append(b.hr_run())
    login = header.add_run()
    login.font.size = b.Pt(11)
    login.font.name = "Calibri"
    login.add_break()
    login.add_text("Projeto: 610 — Wilson (Quiz Intelligence)")
    login.add_break()
    login.add_text(f"Link: {DEPLOY}")
    login.add_break()
    login.add_text("Firebase: wilson-4613f · site purequiz")
    login.add_break()
    login.add_text("Demo Premium: demo@quizintelligence.app")
    login.add_break()
    login.add_text("Senha demo: DemoPremium610!")
    login.add_break()
    if key == "14b":
        login.add_text("Demo VIP: vip@quizintelligence.app")
        login.add_break()
        login.add_text("Senha VIP: VipDemo610!")
        login.add_break()
    header._p.append(b.hr_run())
    for index, topic in enumerate(cfg["topics"], start=1):
        b.topic_block(doc, index, *topic)
    images_title = doc.add_paragraph()
    images_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    jump = images_title.add_run()
    jump.add_break(WD_BREAK.PAGE)
    b.add_text(images_title, "Imagens", 15, bold=True)
    labels = []
    for index, (filename, caption) in enumerate(cfg["images"], start=1):
        label = f"Imagem {index} — {caption}"
        labels.append(label)
        caption_paragraph = doc.add_paragraph()
        caption_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        b.add_text(caption_paragraph, label, 13, bold=True)
        picture = doc.add_paragraph()
        picture.alignment = WD_ALIGN_PARAGRAPH.CENTER
        image_path = shots / filename
        width = Cm(4.5) if b.png_ratio(image_path) > 2.5 else Cm(15.5)
        picture.add_run().add_picture(str(image_path), width=width)
    doc.save(out)
    b.scrub_docx(out)
    b.assert_no_template_leak(out)
    b.assert_document(out, labels)
    numbered = [p for p in doc.paragraphs if __import__("re").match(r"^\d+\.\s+", (p.text or "").strip())]
    assert len(numbered) == len(cfg["topics"])
    (shots / "labels.json").write_text(json.dumps(labels, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Saved", out, "topics", len(cfg["topics"]))
    return out


def main():
    assert len(A) == 21 and len(C) == 7
    built = {key: build_day(key) for key in DAYS}
    service = b.drive_service()
    day_id = b.ensure_folder(service, b.MONTH_ID, "14")
    print("Pasta dia", day_id)
    for key, path in built.items():
        uploaded = b.upload(service, day_id, path, DAYS[key]["drive_name"])
        print("Upload", DAYS[key]["drive_name"], uploaded["id"])


if __name__ == "__main__":
    main()
