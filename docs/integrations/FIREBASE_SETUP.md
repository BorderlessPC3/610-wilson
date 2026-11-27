# Firebase Setup

## Pré-requisitos

- Projeto `wilson-4613f`
- Conta com IAM (nesta máquina o CLI está em borderlesspc1)
- Auth Email/Password habilitado
- Firestore Native

## Variáveis

Ver `.env.example`. Segredos nunca com prefixo `VITE_`.

## Comandos

```bash
firebase use wilson-4613f
firebase deploy --only hosting,firestore:rules
npm run seed
```

## Validação

- Login demo
- Quiz completo
- Relatório Premium

## Rollback

`firebase hosting:clone` / redeploy da versão anterior.
