/**
 * Cálculo da escala 5x2 (SPEC §4 e §5). Função pura: sem UI, sem data/hora do sistema,
 * sem aleatoriedade. Mesma entrada + mesmos parâmetros = mesma escala.
 *
 * Como funciona
 * - Cada setor é resolvido por busca exaustiva (§5). As pessoas de um setor são
 *   intercambiáveis para todas as regras e critérios, então a busca percorre apenas
 *   combinações em ordem não decrescente (multiconjuntos de "dia de folga × bloco de almoço")
 *   e entrega os dias/blocos às pessoas na ordem em que os nomes foram digitados
 *   (desempate final, §4 "Determinismo").
 * - Restrições que a busca nunca viola:
 *     R1/R13 (5 dias de trabalho, folgas só em dias elegíveis), R2 (dias sem folga),
 *     R5 (no máximo N folgas por setor no dia; só sobe para o mínimo possível quando o setor
 *     tem mais folgas que dias), R6 (Gerência: no máximo 1 folga por dia), R14 (sexta),
 *     R7/R8 (bloco fixo por pessoa).
 * - Ordem de preferência entre as escalas válidas:
 *     1º cobertura dos setores (R10: menor falta de gente do setor em cada faixa do dia);
 *     depois os critérios na ordem do parâmetro `ordemCriterios`:
 *       espalharFolgas    → vetor de folgas por dia em ordem decrescente, o menor possível;
 *       manterFolga       → domingo aberto: menos pessoas perdendo a folga de sempre;
 *       equilibrarAlmocos → maximiza o menor número de pessoas NA LOJA em qualquer faixa
 *                           (e depois o segundo menor, etc.).
 * - "Pessoas na loja" junta os setores; por isso os setores são resolvidos em sequência
 *   (Moda, Eletro, Crediário, Gerência) e depois revistos em rodadas, cada setor trocando de
 *   escala só se achar uma estritamente melhor com os outros fixos.
 * - Semana com domingo aberto (R13, critério 2, §5): parte da semana normal. Cada pessoa
 *   mantém a folga de sempre e o almoço de sempre; a busca escolhe só a segunda folga.
 */
import { PARAMETROS_PADRAO } from '../config/parametrosPadrao.js';
import { montarAvisos } from './avisos.js';
import { calcularBlocos, calcularSegmentos, calcularTurno } from './blocos.js';
import { ordenarDias } from './dias.js';
import { montarSetores } from './setores.js';

/** Rodadas de revisão entre setores (critério "equilibrar almoços" olha a loja toda). */
const MAX_RODADAS = 3;

/**
 * Gera a escala da semana.
 * @param {import('./tipos.js').Equipe} equipe
 * @param {import('./tipos.js').Parametros} [parametros]
 * @param {{domingoAberto?: boolean}} [opcoes]
 * @returns {{escala: import('./tipos.js').Escala, avisos: import('./tipos.js').Aviso[]}}
 */
export function gerarEscala(equipe, parametros = PARAMETROS_PADRAO, opcoes = {}) {
  const p = parametros;
  const domingoAberto = Boolean(opcoes.domingoAberto);
  const setores = montarSetores(equipe);
  const blocos = calcularBlocos(p);
  if (blocos.length === 0) {
    throw new Error('Parâmetros inválidos: nenhum bloco de almoço começa até o limite de saída.');
  }
  const turno = calcularTurno(p);
  const segmentos = calcularSegmentos(turno, blocos);

  const normal = resolverSemana(setores, p, criarContexto(p, false, blocos, segmentos), null);
  const final = domingoAberto
    ? resolverSemana(setores, p, criarContexto(p, true, blocos, segmentos), normal)
    : normal;

  const escala = montarEscala(setores, final, normal, domingoAberto, blocos, turno);
  const avisos = montarAvisos(escala, p, final.relaxamentos);
  return { escala, avisos };
}

/**
 * Dias abertos, dias elegíveis para folga e quantas folgas cada pessoa tem na semana.
 */
function criarContexto(p, domingoAberto, blocos, segmentos) {
  const abertos = ordenarDias(domingoAberto ? [...p.diasFuncionamento, 'dom'] : p.diasFuncionamento);
  const semFolga = new Set(p.diasSemFolga);
  const elegiveis = abertos.filter((d) => !semFolga.has(d));
  const folgasPorPessoa = abertos.length - p.diasTrabalhoPorSemana;
  if (folgasPorPessoa < 0 || folgasPorPessoa > elegiveis.length) {
    throw new Error('Parâmetros inválidos: os dias de funcionamento não comportam a escala 5x2.');
  }
  const elegiveisIdx = elegiveis.map((d) => abertos.indexOf(d));
  const idxLimite = p.diaLimiteFolgas && elegiveis.includes(p.diaLimiteFolgas)
    ? abertos.indexOf(p.diaLimiteFolgas)
    : -1;
  return {
    domingoAberto,
    abertos,
    elegiveisIdx,
    folgasPorPessoa,
    blocos,
    segmentos,
    segBloco: Int32Array.from(segmentos.map((s) => s.bloco)),
    idxLimite,
  };
}

/**
 * Resolve todos os setores de uma semana.
 * @returns {{ctx: object, porSetor: ({dias: number[], bloco: number}[]|null)[], relaxamentos: object[]}}
 */
function resolverSemana(setores, p, ctx, base) {
  const tam = ctx.abertos.length * ctx.segmentos.length;
  const totalPessoas = setores.reduce((acc, s) => acc + s.pessoas.length, 0);

  // 1) Uma vez por setor: as escalas ótimas nos critérios do próprio setor que vêm antes de
  //    "equilibrar almoços" (esse olha a loja toda e depende dos outros setores).
  const espacos = setores.map((s, k) =>
    (s.pessoas.length ? prepararSetor(s, p, ctx, base ? base.porSetor[k] : null, totalPessoas) : null));

  // 2) Rodadas: cada setor escolhe, entre os seus candidatos, o melhor para a loja com os
  //    outros setores fixos. Depois da 1ª rodada, só troca se achar um estritamente melhor.
  const escolhas = setores.map(() => null);
  const presencas = setores.map(() => null);
  for (let rodada = 0; rodada < MAX_RODADAS; rodada++) {
    let mudou = false;
    for (let k = 0; k < setores.length; k++) {
      if (!espacos[k]) continue;
      const outros = new Int32Array(tam);
      presencas.forEach((pr, j) => {
        if (j === k || !pr) return;
        for (let i = 0; i < tam; i++) outros[i] += pr[i];
      });
      const r = escolherCandidato(espacos[k], outros, escolhas[k]);
      if (r.mudou) {
        escolhas[k] = r.escolha;
        presencas[k] = espacos[k].avaliador.presencaDe(r.escolha);
        mudou = true;
      }
    }
    if (!mudou) break;
  }

  const porSetor = escolhas.map((escolha, k) => (escolha
    ? Array.from(escolha, (o, i) => {
      const op = espacos[k].opcoes[i][o];
      // diasCodigo: a semana com domingo aberto parte desta solução (dias por código).
      return { ...op, opcao: o, diasCodigo: op.dias.map((d) => ctx.abertos[d]) };
    })
    : null));
  const relaxamentos = [];
  setores.forEach((s, k) => {
    if (espacos[k] && !espacos[k].config.usarR14) relaxamentos.push({ regra: 'R14', setor: s.id });
  });
  return { ctx, porSetor, relaxamentos };
}

/**
 * Prepara um setor: monta as opções de cada pessoa, acha o menor teto de folgas por dia com
 * solução (R5; R14 só é relaxada se não houver nenhuma) e enumera os candidatos.
 */
function prepararSetor(setor, p, ctx, baseSetor, totalPessoas) {
  const n = setor.pessoas.length;
  const { opcoes, anterior } = montarOpcoes(n, ctx, baseSetor);
  const totalFolgas = n * ctx.folgasPorPessoa;
  const nElegiveis = ctx.elegiveisIdx.length;
  const capRegra = setor.id === 'gerencia' ? 1 : p.maxFolgasPorSetorDia; // R6 / R5
  const capMinimo = Math.max(capRegra, Math.ceil(totalFolgas / Math.max(1, nElegiveis)));

  const ordem = ['cobertura', ...p.ordemCriterios];
  const idxLoja = ordem.indexOf('equilibrarAlmocos');
  const prefixo = idxLoja >= 0 ? ordem.slice(0, idxLoja) : ordem;
  const sufixo = idxLoja >= 0 ? ordem.slice(idxLoja) : [];

  for (const usarR14 of [true, false]) {
    for (let cap = capMinimo; cap <= Math.max(capMinimo, n); cap++) {
      const config = { cap, usarR14 };
      const avaliador = criarAvaliador(n, opcoes, ctx, p, totalPessoas);
      const candidatos = enumerarCandidatos({ n, opcoes, anterior, config, ctx, avaliador, prefixo });
      if (candidatos.length) return { n, opcoes, config, avaliador, candidatos, sufixo };
    }
  }
  throw new Error(`Não foi possível montar a escala do setor ${setor.nome}.`);
}

/**
 * Opções de cada pessoa ({dias de folga (índices), bloco de almoço}) e, para quebrar simetria,
 * o índice da pessoa anterior intercambiável com ela (ou -1).
 */
function montarOpcoes(n, ctx, baseSetor) {
  const nBlocos = ctx.blocos.length;
  const opcoes = [];
  const chaves = [];
  for (let i = 0; i < n; i++) {
    const lista = [];
    if (!baseSetor) {
      for (const dias of combinacoes(ctx.elegiveisIdx, ctx.folgasPorPessoa)) {
        for (let b = 0; b < nBlocos; b++) lista.push({ dias, bloco: b, perde: 0 });
      }
      chaves.push('*');
    } else {
      const base = baseSetor[i];
      const fixos = base.diasCodigo
        .map((d) => ctx.abertos.indexOf(d))
        .filter((d) => ctx.elegiveisIdx.includes(d));
      const extras = ctx.folgasPorPessoa - fixos.length;
      const livres = ctx.elegiveisIdx.filter((d) => !fixos.includes(d));
      if (extras >= 0) {
        for (const combo of combinacoes(livres, extras)) {
          lista.push({ dias: [...fixos, ...combo].sort((a, b) => a - b), bloco: base.bloco, perde: 0 });
        }
      } else {
        for (const combo of combinacoes(fixos, ctx.folgasPorPessoa)) {
          lista.push({ dias: combo, bloco: base.bloco, perde: 1 });
        }
      }
      chaves.push(`${fixos.join(',')}|${base.bloco}`);
    }
    opcoes.push(lista);
  }
  const anterior = chaves.map((k, i) => {
    for (let j = i - 1; j >= 0; j--) if (chaves[j] === k) return j;
    return -1;
  });
  return { opcoes, anterior };
}

/** Combinações de k itens, em ordem lexicográfica. */
function combinacoes(itens, k) {
  const res = [];
  const atual = [];
  (function rec(inicio) {
    if (atual.length === k) {
      res.push(atual.slice());
      return;
    }
    for (let i = inicio; i < itens.length; i++) {
      atual.push(itens[i]);
      rec(i + 1);
      atual.pop();
    }
  })(0);
  return res;
}

/**
 * Estado incremental de um setor durante a busca e o cálculo de cada critério.
 * Todo critério vira um vetor em que "lexicograficamente menor" é melhor.
 */
function criarAvaliador(n, opcoes, ctx, p, totalPessoas) {
  const D = ctx.abertos.length;
  const B = ctx.blocos.length;
  const S = ctx.segmentos.length;
  const { segBloco, elegiveisIdx } = ctx;
  const E = elegiveisIdx.length;
  const minAlm = p.minNoSetorAlmoco;

  const off = new Int32Array(D); // folgas do setor por dia
  const offB = new Int32Array(D * B); // folgas por dia e bloco de almoço
  const alm = new Int32Array(B); // pessoas por bloco de almoço
  const pres = new Int32Array(D * S); // pessoas do setor na loja por (dia, faixa)
  let perdidos = 0; // domingo aberto: pessoas que perderam a folga de sempre

  const buffers = {
    cobertura: new Int32Array(1),
    espalharFolgas: new Int32Array(E),
    manterFolga: new Int32Array(1),
    equilibrarAlmocos: new Int32Array(totalPessoas + 1),
  };

  const aplicar = (i, o, sinal) => {
    const op = opcoes[i][o];
    for (let t = 0; t < op.dias.length; t++) {
      off[op.dias[t]] += sinal;
      offB[op.dias[t] * B + op.bloco] += sinal;
    }
    alm[op.bloco] += sinal;
    perdidos += sinal * op.perde;
  };

  const calcularPresenca = () => {
    for (let d = 0; d < D; d++) {
      const trabalham = n - off[d];
      for (let s = 0; s < S; s++) {
        const b = segBloco[s];
        pres[d * S + s] = b >= 0 ? trabalham - (alm[b] - offB[d * B + b]) : trabalham;
      }
    }
  };

  /** @param {Int32Array|null} outros presença dos outros setores (só para equilibrarAlmocos) */
  const calcular = (criterio, outros) => {
    const buf = buffers[criterio];
    switch (criterio) {
      case 'cobertura': {
        // R10: falta de gente do setor em cada faixa do dia (soma de quanto falta para o mínimo).
        let falta = 0;
        for (let i = 0; i < pres.length; i++) if (pres[i] < minAlm) falta += minAlm - pres[i];
        buf[0] = falta;
        return buf;
      }
      case 'espalharFolgas': {
        // Folgas por dia elegível em ordem decrescente: menor vetor = folgas mais espalhadas.
        for (let e = 0; e < E; e++) buf[e] = off[elegiveisIdx[e]];
        for (let a = 1; a < E; a++) {
          const v = buf[a];
          let b = a - 1;
          while (b >= 0 && buf[b] < v) {
            buf[b + 1] = buf[b];
            b--;
          }
          buf[b + 1] = v;
        }
        return buf;
      }
      case 'manterFolga':
        buf[0] = perdidos;
        return buf;
      case 'equilibrarAlmocos': {
        // Pessoas NA LOJA em cada (dia, faixa). Maximizar o menor valor, depois o 2º menor…
        // equivale a comparar o histograma a partir do 0: menos ocorrências de valores baixos é melhor.
        buf.fill(0);
        for (let i = 0; i < pres.length; i++) buf[outros[i] + pres[i]] += 1;
        return buf;
      }
      default:
        throw new Error(`Critério desconhecido: ${criterio}`);
    }
  };

  const respeitaR14 = (limite) => {
    if (limite < 0) return true;
    const v = off[limite];
    for (let e = 0; e < E; e++) {
      const d = elegiveisIdx[e];
      if (d !== limite && off[d] < v) return false;
    }
    return true;
  };

  const aplicarEscolha = (escolha, sinal) => {
    for (let i = 0; i < n; i++) aplicar(i, escolha[i], sinal);
  };

  /** Presença do setor por (dia, faixa) para uma escolha completa. */
  const presencaDe = (escolha) => {
    aplicarEscolha(escolha, 1);
    calcularPresenca();
    const copia = pres.slice();
    aplicarEscolha(escolha, -1);
    return copia;
  };

  return { off, aplicar, aplicarEscolha, calcularPresenca, calcular, respeitaR14, presencaDe };
}

/**
 * Busca exaustiva com poda pelo teto de folgas por dia (R5/R6) e filtro da R14. Devolve, na
 * ordem da busca (= ordem lexicográfica das escolhas, que segue a ordem digitada), todas as
 * escolhas empatadas no melhor valor dos critérios do `prefixo`.
 */
function enumerarCandidatos({ n, opcoes, anterior, config, ctx, avaliador, prefixo }) {
  const { cap } = config;
  const limite = config.usarR14 ? ctx.idxLimite : -1;
  const { off, aplicar, calcularPresenca, calcular, respeitaR14 } = avaliador;
  const escolha = new Int32Array(n);
  const melhor = new Array(prefixo.length).fill(null);
  let candidatos = [];

  const folha = () => {
    if (!respeitaR14(limite)) return;
    calcularPresenca();
    if (candidatos.length === 0) {
      prefixo.forEach((c, i) => { melhor[i] = calcular(c, null).slice(); });
      candidatos.push(escolha.slice());
      return;
    }
    for (let c = 0; c < prefixo.length; c++) {
      const v = calcular(prefixo[c], null);
      const cmp = compararVetores(v, melhor[c]);
      if (cmp > 0) return;
      if (cmp < 0) {
        melhor[c] = v.slice();
        for (let r = c + 1; r < prefixo.length; r++) melhor[r] = calcular(prefixo[r], null).slice();
        candidatos = [escolha.slice()];
        return;
      }
    }
    candidatos.push(escolha.slice());
  };

  const dfs = (i) => {
    if (i === n) {
      folha();
      return;
    }
    const ops = opcoes[i];
    // Pessoas intercambiáveis recebem opções em ordem não decrescente (sem repetir permutações).
    const ini = anterior[i] >= 0 ? escolha[anterior[i]] : 0;
    for (let o = ini; o < ops.length; o++) {
      const dias = ops[o].dias;
      let cabe = true;
      for (let t = 0; t < dias.length; t++) {
        if (off[dias[t]] >= cap) {
          cabe = false;
          break;
        }
      }
      if (!cabe) continue;
      aplicar(i, o, 1);
      escolha[i] = o;
      dfs(i + 1);
      aplicar(i, o, -1);
    }
  };
  dfs(0);
  return candidatos;
}

/**
 * Entre os candidatos do setor, escolhe o melhor pelos critérios que faltam (a partir de
 * "equilibrar almoços", que olha a loja toda) com os outros setores fixos. Empate: o primeiro.
 * Com `atual`, só troca por um estritamente melhor.
 */
function escolherCandidato(espaco, outros, atual) {
  const { avaliador, candidatos, sufixo } = espaco;
  if (sufixo.length === 0) {
    return atual ? { mudou: false, escolha: atual } : { mudou: true, escolha: candidatos[0] };
  }
  let melhor = null;
  let melhorComp = null;

  const avaliar = (escolha) => {
    avaliador.aplicarEscolha(escolha, 1);
    avaliador.calcularPresenca();
    let resultado = 0;
    if (!melhor) {
      melhorComp = sufixo.map((c) => avaliador.calcular(c, outros).slice());
      resultado = -1;
    } else {
      for (let c = 0; c < sufixo.length; c++) {
        const v = avaliador.calcular(sufixo[c], outros);
        const cmp = compararVetores(v, melhorComp[c]);
        if (cmp > 0) break;
        if (cmp < 0) {
          melhorComp[c] = v.slice();
          for (let r = c + 1; r < sufixo.length; r++) melhorComp[r] = avaliador.calcular(sufixo[r], outros).slice();
          resultado = -1;
          break;
        }
      }
    }
    avaliador.aplicarEscolha(escolha, -1);
    if (resultado < 0) melhor = escolha;
    return resultado < 0;
  };

  if (atual) avaliar(atual);
  let mudou = !atual;
  for (const c of candidatos) {
    if (c === atual) continue;
    if (avaliar(c)) mudou = true;
  }
  return { mudou, escolha: melhor };
}

/** Comparação lexicográfica: -1 se a < b, 0 se iguais, 1 se a > b. */
function compararVetores(a, b) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  return 0;
}

/**
 * Converte a solução interna (índices) no formato público da escala.
 */
function montarEscala(setores, final, normal, domingoAberto, blocos, turno) {
  const ctx = final.ctx;
  const ctxNormal = normal.ctx;
  return {
    domingoAberto,
    diasAbertos: ctx.abertos.slice(),
    diasElegiveis: ctx.elegiveisIdx.map((i) => ctx.abertos[i]),
    blocos: blocos.map((b) => ({ ...b })),
    turno: { ...turno },
    setores: setores.map((s, k) => ({
      id: s.id,
      nome: s.nome,
      pessoas: s.pessoas.map((nome, i) => {
        const sol = final.porSetor[k][i];
        const folgas = sol.dias.map((d) => ctx.abertos[d]);
        const habituais = normal.porSetor[k][i].dias.map((d) => ctxNormal.abertos[d]);
        const extra = folgas.filter((d) => !habituais.includes(d));
        return {
          nome,
          setor: s.id,
          folgas,
          folgaHabitual: habituais[0],
          folgaMovida: domingoAberto ? extra.find((d) => d !== 'dom') ?? null : null,
          bloco: sol.bloco,
        };
      }),
    })),
  };
}
