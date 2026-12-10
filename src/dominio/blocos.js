/**
 * Blocos de almoço (R7): blocos fixos com a duração do intervalo, seguidos, a partir do
 * início do primeiro bloco. Um bloco existe se COMEÇA até o limite de saída para o almoço.
 * @param {import('./tipos.js').Parametros} p
 * @returns {import('./tipos.js').Bloco[]}
 */
export function calcularBlocos(p) {
  const blocos = [];
  if (!(p.intervaloAlmoco > 0)) return blocos;
  for (let inicio = p.inicioPrimeiroBloco; inicio <= p.limiteSaidaAlmoco; inicio += p.intervaloAlmoco) {
    blocos.push({ indice: blocos.length, inicio, fim: inicio + p.intervaloAlmoco });
  }
  return blocos;
}

/**
 * Turno de trabalho de todos (R3): começa na abertura e dura jornada + intervalo.
 * Com os parâmetros padrão: 08h30–18h30 (= loja aberta).
 * @param {import('./tipos.js').Parametros} p
 */
export function calcularTurno(p) {
  return { inicio: p.abertura, fim: p.abertura + p.jornadaDiaria + p.intervaloAlmoco };
}

/**
 * Divide o turno em faixas separadas pelos limites dos blocos de almoço.
 * Cada faixa diz qual bloco de almoço está acontecendo (ou -1 fora do almoço).
 * Padrão: 08h30–11h00, 11h00–12h36, 12h36–14h12, 14h12–15h48, 15h48–18h30.
 * @param {{inicio: number, fim: number}} turno
 * @param {import('./tipos.js').Bloco[]} blocos
 * @returns {{inicio: number, fim: number, bloco: number}[]}
 */
export function calcularSegmentos(turno, blocos) {
  const marcas = new Set([turno.inicio, turno.fim]);
  for (const b of blocos) {
    if (b.inicio > turno.inicio && b.inicio < turno.fim) marcas.add(b.inicio);
    if (b.fim > turno.inicio && b.fim < turno.fim) marcas.add(b.fim);
  }
  const ordenadas = [...marcas].sort((a, b) => a - b);
  const segmentos = [];
  for (let i = 0; i < ordenadas.length - 1; i++) {
    const inicio = ordenadas[i];
    const fim = ordenadas[i + 1];
    const bloco = blocos.find((b) => b.inicio <= inicio && fim <= b.fim);
    segmentos.push({ inicio, fim, bloco: bloco ? bloco.indice : -1 });
  }
  return segmentos;
}

/**
 * Trechos de trabalho contínuo de quem almoça no bloco (R9): manhã e tarde, em minutos.
 * @param {{inicio: number, fim: number}} turno
 * @param {import('./tipos.js').Bloco} bloco
 */
export function trechosDeTrabalho(turno, bloco) {
  return { manha: bloco.inicio - turno.inicio, tarde: turno.fim - bloco.fim };
}
