# Requirements

## REQ-AUTH-001
Usuário cria conta e autentica com e-mail/senha.  
**Aceitação:** cadastro + login funcionam em Auth (emulador ou projeto).  
**Verificação:** T01

## REQ-QUIZ-001
Sessão: 10 específicas + 5 bônus, 4 alternativas, 1 correta.  
**Aceitação:** máquina CREATED→CATEGORY→BONUS→COMPLETED.  
**Verificação:** T01, T02, T28

## REQ-SCORE-001
Pontuação e créditos calculados pelo domínio versionado `score.v1`.  
**Aceitação:** fórmulas determinísticas; bônus ≠ categoria; sem duplicata.  
**Verificação:** T03–T07, T31, T33

## REQ-BILLING-001
Free sem relatório; avulso/Premium via entitlement; mock bloqueado em PRODUCTION.  
**Aceitação:** T08–T18, T24

## REQ-AI-001
Geração só no servidor; mock nos testes; banco reutilizável.  
**Aceitação:** T19–T22, T34

## REQ-SEC-001
Docs privados; rules default deny; sem gabarito no cliente free.  
**Aceitação:** T09–T11, T23, T27, T30

## REQ-UX-001
Mobile-first, teclado, aviso IA em desenvolvimento, conta demo Premium.  
**Aceitação:** T25, T26, evidência browser
