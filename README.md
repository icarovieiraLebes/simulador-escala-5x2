# Escala 5x2 · Grupo Lebes

Página web que ajuda o gerente de loja a montar a nova escala 5x2 da filial: sugere a folga e o
horário de almoço de cada pessoa, mostra a semana de forma visual e gera uma imagem (1080 px) e um
texto para WhatsApp. Nada é salvo.

- Especificação (fonte de verdade): [docs/SPEC.md](docs/SPEC.md)
- Critérios de aceite: [docs/aceite.feature](docs/aceite.feature)
- Decisões de implementação e perguntas em aberto propostas: [docs/DECISOES-IMPLEMENTACAO.md](docs/DECISOES-IMPLEMENTACAO.md)
- Design (referência visual): [docs/design/](docs/design/)

## Rodar

```bash
npm install
npm run dev            # produção (sem painel de parâmetros)
npm run dev:homolog    # homologação (painel de parâmetros, ?p= na URL)
```

Só no modo dev, `?demo` abre direto com uma escala de exemplo (`?demo=grande`, `?demo=gerente-sozinho`).

## Testar

```bash
npm test                         # domínio (aceite + propriedades) e componentes
npx playwright install chromium  # uma vez
npm run test:e2e                 # fluxo completo nos builds de produção e homologação, celular e computador
npm run verificar:producao       # o painel de parâmetros não pode estar no build de produção
```

## Estrutura

```
src/
  config/        parâmetros padrão (único lugar com valores de regra) e flag de homologação
  dominio/       cálculo puro: gerarEscala, avisos, validações, texto, parâmetros na URL
  ui/            telas (formulário, resultado, visões, compartilhar, painel de parâmetros)
tests/           Vitest: dominio/ (aceite), propriedades/ (fast-check), ui/, build/
e2e/             Playwright
```

## Deploy na Vercel

Dois projetos apontando para o mesmo repositório (o `vercel.json` já define build e pasta):

| Projeto | Variável de ambiente | Resultado |
|---|---|---|
| Produção | (nenhuma) | sem painel; `?p=` ignorado |
| Homologação | `VITE_HOMOLOG=true` | com painel de parâmetros |
