/**
 * Parâmetros padrão do SPEC §6. ÚNICO lugar com os valores das regras.
 * Tempos em minutos desde 00:00 (horários) ou em minutos (durações).
 *
 * @type {import('../dominio/tipos.js').Parametros}
 */
export const PARAMETROS_PADRAO = Object.freeze({
  /** Abertura da loja (08:30). R3 */
  abertura: 8 * 60 + 30,
  /** Fechamento da loja (18:30). R3 */
  fechamento: 18 * 60 + 30,
  /** Dias de funcionamento na semana normal (Seg–Sáb). R2 */
  diasFuncionamento: Object.freeze(['seg', 'ter', 'qua', 'qui', 'sex', 'sab']),
  /** Dias trabalhados por semana: a escala é 5x2. R1/R13 */
  diasTrabalhoPorSemana: 5,
  /** Jornada diária (8h24). R3 */
  jornadaDiaria: 8 * 60 + 24,
  /** Intervalo de almoço = duração do bloco (1h36). R3/R7 */
  intervaloAlmoco: 60 + 36,
  /** Máximo de trabalho contínuo sem intervalo (6h). R9 */
  maxContinuo: 6 * 60,
  /** Início do primeiro bloco de almoço (11:00). R7 */
  inicioPrimeiroBloco: 11 * 60,
  /** Limite de saída para o almoço (14:12 → 3 blocos). R7 */
  limiteSaidaAlmoco: 14 * 60 + 12,
  /** Dias em que ninguém folga (Sáb). R2 */
  diasSemFolga: Object.freeze(['sab']),
  /** Máximo de folgas por setor no mesmo dia. R5 */
  maxFolgasPorSetorDia: 1,
  /** Mínimo e máximo de pessoas por setor. §3 */
  setores: Object.freeze({
    moda: Object.freeze({ min: 2, max: 8 }),
    eletro: Object.freeze({ min: 2, max: 8 }),
    crediario: Object.freeze({ min: 2, max: 8 }),
    gerencia: Object.freeze({ min: 1, max: 2 }),
  }),
  /** Mínimo de pessoas do setor na loja durante o almoço. R10 */
  minNoSetorAlmoco: 1,
  /** Ordem dos critérios de desempate. §4 */
  ordemCriterios: Object.freeze(['espalharFolgas', 'manterFolga', 'equilibrarAlmocos']),
  /** Dia com limite de folgas (R14). null = nenhum. */
  diaLimiteFolgas: 'sex',
  /**
   * Cores das contagens por setor (§6): até `vermelhoAte` pessoas = vermelho,
   * até `amareloAte` = amarelo, acima = verde.
   */
  cores: Object.freeze({ vermelhoAte: 0, amareloAte: 1 }),
});

/**
 * Escala visual da linha "Na loja" (total da loja por dia/horário), em fração da equipe.
 * Não é regra de negócio: só a intensidade do verde no design (amarelo = pouca gente,
 * verde mais forte = equipe mais cheia). Calibrado com os exemplos do design (equipe de 10:
 * até 4 amarelo, 5–6 claro, 7–8 médio, 9+ forte).
 */
export const ESCALA_VISUAL_TOTAIS = Object.freeze({
  amareloAte: 0.4,
  claroAte: 0.6,
  medioAte: 0.8,
});

/** Código mostrado no rodapé da imagem quando os parâmetros são os padrão. §6 */
export const CODIGO_PARAMETROS_PADRAO = 'p-0001';
