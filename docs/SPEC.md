# Escala 5x2 — Especificação (MVP)

Versão: 10/12/2026 · Responsável: Ícaro (QA, squad de inovação) · Solicitante: Emerson (regional)

> Fonte única de verdade. Se algo aqui conflitar com o design (`docs/design/`), **vale este documento**.
> Regra que não estiver aqui não deve ser inventada: registre em "Perguntas em aberto" e pergunte.

## 1. Objetivo

Ajudar o gerente de loja a montar a **nova escala 5x2** da filial: o sistema **sugere o dia de folga** de cada pessoa e **monta a escala de almoço**, mostrando a semana de forma visual e gerando uma imagem e um texto para compartilhar com a equipe.

## 2. Escopo do MVP

- Página web (front-end em **React, JavaScript**), hospedada na **Vercel**. Funciona no celular e no computador.
- **Nada é salvo**: o gerente preenche, vê a escala, baixa/copia. Recarregou, perdeu (avisar na tela).
- Folga **fixa**: a escala de uma semana vale para todas as semanas. A tela mostra **uma semana**.
- **Semana com domingo aberto** (exceção pontual): o padrão é a loja fechada no domingo. No resultado, o gerente alterna para "Calcular com loja aberta no domingo" e vê a outra escala **com a mesma equipe, sem preencher de novo** (R13).
- Painel de **parâmetros só em homologação** (sem token). Não existe no build de produção.

### Fora do escopo (por enquanto)
- Servente (terceirizada).
- Feriados, férias, atestados, afastamentos.
- Folga rotativa, visão mensal.
- Login, banco de dados, integração com ponto/RH/folha.
- Registrar quem fica "encarregado" na folga do gerente (só aviso).
- Filial com horário de funcionamento diferente do parâmetro (MVP usa o horário dos parâmetros para todas).

## 3. Entradas (formulário do gerente)

| Campo | Regra |
|---|---|
| Nome da filial | Texto livre, obrigatório. Aparece no título, na imagem e no texto. |
| Moda, Eletro, Crediário | Lista de nomes. Mín. e máx. por setor vêm dos parâmetros (padrão 2 e 8). |
| Gerente | 1 nome, obrigatório. |
| Gerente administrativo | Opcional. |

Erros que **impedem** gerar: setor abaixo do mínimo ou acima do máximo, nome vazio, nome repetido na filial, sem gerente.

## 4. Regras de negócio

| ID | Regra |
|---|---|
| R1 | Escala 5x2: cada pessoa trabalha 5 dias e folga 2: **domingo** + **1 dia entre segunda e sexta**. (Semana com domingo aberto: ver R13.) |
| R2 | **Sábado ninguém folga** (parâmetro: dias sem folga). Domingo a loja fica fechada, exceto na semana com domingo aberto (R13). |
| R3 | Jornada diária 8h24 (42h semanais) + intervalo de 1h36. Todos trabalham **08h30–18h30** (8h24 + 1h36 = 10h = loja aberta). |
| R4 | Setores: Moda, Eletro, Crediário e **Gerência**. A Gerência é tratada como um setor (gerente + administrativo opcional). |
| R5 | **No máximo 1 folga por setor em cada dia** (parâmetro). Quando o setor tem mais folgas na semana do que dias disponíveis (ex.: 6+ pessoas na semana normal, 4+ na semana com domingo aberto), o mínimo possível de folgas no mesmo dia. |
| R6 | Gerente e gerente administrativo **nunca folgam no mesmo dia** (consequência de R4 + R5). |
| R7 | Almoço em **blocos fixos de 1h36, seguidos, a partir das 11h00**. O almoço **começa até o limite de saída** (parâmetro, padrão **14h12** → **3 blocos**: 11h00–12h36, 12h36–14h12 e 14h12–15h48). Com limite 14h00 seriam só 2 blocos, e um setor de 3 pessoas ficaria sem ninguém no almoço em pelo menos um dia. |
| R8 | O almoço de cada pessoa é **o mesmo todos os dias** (fixo por pessoa). |
| R9 | Nenhum trecho de trabalho contínuo passa de **6h** (parâmetro). Com loja 08h30–18h30, isso equivale a saída para o almoço entre 10h54 e 14h30; a faixa 11h00–14h12 está contida (saída às 14h12 = 5h42 de manhã). |
| R10 | Durante o almoço, **pelo menos 1 pessoa do setor fica na loja** (parâmetro). Exceção: se só 1 pessoa do setor trabalha no dia, ela almoça e o setor fica descoberto → **aviso** (não bloqueia). |
| R11 | Gerência com 1 pessoa: no dia da folga do gerente → **aviso** "Gerente de folga. Defina quem fica encarregado." |
| R12 | Quando uma regra não puder ser cumprida, o sistema **gera a escala mesmo assim e mostra o aviso** dizendo qual regra, setor, dia e horário. Nunca gera uma escala que viole regra sem avisar. |
| R13 | **Semana com domingo aberto**: a loja abre de segunda a domingo. Cada pessoa continua com 5 dias de trabalho (42h) e **2 folgas**, escolhidas entre segunda, terça, quarta, quinta, sexta e **domingo** (sábado continua sem folga). O **domingo tem peso de dia normal**: sem preferência e sem restrição. Vale só para aquela semana; a escala habitual não muda. Horário do domingo: **o mesmo** dos outros dias (08h30–18h30, mesmos blocos de almoço). |
| R14 | **Sexta** (dia a evitar): em cada setor, a sexta tem **no máximo o menor número de folgas** entre os outros dias em que se pode folgar. Não precisa ser zero como no sábado. Ex.: 4 pessoas → 0 na sexta; 5 pessoas → 1 em cada dia, inclusive sexta; 6 pessoas → um dia com 2, e esse dia nunca é a sexta. Vale também na semana com domingo aberto (o domingo conta como "outro dia"). |
| R15 | Na semana com domingo aberto, mostrar sempre o aviso: **"Confira se cada pessoa folgou em pelo menos um domingo nas últimas 3 semanas."** O sistema não guarda histórico, então não verifica; só lembra. Base: regra do comércio (Lei 10.101/2000, art. 6º, parágrafo único), a confirmar com o RH. |

### Critérios de "escala ideal" (desempate, nesta ordem — parâmetro)
1. **Espalhar as folgas**: menor número de pessoas do mesmo setor folgando no mesmo dia (respeitando R14).
2. **Manter a folga de sempre** (só na semana com domingo aberto): cada pessoa mantém a folga habitual de segunda a sexta sempre que possível; o que muda é a segunda folga (que na semana normal é o domingo).
3. **Equilibrar os almoços**: maximizar o menor número de pessoas na loja em qualquer horário (o "ponto mais baixo" do dia).

Exemplo que define a ordem: setor com 5 pessoas → cada uma folga num dia de segunda a sexta (1 folga na sexta), em vez de 2 pessoas folgando juntas num dia de segunda a quinta. Referência: imagem "Escala de Trabalho 5x2 – Modelo Operacional por Tamanho de Equipe".

### Determinismo
A mesma entrada + mesmos parâmetros produz **sempre a mesma escala**. Desempate final: ordem em que os nomes foram digitados.

## 5. Algoritmo (orientação, não obrigação)

- O problema é pequeno: cada pessoa tem até 5 dias possíveis de folga. Um setor de 8 pessoas tem 5^8 ≈ 390 mil combinações → **busca exaustiva** por setor é viável e garante o ótimo (facilita provar nos testes).
- Semana com domingo aberto: se cada pessoa pudesse escolher 2 dias livremente (15 pares), um setor de 8 teria 15^8 ≈ 2,5 bilhões de combinações. Com o critério 2, a escala do domingo **parte da escala habitual** e escolhe só a segunda folga de cada pessoa (5 opções) → 5^8 ≈ 390 mil, busca exaustiva de novo. Os testes de propriedade confirmam que o espalhamento (critério 1) continua o melhor possível; se algum caso mostrar o contrário, cair para busca com poda.
- Folgas: resolver por setor; a Gerência também é um setor (R6 sai de R5).
- Almoço: dentro do setor, distribuir as pessoas nos blocos de modo a respeitar R10 no **pior dia** (o dia com mais folgas do setor) e depois equilibrar (critério 3).
- O cálculo é uma **função pura** `gerarEscala(equipe, parametros) → { escala, avisos }`, sem dependência de UI.

## 6. Parâmetros (painel de homologação)

| Parâmetro | Padrão |
|---|---|
| Abertura / fechamento da loja | 08:30 / 18:30 |
| Dias de funcionamento | Seg–Sáb |
| Jornada diária | 8h24 |
| Intervalo de almoço (duração do bloco) | 1h36 |
| Máx. horas contínuas sem intervalo | 6h |
| Início do primeiro bloco de almoço | 11:00 |
| Limite de saída para o almoço | 14:12 (3 blocos) |
| Dias sem folga | Sáb |
| Máx. folgas por setor no dia | 1 |
| Mín./máx. por setor | Moda, Eletro, Crediário: 2/8 · Gerência: 1/2 |
| Mínimo no setor durante o almoço | 1 |
| Ordem dos critérios | espalhar folgas → manter folga de sempre (domingo aberto) → equilibrar almoços |
| Dia com limite de folgas (R14) | Sex |
| Cores das contagens | 0 pessoas no setor = vermelho · 1 = amarelo · 2+ = verde |

- Os parâmetros ficam **na URL** (ex.: `?p=<JSON em base64url>`), para mandar um link com a configuração exata e reproduzir casos. Sem `?p`, usam-se os padrões (um único arquivo de configuração no código).
- Cada conjunto de parâmetros tem um **código curto** (hash), mostrado no rodapé da imagem ("Parâmetros: p-xxxx"). Padrão = `p-0001` ou equivalente.
- **Validação antes de aplicar** (erro impede aplicar):
  - jornada + intervalo > horário da loja aberta;
  - nenhum bloco de almoço começa até o limite de saída;
  - algum trecho de trabalho passaria do máximo contínuo;
  - mínimo > máximo em algum setor.
- O painel **não existe no build de produção** (flag de build, ex.: `VITE_HOMOLOG=true`), e a URL com `?p` é ignorada em produção.

## 7. Saídas

1. **Grade de presença** (principal; é a imagem que o gerente baixa e compartilha): linhas = pessoas agrupadas por setor; colunas = Seg–Sáb (✓ na loja / "Folga"); coluna "Almoço" (uma vez por pessoa); linha final "Na loja" com o total por dia, colorida.
2. **Folgas por dia**: um cartão por dia com quem folga (e setor) e quantos ficam na loja.
3. **Almoços**: uma linha por bloco com quem almoça e, por dia, quantos ficam na loja durante o bloco.
4. **Hora a hora** (interativo): escolhe o dia; por setor, linha do tempo 08h30–18h30 de cada pessoa (trabalho, almoço, folga) e contagem por faixa colorida (0 vermelho, 1 amarelo, 2+ verde).
5. **Texto para WhatsApp**: por setor, uma linha por pessoa: `• Nome: folga <dia> · almoço <hh:mm–hh:mm>`, títulos em `*negrito*`. Sem tabelas.
6. **Imagem para baixar**: a grade (item 1), **largura fixa de 1080px** (independe da tela), com filial, data de geração e código dos parâmetros no rodapé.
7. **Avisos** no topo do resultado (R10, R11, R12).

Celular: abas **Por dia** (padrão), **Grade** (compacta, "F" = folga), **Almoços** e **Por hora**; barra fixa com "Baixar imagem" e "Texto WhatsApp". A imagem usa **Compartilhar** (Web Share API, abre WhatsApp ou "Salvar imagem") e "Salvar no aparelho".

**Semana normal × domingo aberto**: no resultado (computador e celular) há um seletor "Semana normal" (padrão) / "Calcular com loja aberta no domingo". Trocar não exige preencher de novo e pode ser feito quantas vezes quiser. Na versão com domingo:
- a grade ganha a coluna **Dom**; a folga que saiu do domingo para outro dia aparece destacada ("Folga*" com borda tracejada) e explicada na legenda;
- imagem, texto do WhatsApp e nome do arquivo trazem **"Semana com domingo aberto"**, para não ser confundida com a escala habitual quando circular no grupo;
- o aviso R15 aparece junto dos outros avisos.

## 8. Design

Referência visual em `docs/design/` (arquivos `.dc.html` exportados do canvas). Usar como referência de **layout, cores, tamanhos e textos**. O formato usa um runtime próprio do canvas (`<x-dc>`, `{{ }}`, `<sc-for>`, `DCLogic`): **não copiar esse runtime**, reimplementar com a stack do projeto.

- Design system: **Lebes Resolve** — fonte Gantari (Google Fonts); fundo `#fafafa`, texto `#212121`, secundário `#505059`, borda `#e1e1e6`, verde `#006847`, ação primária laranja `#ff9e1b` **com texto escuro `#212121`** (branco sobre laranja não passa contraste).
- Cores das tabelas: na loja `#e1f5ee`/`#085041`, folga `#faece7`/`#712b13`, contagens `#fac775`, `#e1f5ee`, `#9fe1cb`, `#5dcaa5`, descoberto `#f7c1c1`/`#791f1f`.
- Bordas de input com contraste ≥ 3:1 (`#8a8a94`), alvos de toque ≥ 44px.
- Os dados dos arquivos de design são **fictícios**. Eles usam os 3 blocos de almoço da R7.

## 9. Qualidade

- Testes do cálculo antes da UI (TDD). Cada teste cita a regra (`R5`, `R10`…). Cenários em `docs/aceite.feature`.
- **Testes de propriedade** (equipes aleatórias dentro dos limites, com e sem domingo aberto): para toda escala gerada, valem R1/R13, R2, R5 (quando possível), R7, R8, R9, R14, e todo descumprimento de R10/R11 aparece em `avisos`.
- Desempenho: semana com domingo aberto e setor de 8 pessoas gera em menos de 1 s num celular simples.
- Combinações de parâmetros por **pairwise**.
- E2E (Playwright): fluxo formulário → resultado → copiar texto → baixar imagem, em viewport de celular e computador.
- Verificar: build de produção **sem** painel de parâmetros; imagem baixada com 1080px de largura; download no iPhone (Safari costuma abrir a imagem em outra aba — considerar Web Share API).

## 10. Registro de decisões

| Data | Decisão | Motivo |
|---|---|---|
| 08/12 | O sistema **sugere** as folgas (não só valida). | "Ajudar a encontrar a escala ideal". |
| 08/12 | Intervalo de **1h36** (não 1h30 da imagem). | Fecha 8h24 + 1h36 = 10h = loja aberta. |
| 08/12 | Cobertura **por setor**. | Definido com a regional. |
| 10/12 | Sexta: **evitar**, não proibir. Espalhar folgas pesa mais (detalhado em R14). | Imagem de referência (equipe de 5 folga na sexta). |
| 10/12 | Gerência = setor próprio; com 1 gerente, aviso. | Administrativo é opcional; gerente define encarregado. |
| 10/12 | Setor de 1 pessoa no dia: pode almoçar, setor descoberto com aviso. | Definido com a regional. |
| 10/12 | Folga fixa; visão de 1 semana. | Gerente não refaz todo mês. |
| 10/12 | Sem persistência; front-end na Vercel. | MVP. |
| 10/12 | Almoço fixo por pessoa, em blocos seguidos de 1h36. | Simplicidade para equipe e visualização. |
| 10/12 | Saída para almoço entre 11h e 14h; máx. 6h contínuas. | Regional + regra legal (art. 71 CLT; validar com RH). |
| 10/12 | Limite de saída **14h12** → 3 blocos (substitui o limite 14h00). | Com 2 blocos, setor de 3 pessoas fica sem ninguém no almoço em algum dia. Dentro do limite legal (14h30). |
| 10/12 | Parâmetros na tela só em homologação, sem token, na URL. | Calibrar sem mexer em código. |
| 10/12 | Saídas: grade (imagem 1080px), folgas por dia, almoços, hora a hora, texto WhatsApp. | Gerente baixa a grade e compartilha. |
| 10/12 | Opção de **semana com domingo aberto**, domingo com peso de dia normal (R13). | Algumas semanas as lojas decidem abrir. |
| 10/12 | Sexta: no máximo o menor número de folgas dos outros dias, por setor (R14). | Sexta tem muito movimento, mas não precisa ser zero como o sábado. |
| 10/12 | Domingo aberto: mesmo horário; mantém a folga de sempre e muda só a segunda; aviso fixo da regra dos 3 domingos (R13, R15). | Confirmado com a regional. |
| 10/12 | Stack: **React + Node em JavaScript**, a mesma da squad. | Padrão do time. |
| 10/12 | Domingo aberto é escolhido **no resultado**, não no formulário; o padrão é fechado. | Ver as duas escalas sem preencher de novo. |

## 11. Perguntas em aberto

1. **Quem aprova** as regras (nome) e quem do **RH** valida jornada, intervalo e a regra dos 3 domingos (R15).
2. Filial com **horário diferente** de 08h30–18h30: bloquear ou tratar? (MVP: horário único dos parâmetros.)
3. Feriados, férias e afastamentos (fora do MVP).

Nenhuma dessas perguntas impede começar: a 1 é decidida fora do código, e a 2 e a 3 estão fora do MVP.
