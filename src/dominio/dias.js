/** Dias da semana na ordem usada em toda a aplicação (segunda primeiro, domingo por último). */
export const DIAS = Object.freeze(['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']);

export const NOME_CURTO = Object.freeze({
  seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', sab: 'Sáb', dom: 'Dom',
});

export const NOME_LONGO = Object.freeze({
  seg: 'Segunda', ter: 'Terça', qua: 'Quarta', qui: 'Quinta', sex: 'Sexta', sab: 'Sábado', dom: 'Domingo',
});

/** Nome em minúsculas, para o meio da frase ("folga terça"). */
export const NOME_FRASE = Object.freeze({
  seg: 'segunda', ter: 'terça', qua: 'quarta', qui: 'quinta', sex: 'sexta', sab: 'sábado', dom: 'domingo',
});

/** Ordena dias pela ordem da semana e remove repetidos. */
export function ordenarDias(dias) {
  const set = new Set(dias);
  return DIAS.filter((d) => set.has(d));
}

/** É um código de dia válido? */
export function ehDia(valor) {
  return DIAS.includes(valor);
}

/**
 * Descreve um intervalo de dias abertos: "de segunda a sábado".
 * Se os dias não forem seguidos, lista: "segunda, quarta e sexta".
 */
export function descreverDias(dias) {
  const ordenados = ordenarDias(dias);
  if (ordenados.length === 0) return 'nenhum dia';
  if (ordenados.length === 1) return NOME_FRASE[ordenados[0]];
  const idx = ordenados.map((d) => DIAS.indexOf(d));
  const seguidos = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  if (seguidos && ordenados.length >= 3) {
    return `de ${NOME_FRASE[ordenados[0]]} a ${NOME_FRASE[ordenados[ordenados.length - 1]]}`;
  }
  return juntarLista(ordenados.map((d) => NOME_FRASE[d]));
}

/** "a, b e c" */
export function juntarLista(itens) {
  if (itens.length <= 1) return itens.join('');
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
}
