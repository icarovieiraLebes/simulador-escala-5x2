/**
 * Textos e contas de apoio das visões do resultado (grade, imagem, folgas, almoços, hora a hora).
 * Funções puras, sem React. Tudo sai da escala e dos parâmetros: nenhum valor de regra fixo aqui.
 */
import { DIAS, NOME_FRASE, descreverDias, juntarLista } from '../../dominio/dias.js';
import { formatarFaixa, formatarHora } from '../../dominio/tempo.js';
import { TITULO_DOMINGO_ABERTO } from '../../dominio/textoWhatsApp.js';
import { formatarDataGeracao } from '../comum/componentes.jsx';

/** Largura fixa da imagem baixada, em px (SPEC §7.6): a mesma no celular e no computador. */
export const LARGURA_IMAGEM = 1080;

/** Explicação da folga destacada na semana com domingo aberto (legendas da grade e das listas). */
export const TEXTO_FOLGA_MOVIDA = 'folga que saiu do domingo para outro dia nesta semana';

const capitalizar = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const listaDeDias = (dias) => juntarLista(dias.map((d) => NOME_FRASE[d]));
const pessoas = (n) => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;

/** Dias em que a loja fica fechada nesta escala (semana normal com os padrões: ['dom']). */
export function diasFechados(escala) {
  return DIAS.filter((d) => !escala.diasAbertos.includes(d));
}

/** Quantas folgas cada pessoa tem na semana (semana normal: 1 em dia de loja aberta; domingo aberto: 2). */
export function folgasPorPessoa(escala) {
  return Math.max(0, ...escala.setores.flatMap((s) => s.pessoas.map((pe) => pe.folgas.length)));
}

/** Título da grade e da imagem: "Escala da semana" ou "Semana com domingo aberto". */
export function tituloGrade(escala) {
  return escala.domingoAberto ? TITULO_DOMINGO_ABERTO : 'Escala da semana';
}

/**
 * Subtítulo da grade, montado a partir da escala:
 * - semana normal: "Loja 08h30–18h30, de segunda a sábado. Domingo fechada."
 * - domingo aberto: "Domingo conta como um dia normal. Cada pessoa folga 2 dias entre segunda e
 *   domingo, menos sábado."
 * @param {import('../../dominio/tipos.js').Escala} escala
 */
export function subtituloGrade(escala) {
  if (escala.domingoAberto) {
    const n = folgasPorPessoa(escala);
    const elegiveis = escala.diasElegiveis;
    const primeiro = elegiveis[0];
    const ultimo = elegiveis[elegiveis.length - 1];
    const entre = (d) => DIAS.indexOf(d) > DIAS.indexOf(primeiro) && DIAS.indexOf(d) < DIAS.indexOf(ultimo);
    const menos = escala.diasAbertos.filter((d) => !elegiveis.includes(d) && entre(d));
    return `Domingo conta como um dia normal. Cada pessoa folga ${n} ${n === 1 ? 'dia' : 'dias'} `
      + `entre ${NOME_FRASE[primeiro]} e ${NOME_FRASE[ultimo]}${menos.length ? `, menos ${listaDeDias(menos)}` : ''}.`;
  }
  const fechados = diasFechados(escala);
  const fechada = fechados.length ? ` ${capitalizar(listaDeDias(fechados))} fechada.` : '';
  return `Loja ${formatarFaixa(escala.turno.inicio, escala.turno.fim)}, ${descreverDias(escala.diasAbertos)}.${fechada}`;
}

/**
 * Rodapé da imagem (SPEC §7.6): "Filial 042 — Centro · Gerada em 10/12/2026 às 14:03 · Parâmetros: p-0001".
 * @param {string} filial
 * @param {Date|string|number|null|undefined} dataGeracao
 * @param {string} codigoParametros
 */
export function rodapeImagem(filial, dataGeracao, codigoParametros) {
  const partes = [String(filial ?? '').trim()];
  if (dataGeracao) partes.push(`Gerada em ${formatarDataGeracao(dataGeracao)}`);
  if (codigoParametros) partes.push(`Parâmetros: ${codigoParametros}`);
  return partes.filter(Boolean).join(' · ');
}

/** Texto abaixo da grade compacta do celular ("F = folga. Domingo: loja fechada. …"). */
export function notaGradeCompacta(escala) {
  const partes = ['F = folga.'];
  if (escala.domingoAberto) partes.push(`F* = ${TEXTO_FOLGA_MOVIDA}.`);
  const fechados = diasFechados(escala);
  if (fechados.length) partes.push(`${capitalizar(listaDeDias(fechados))}: loja fechada.`);
  partes.push('O horário de almoço de cada pessoa está na aba Almoços e na imagem baixada.');
  return partes.join(' ');
}

/** Quando o dia não tem folga: "Ninguém folga" (dia sem folga pela regra) ou "Sem folgas". */
export function textoSemFolgas(podeFolgar) {
  return podeFolgar ? 'Sem folgas' : 'Ninguém folga';
}

/**
 * Linha do cartão do dia no celular: "Folgam: Diego (Eletro), Iara (Gerência)".
 * A folga que saiu do domingo ganha "*".
 * @param {{folgas: {nome: string, setorNome: string, movida: boolean}[], podeFolgar: boolean}} cartao
 */
export function textoFolgasDoDia(cartao) {
  if (!cartao.folgas.length) return textoSemFolgas(cartao.podeFolgar);
  const nomes = cartao.folgas.map((f) => `${f.nome}${f.movida ? '*' : ''} (${f.setorNome})`);
  return `${cartao.folgas.length === 1 ? 'Folga' : 'Folgam'}: ${nomes.join(', ')}`;
}

/** Quem almoça no bloco: "Ana (Moda), Elisa (Eletro), Gabi (Crediário)". */
export function quemAlmoca(pessoasDoBloco) {
  if (!pessoasDoBloco.length) return 'Ninguém neste bloco.';
  return pessoasDoBloco.map((pe) => `${pe.nome} (${pe.setorNome})`).join(', ');
}

/** Rodapé dos almoços no celular: "Saída para o almoço até 14h12: 3 blocos fixos." */
export function textoBlocosFixos(parametros, escala) {
  const n = escala.blocos.length;
  return `Saída para o almoço até ${formatarHora(parametros.limiteSaidaAlmoco)}: ${n} ${n === 1 ? 'bloco fixo' : 'blocos fixos'}.`;
}

/** Posição (0–100) de um horário dentro do turno, para as barras do hora a hora. */
export function porcentagem(minutos, turno) {
  return ((minutos - turno.inicio) / (turno.fim - turno.inicio)) * 100;
}

/**
 * Marcas de hora cheia dentro do turno (sem as pontas): de 1 em 1h no computador (9h…18h),
 * de 2 em 2h no celular (9h, 11h, …).
 * @returns {{rotulo: string, esquerda: number}[]}
 */
export function marcasDeHora(turno, passoHoras = 1) {
  const marcas = [];
  for (let h = Math.floor(turno.inicio / 60) + 1; h * 60 < turno.fim; h += passoHoras) {
    marcas.push({ rotulo: `${h}h`, esquerda: porcentagem(h * 60, turno) });
  }
  return marcas;
}

/**
 * Itens da legenda das contagens por setor (parâmetro "cores": 0 vermelho, 1 amarelo, 2+ verde).
 * `computador` e `celular` são os textos de cada layout (o celular não mostra o verde).
 * @param {{vermelhoAte: number, amareloAte: number}} cores
 * @returns {{nivel: 'vermelho'|'amarelo'|'verde', computador: string, celular: string|null}[]}
 */
export function legendaCoresSetor(cores) {
  const itens = [];
  const descoberto = cores.vermelhoAte <= 0;
  itens.push({
    nivel: 'vermelho',
    computador: descoberto ? 'Setor descoberto' : `Até ${pessoas(cores.vermelhoAte)} no setor`,
    celular: descoberto ? 'Vermelho = setor sem ninguém' : `Vermelho = até ${pessoas(cores.vermelhoAte)}`,
  });
  if (cores.amareloAte > cores.vermelhoAte) {
    const de = cores.vermelhoAte + 1;
    const faixa = de === cores.amareloAte ? pessoas(de) : `${de} a ${cores.amareloAte} pessoas`;
    itens.push({ nivel: 'amarelo', computador: `${faixa} no setor`, celular: `Amarelo = ${faixa}` });
  }
  itens.push({ nivel: 'verde', computador: `${Math.max(cores.vermelhoAte, cores.amareloAte) + 1} ou mais`, celular: null });
  return itens;
}
