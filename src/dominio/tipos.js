/**
 * Formatos de dados do domínio (JSDoc, o projeto é JavaScript sem TypeScript).
 * Este arquivo não exporta código: só documenta os tipos usados no cálculo e na UI.
 */

/**
 * Código de dia da semana.
 * @typedef {'seg'|'ter'|'qua'|'qui'|'sex'|'sab'|'dom'} Dia
 */

/**
 * Identificador de setor. A Gerência é tratada como setor (R4).
 * @typedef {'moda'|'eletro'|'crediario'|'gerencia'} SetorId
 */

/**
 * Critério de desempate (§4, ordem configurável).
 * @typedef {'espalharFolgas'|'manterFolga'|'equilibrarAlmocos'} Criterio
 */

/**
 * Equipe preenchida pelo gerente (§3).
 * @typedef {Object} Equipe
 * @property {string} filial Nome da filial (obrigatório).
 * @property {string[]} moda Nomes na ordem digitada.
 * @property {string[]} eletro
 * @property {string[]} crediario
 * @property {string} gerente Obrigatório.
 * @property {string} [gerenteAdministrativo] Opcional.
 */

/**
 * Parâmetros de cálculo (§6). Horários em minutos desde 00:00; durações em minutos.
 * @typedef {Object} Parametros
 * @property {number} abertura
 * @property {number} fechamento
 * @property {Dia[]} diasFuncionamento Dias abertos na semana normal.
 * @property {number} diasTrabalhoPorSemana 5 na escala 5x2.
 * @property {number} jornadaDiaria
 * @property {number} intervaloAlmoco Também é a duração do bloco de almoço.
 * @property {number} maxContinuo
 * @property {number} inicioPrimeiroBloco
 * @property {number} limiteSaidaAlmoco Último horário em que um bloco pode começar.
 * @property {Dia[]} diasSemFolga
 * @property {number} maxFolgasPorSetorDia
 * @property {Record<SetorId, {min: number, max: number}>} setores
 * @property {number} minNoSetorAlmoco
 * @property {Criterio[]} ordemCriterios
 * @property {Dia|null} diaLimiteFolgas Dia da R14 (padrão sexta).
 * @property {{vermelhoAte: number, amareloAte: number}} cores
 */

/**
 * Bloco de almoço (R7).
 * @typedef {Object} Bloco
 * @property {number} indice 0, 1, 2…
 * @property {number} inicio Minutos.
 * @property {number} fim Minutos.
 */

/**
 * Pessoa na escala gerada.
 * @typedef {Object} PessoaEscala
 * @property {string} nome
 * @property {SetorId} setor
 * @property {Dia[]} folgas Folgas em dias de loja aberta (semana normal: 1; domingo aberto: 2).
 * @property {Dia} folgaHabitual Folga de segunda a sexta na semana normal.
 * @property {Dia|null} folgaMovida Domingo aberto: dia que recebeu a folga que seria no domingo (null se a folga ficou no domingo ou na semana normal).
 * @property {number} bloco Índice do bloco de almoço (fixo para a semana, R8).
 */

/**
 * Setor na escala gerada.
 * @typedef {Object} SetorEscala
 * @property {SetorId} id
 * @property {string} nome
 * @property {PessoaEscala[]} pessoas Na ordem digitada.
 */

/**
 * Escala gerada.
 * @typedef {Object} Escala
 * @property {boolean} domingoAberto
 * @property {Dia[]} diasAbertos Colunas da grade.
 * @property {Dia[]} diasElegiveis Dias em que se pode folgar.
 * @property {Bloco[]} blocos
 * @property {{inicio: number, fim: number}} turno Horário de trabalho de todos (R3).
 * @property {SetorEscala[]} setores
 */

/**
 * Aviso exibido no topo do resultado (R10, R11, R12, R5, R15).
 * @typedef {Object} Aviso
 * @property {'R5'|'R10'|'R11'|'R12'|'R15'} regra
 * @property {'setor-descoberto'|'setor-vazio'|'gerente-de-folga'|'folgas-no-mesmo-dia'|'domingos'|'regra-relaxada'} tipo
 * @property {'alerta'|'atencao'} gravidade alerta = vermelho, atencao = laranja.
 * @property {SetorId} [setor]
 * @property {Dia} [dia]
 * @property {number} [inicio]
 * @property {number} [fim]
 * @property {string[]} [deFolga]
 * @property {string[]} [noAlmoco]
 * @property {string} mensagem Texto pronto para a tela.
 */

export {};
