#!/usr/bin/env python3
"""Checklists 610 dos dias 16/12 e 17/12/2026: 7 tópicos cada."""
from __future__ import annotations

import hashlib
import json
import re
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


D16 = [
    t("Perguntas em cerca de 6 segundos", "O quiz abre bem mais rápido: as perguntas são pedidas à IA em vários lotes ao mesmo tempo.", ["Lotes paralelos com focos diferentes", "Sem perguntas repetidas"], ["Antes levava cerca de 12 segundos", "O jogador espera menos para começar"]),
    t("Enunciados curtos", "Perguntas e explicações ficam enxutas para ler e responder rápido.", ["Explicação com no máximo 20 palavras", "Foco direto no fato"], ["Leitura rápida", "Menos texto na tela"]),
    t("13 segundos por pergunta", "O tempo de cada pergunta passou de 12 para 13 segundos.", ["Contador no topo do card", "Barra de progresso 1 de 12"], ["Um pouco mais de tempo para pensar", "Landing e dashboard com o novo tempo"]),
    t("Contagem vermelha no final", "Quando faltam 3 segundos o contador fica vermelho e pulsa.", ["Cor de alerta no relógio", "Batida visual a cada segundo"], ["Sensação de tempo acabando", "O jogador percebe o limite"]),
    t("Tela piscando sob pressão", "Nos últimos 3 segundos a tela inteira pisca em vermelho suave.", ["Camada de alerta sobre o quiz", "Não bloqueia os botões"], ["Mais emoção no jogo", "Pressão sem atrapalhar a resposta"]),
    t("Quiz sem rolar no celular", "Tempo, pergunta, alternativas e Confirmar aparecem juntos na tela do celular.", ["Barra de progresso fixa no topo", "Botão Confirmar fixo embaixo"], ["Não precisa rolar para responder", "Alternativas mais compactas"]),
    t("Mesmo jogo no computador e no celular", "O quiz mantém o visual da marca nos dois formatos.", ["Layout compacto abaixo de 640 px", "Card centralizado no desktop"], ["Experiência igual", "Fácil de jogar com uma mão"]),
]

D17 = [
    t("VIP liberado automaticamente", "Quem acerta 8 ou mais perguntas ganha a Área VIP sem precisar aceitar nada.", ["Liberação confirmada no servidor", "Botão Área VIP passa a abrir a aposta"], ["Sem recusa", "Acesso imediato"]),
    t("Parabéns uma única vez", "Ao liberar o VIP aparece a mensagem de parabéns: agora você pode ganhar dinheiro com seu conhecimento.", ["Aparece 3 segundos depois do relatório", "Atalho para a Área VIP"], ["Não volta a aparecer", "Chamada clara para o próximo passo"]),
    t("Aposta em três passos", "O VIP escolhe o valor, depois a categoria e então paga o Pix.", ["Valor de R$ 20 a R$ 120", "Cards de categoria ou Todos os temas"], ["Aposta direcionada", "Fluxo simples"]),
    t("Quiz da categoria escolhida", "Pago o Pix, o quiz abre apenas com perguntas da categoria apostada.", ["Categoria gravada no pedido", "12 perguntas da categoria"], ["Fim das perguntas de todos os temas", "Resultado do que o jogador escolheu"]),
    t("VIP não paga R$ 7,90", "O relatório fica liberado para o VIP e o quiz só é jogado apostando.", ["Relatório sem checkout", "R$ 7,90 só até chegar a 8 de 12"], ["Fim da cobrança dupla", "Valor do prêmio direto no saldo"]),
    t("Tela Meu crédito", "Mostra o saldo VIP e o histórico de saques do usuário.", ["Menu Meu crédito para VIP", "Saldo atualizado após cada aposta"], ["Transparência do ganho", "Status de cada saque"]),
    t("Saque por Pix", "O usuário informa valor, tipo e chave Pix e pede o saque.", ["Mínimo de R$ 20", "Transferência Pix automática"], ["Dinheiro volta ao jogador", "Saldo devolvido se o Pix falhar"]),
]

DAYS = {
    "16": {
        "folder": "16",
        "topics": D16,
        "images": [
            ("01-page-full.png", "Quiz com 13 segundos"),
            ("02-detalhe-timer.png", "Detalhe — contagem vermelha"),
            ("03-detalhe-pergunta.png", "Detalhe — pergunta e alternativas"),
            ("04-detalhe-celular.png", "Detalhe — quiz no celular"),
        ],
    },
    "17": {
        "folder": "17",
        "topics": D17,
        "images": [
            ("01-page-full.png", "Área VIP: escolha da categoria"),
            ("02-detalhe-categorias.png", "Detalhe — categorias da aposta"),
            ("03-detalhe-saque.png", "Detalhe — saque por Pix"),
            ("04-detalhe-parabens.png", "Detalhe — parabéns do VIP"),
        ],
    },
}


def build_day(key: str) -> Path:
    cfg = DAYS[key]
    shots = ROOT / "screenshots" / cfg["folder"]
    out = ROOT / f"Checklist-610-Dezembro-{key}.docx"
    assert len(cfg["topics"]) == 7, key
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
    for line in [
        "Projeto: 610 — Wilson (Quiz Intelligence)",
        f"Link: {DEPLOY}",
        "Firebase: wilson-4613f · site purequiz",
        "Demo Premium: demo@quizintelligence.app",
        "Senha demo: DemoPremium610!",
        "Demo VIP: vip@quizintelligence.app",
        "Senha VIP: VipDemo610!",
    ]:
        login.add_text(line)
        login.add_break()
    header._p.append(b.hr_run())
    for index, topic in enumerate(cfg["topics"], start=1):
        b.topic_block(doc, index, *topic)
    images_title = doc.add_paragraph()
    images_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    images_title.add_run().add_break(WD_BREAK.PAGE)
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
        ratio = b.png_ratio(image_path)
        if "celular" in filename:
            width = Cm(8)
        elif ratio > 2.5:
            width = Cm(4.5)
        elif ratio > 0.9 and "detalhe" in filename and image_path.stat().st_size < 150_000 and ratio < 1.3:
            width = Cm(11)
        else:
            width = Cm(15.5)
        picture.add_run().add_picture(str(image_path), width=width)
    doc.save(out)
    b.scrub_docx(out)
    b.assert_no_template_leak(out)
    b.assert_document(out, labels)
    numbered = [p for p in doc.paragraphs if re.match(r"^\d+\.\s+", (p.text or "").strip())]
    assert len(numbered) == 7
    (shots / "labels.json").write_text(json.dumps(labels, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Saved", out, "topics", len(cfg["topics"]))
    return out


def main():
    built = {key: build_day(key) for key in DAYS}
    service = b.drive_service()
    for key, path in built.items():
        day_id = b.ensure_folder(service, b.MONTH_ID, key)
        uploaded = b.upload(service, day_id, path, "Checklist 610")
        print("Dia", key, "pasta", day_id, "upload", uploaded["id"])


if __name__ == "__main__":
    main()
