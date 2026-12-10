# Escala 5x2 — decisões de implementação (para revisar)

Versão: 10/12/2026 · Complementa o `docs/SPEC.md` (que continua sendo a fonte de verdade).

Este documento lista **onde o SPEC deixa margem** e qual leitura o código adotou, com um exemplo do efeito.
Nenhuma regra nova foi criada: quando foi preciso escolher, a escolha está aqui, com uma pergunta
proposta para a seção "Perguntas em aberto" do SPEC.

## 1. Como o cálculo funciona

`gerarEscala(equipe, parametros, { domingoAberto })` em `src/dominio/gerarEscala.js` é uma função pura
(sem data/hora, sem aleatoriedade).

1. **Por setor, busca exaustiva** (SPEC §5). As pessoas de um setor são intercambiáveis para todas as
   regras, então a busca percorre combinações de "dia de folga × bloco de almoço" sem repetir permutações.
   Setor de 8 pessoas: ~26 mil combinações na semana normal; a semana com domingo aberto, 8/8/8/2 pessoas,
   roda em ~0,1 s no computador.
2. **Restrições que nunca são violadas:** R1/R13 (5 dias de trabalho), R2 (sábado), R5 (teto de folgas
   por setor no dia, que só sobe para o mínimo possível quando o setor tem mais folgas que dias),
   R6, R14 (sexta), R7/R8 (bloco fixo), R9 (garantida pela validação dos parâmetros).
3. **Entre as escalas válidas, a melhor é escolhida nesta ordem:**
   1. cobertura dos setores (R10): a menor falta de gente do setor em cada faixa do dia;
   2. os critérios na ordem do parâmetro (padrão: espalhar folgas → manter folga de sempre → equilibrar almoços);
   3. desempate final pela ordem em que os nomes foram digitados.
4. **Semana com domingo aberto:** parte da semana normal; cada pessoa mantém a folga de sempre e o
   almoço de sempre, e a busca escolhe só a segunda folga (SPEC §5).
5. Avisos: R10 (setor descoberto), R11 (gerente de folga), R5 (setor com mais folgas que dias),
   R15 (domingos), R12 (qualquer regra que a busca precisasse relaxar; não deve acontecer).

## 2. Interpretações adotadas

| # | Ponto | O que o SPEC diz | O que foi implementado | Efeito / exemplo |
|---|---|---|---|---|
| D1 | Cobertura × critérios | R10 é regra; critérios são desempate | A cobertura (R10) vem **antes** dos três critérios | Nunca se troca cobertura por "espalhar melhor". Na prática só pesa em setores pequenos, onde o R5 já fixa o espalhamento. |
| D2 | Critério 1 "espalhar" | "menor número de pessoas do mesmo setor folgando no mesmo dia" | Vetor de folgas por dia em ordem decrescente, o menor possível (minimiza o pior dia, depois o segundo pior…) | Setor de 6: um dia com 2 e os outros com 1 (e não 2, 2, 1, 1, 0), como pede o aceite. |
| D3 | Critério 3 "equilibrar almoços" | "maximizar o menor número de pessoas **na loja** em qualquer horário" | Lido literalmente: conta a **loja toda**. Os setores são resolvidos em sequência e revistos em até 3 rodadas | Sem isso, cada setor poria a 1ª pessoa na segunda-feira e a segunda ficaria vazia. Com a equipe do design: folgas 3/2/3/2 de segunda a quinta. |
| D4 | Desempate final | "ordem em que os nomes foram digitados" | Entre escalas empatadas, a 1ª pessoa digitada recebe o dia mais cedo da semana e o 1º bloco de almoço | Determinístico e fácil de explicar. |
| D5 | Domingo aberto | Mantém a folga de sempre; muda a segunda | Também **mantém o almoço de sempre**. O domingo não tem preferência (R13) | Menos mudança para a equipe; o critério de espalhar continua ótimo (confirmado pelos testes de propriedade). |
| D6 | R6 | "consequência de R4 + R5" | Tratado como regra fixa: Gerência no máximo 1 folga por dia, mesmo que o parâmetro do R5 suba | Gerente e administrativo nunca folgam juntos, em qualquer configuração. |
| D7 | R5 com setor grande | "o mínimo possível de folgas no mesmo dia" | Gera a escala e mostra aviso de atenção do R5 (R12: nunca descumprir sem avisar) | Setor de 6: "Moda: 2 pessoas de folga na segunda (…)". |
| D8 | Gerência com 1 pessoa | R11 no dia da folga | Além do R11, aparece o R10: a Gerência fica sem ninguém no almoço do gerente nos dias em que ele trabalha (agrupado numa linha) | Pode ser visto como ruído. Ver pergunta P5. |
| D9 | Cores da linha "Na loja" | §6 define só cores por setor (0/1/2+) | Escala visual relativa à equipe: até 40% amarelo, até 60% claro, até 80% médio, acima forte (`ESCALA_VISUAL_TOTAIS` em `src/config/parametrosPadrao.js`) | Calibrado com os exemplos do design (equipe de 10). Ver P6. |
| D10 | Turno | R3: todos trabalham 08h30–18h30 | Turno = abertura até abertura + jornada + intervalo (= fechamento no padrão) | Se jornada + intervalo for **menor** que a loja aberta (o SPEC só bloqueia o maior), o fim do dia fica sem ninguém. Ver P7. |
| D11 | Intervalo × duração do bloco | §6: um parâmetro só | Um campo só no painel ("Intervalo de almoço (duração do bloco)") | O design mostra dois campos. |
| D12 | Mín./máx. do setor | "setor abaixo do mínimo ou acima do máximo" | Conta as linhas do formulário; linha vazia dá "Preencha o nome ou remova a linha." | — |
| D13 | Nome repetido | "nome repetido na filial" | Compara sem diferenciar maiúsculas e espaços extras; acento conta ("Fabio" ≠ "Fábio") | — |
| D14 | Nome do arquivo | Deve trazer "Semana com domingo aberto" | `escala-filial-042-centro-semana-com-domingo-aberto.png` (padrão do design: minúsculas e hífens) | Ver P9. |
| D15 | Imagem | §7.6: grade + filial, data e código no rodapé | A imagem **não** inclui os avisos (o quadro "GradeDomingo" do design tem uma caixa de avisos) | Os avisos são para o gerente, não para o grupo. Ver P9. |
| D16 | Resolução da imagem | 1080 px de largura | Exatamente 1080 px (pixelRatio 1) | Em telas de alta densidade a imagem pode parecer menos nítida; 2160 px (2x) resolveria, mas foge do SPEC. |
| D17 | Dias de trabalho por semana | "5x2" | Parâmetro `diasTrabalhoPorSemana: 5` no arquivo de configuração (não aparece no painel) | Evita número de regra fixo no código. |

## 3. Perguntas propostas para "Perguntas em aberto" do SPEC

4. **Critério 3** vale para a loja toda (como implementado, D3) ou por setor?
5. **Gerência com 1 pessoa:** mostrar também o setor descoberto no almoço do gerente todos os dias (D8) ou só o aviso de gerente de folga?
6. **Cores da linha "Na loja"** (total da loja): qual regra? (D9)
7. **Jornada + intervalo menor que a loja aberta:** erro, aviso ou permitido? (D10)
8. **Domingo aberto:** deve haver preferência para quem folga no domingo (ex.: quem não folgou domingo nas últimas semanas)? Hoje não há (R13).
9. **Imagem:** incluir os avisos? Nome do arquivo com espaços ("Semana com domingo aberto") ou com hífens? Resolução 1080 px ou 2160 px?
