# Escala 5x2 — instruções para o Claude Code

## Leia antes de qualquer coisa
1. `docs/SPEC.md` — fonte única de verdade (regras R1–R12, parâmetros, saídas, decisões, perguntas em aberto).
2. `docs/aceite.feature` — critérios de aceite.
3. `docs/design/` — referência visual (ver "Design" abaixo).

Se o SPEC e o design divergirem, **vale o SPEC**. Se uma regra não estiver no SPEC, **não invente**: pare e pergunte, e proponha a pergunta para a seção "Perguntas em aberto".

## Como trabalhar
- Comece em modo de planejamento: leia o SPEC e proponha um plano antes de codar.
- Ordem: (1) cálculo da escala com testes → (2) telas → (3) imagem/texto → (4) painel de parâmetros de homologação.
- O cálculo é uma **função pura** `gerarEscala(equipe, parametros) → { escala, avisos }`, sem UI, sem data/hora do sistema, sem aleatoriedade. Mesma entrada = mesma saída.
- TDD: escreva o teste antes. Cada teste cita a regra no nome (ex.: `R5: no máximo 1 folga por setor no dia`).
- Testes de propriedade (fast-check ou similar) para as invariantes do SPEC §9.
- Nenhum valor de regra fixo no código: tudo vem do objeto de parâmetros (padrões em um único arquivo de configuração).
- O painel de parâmetros só entra no build com a flag de homologação; em produção, `?p=` é ignorado. Tenha um teste para isso.

## Design
- Arquivos `.dc.html` exportados de um canvas de design. São referência de **layout, cores, tamanhos, textos e hierarquia**.
- Eles usam um runtime próprio (`<x-dc>`, `<helmet>`, `{{ }}`, `<sc-for>`, `<sc-if>`, `<dc-import>`, `class Component extends DCLogic`). **Não copie esse runtime nem `support.js`**: reimplemente os componentes na stack do projeto.
- Os dados nos arquivos de design são fictícios. Algumas telas mostram 3 blocos de almoço (14h12); a regra vigente é a R7 do SPEC.
- Design system Lebes Resolve: fonte Gantari, cores no SPEC §8. Botão primário laranja `#ff9e1b` com texto `#212121`.

## Definição de pronto (MVP)
- Todos os cenários de `docs/aceite.feature` automatizados e passando.
- Testes de propriedade das invariantes (SPEC §9) passando, com e sem domingo aberto.
- E2E no celular e no computador: formulário → resultado → alternar domingo → copiar texto → baixar imagem.
- Deploy de homologação (com painel de parâmetros) e de produção (sem painel) na Vercel.

## Stack (definida pela squad)
**React + Node, em JavaScript** (sem TypeScript), a mesma stack que a squad usa. Sugestão de ferramentas: Vite, Vitest, Playwright; deploy na Vercel. No MVP não há backend: Node é usado para build, testes e ferramentas. Sem TypeScript, documente com JSDoc os formatos de `equipe`, `parametros`, `escala` e `avisos`, e valide os parâmetros vindos da URL em tempo de execução. A imagem é gerada no cliente a partir do HTML da grade, com largura fixa de 1080px.

## Comandos
- Instalar: `npm install` (Node ≥ 22.12) e, para o E2E, `npx playwright install chromium`.
- Rodar (produção, sem painel): `npm run dev` · homologação (com painel e `?p=`): `npm run dev:homolog`.
  Só no dev: `?demo`, `?demo=grande` ou `?demo=gerente-sozinho` abre direto com uma escala de exemplo.
- Testes de domínio, propriedade e UI: `npm test` · E2E (builds reais de produção e homologação): `npm run test:e2e`.
- Build de produção: `npm run build` (pasta `dist`) · build de homologação: `npm run build:homolog` (pasta `dist-homolog`).
- Garantir que o painel não está em produção: `npm run verificar:producao`.
- Decisões de implementação e perguntas propostas: `docs/DECISOES-IMPLEMENTACAO.md`.
