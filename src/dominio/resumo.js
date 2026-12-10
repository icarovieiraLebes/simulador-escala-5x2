/**
 * Visões derivadas da escala (SPEC §7): grade, folgas por dia, almoços, hora a hora.
 * Funções puras, usadas pela UI e pela imagem.
 */
import { ESCALA_VISUAL_TOTAIS } from '../config/parametrosPadrao.js';
import { calcularSegmentos } from './blocos.js';
import { NOME_LONGO } from './dias.js';

/** Todas as pessoas da escala, na ordem dos setores e da digitação. */
export function todasAsPessoas(escala) {
  return escala.setores.flatMap((s) => s.pessoas);
}

/** A pessoa trabalha no dia? (o dia precisa estar aberto) */
export function trabalhaNoDia(escala, pessoa, dia) {
  return escala.diasAbertos.includes(dia) && !pessoa.folgas.includes(dia);
}

/**
 * Estado de uma célula da grade: 'trabalho', 'folga', 'folga-movida' (domingo aberto: folga
 * que saiu do domingo), ou 'fechado' (loja fechada).
 */
export function estadoCelula(escala, pessoa, dia) {
  if (!escala.diasAbertos.includes(dia)) return 'fechado';
  if (!pessoa.folgas.includes(dia)) return 'trabalho';
  return pessoa.folgaMovida === dia ? 'folga-movida' : 'folga';
}

/** Total de pessoas na loja por dia (linha "Na loja"). */
export function totaisPorDia(escala) {
  const pessoas = todasAsPessoas(escala);
  return escala.diasAbertos.map((dia) => ({
    dia,
    presentes: pessoas.filter((pe) => !pe.folgas.includes(dia)).length,
    total: pessoas.length,
  }));
}

/** Um cartão por dia: quem folga (e setor) e quantos ficam na loja. */
export function folgasPorDia(escala) {
  return escala.diasAbertos.map((dia) => {
    const folgas = [];
    for (const s of escala.setores) {
      for (const pe of s.pessoas) {
        if (pe.folgas.includes(dia)) {
          folgas.push({ nome: pe.nome, setor: s.id, setorNome: s.nome, movida: pe.folgaMovida === dia });
        }
      }
    }
    const total = todasAsPessoas(escala).length;
    return { dia, folgas, presentes: total - folgas.length, total, podeFolgar: escala.diasElegiveis.includes(dia) };
  });
}

/** Uma linha por bloco: quem almoça e, por dia, quantos ficam na loja durante o bloco. */
export function tabelaAlmocos(escala) {
  const pessoas = todasAsPessoas(escala);
  const setorNome = Object.fromEntries(escala.setores.map((s) => [s.id, s.nome]));
  return escala.blocos.map((bloco) => {
    const almocam = pessoas.filter((pe) => pe.bloco === bloco.indice);
    return {
      bloco,
      pessoas: almocam.map((pe) => ({ nome: pe.nome, setorNome: setorNome[pe.setor] })),
      porDia: escala.diasAbertos.map((dia) => ({
        dia,
        presentes: pessoas.filter((pe) => !pe.folgas.includes(dia) && pe.bloco !== bloco.indice).length,
        total: pessoas.length,
      })),
    };
  });
}

/**
 * Hora a hora de um dia: por setor, faixas com a contagem de pessoas do setor na loja e
 * a linha do tempo de cada pessoa.
 */
export function linhaDoTempo(escala, dia) {
  const segmentos = calcularSegmentos(escala.turno, escala.blocos);
  return {
    dia,
    turno: escala.turno,
    segmentos,
    setores: escala.setores.filter((s) => s.pessoas.length).map((s) => ({
      id: s.id,
      nome: s.nome,
      faixas: segmentos.map((seg) => ({
        inicio: seg.inicio,
        fim: seg.fim,
        contagem: s.pessoas.filter((pe) => !pe.folgas.includes(dia) && pe.bloco !== seg.bloco).length,
      })),
      pessoas: s.pessoas.map((pe) => {
        const b = escala.blocos[pe.bloco];
        return {
          nome: pe.nome,
          folga: pe.folgas.includes(dia),
          almoco: { inicio: b.inicio, fim: b.fim },
        };
      }),
    })),
  };
}

/** Nível de cor da contagem de um setor (§6: 0 vermelho, 1 amarelo, 2+ verde). */
export function nivelSetor(contagem, cores) {
  if (contagem <= cores.vermelhoAte) return 'vermelho';
  if (contagem <= cores.amareloAte) return 'amarelo';
  return 'verde';
}

/** Intensidade visual de um total da loja (1 = amarelo … 4 = verde forte). */
export function nivelTotal(presentes, total, escalaVisual = ESCALA_VISUAL_TOTAIS) {
  if (total <= 0) return 1;
  const r = presentes / total;
  if (r <= escalaVisual.amareloAte) return 1;
  if (r <= escalaVisual.claroAte) return 2;
  if (r <= escalaVisual.medioAte) return 3;
  return 4;
}

/** Frases curtas do resumo das regras no topo do resultado. */
export function resumoRegras(escala, p) {
  const frases = [];
  const porDia = escala.diasAbertos.map((dia) => ({
    dia,
    max: Math.max(0, ...escala.setores.map((s) => s.pessoas.filter((pe) => pe.folgas.includes(dia)).length)),
    total: escala.setores.reduce((acc, s) => acc + s.pessoas.filter((pe) => pe.folgas.includes(dia)).length, 0),
  }));
  const maxGeral = Math.max(0, ...porDia.map((d) => d.max));
  const m = p.maxFolgasPorSetorDia;
  frases.push(maxGeral <= m
    ? `Folgas espalhadas: no máximo ${m} por setor em cada dia.`
    : `Folgas espalhadas: até ${maxGeral} por setor no mesmo dia, só onde o setor tem mais folgas que dias.`);
  if (p.diaLimiteFolgas && escala.diasElegiveis.includes(p.diaLimiteFolgas)) {
    const lim = porDia.find((d) => d.dia === p.diaLimiteFolgas);
    const nome = NOME_LONGO[p.diaLimiteFolgas];
    frases.push(lim.total === 0
      ? `${nome}: nenhuma folga (dia evitado).`
      : `${nome}: ${lim.total} ${lim.total === 1 ? 'folga' : 'folgas'} (dia evitado: nunca mais que nos outros dias).`);
  }
  for (const d of p.diasSemFolga) {
    if (escala.diasAbertos.includes(d)) frases.push(`${NOME_LONGO[d]}: todos na loja.`);
  }
  return frases;
}
