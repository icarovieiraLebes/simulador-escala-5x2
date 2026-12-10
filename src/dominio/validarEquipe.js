/**
 * Validação do formulário (SPEC §3). Erros IMPEDEM gerar a escala.
 */
import { SETORES_LISTA, SETOR_POR_ID, limparNome } from './setores.js';

export const MENSAGENS_EQUIPE = Object.freeze({
  filial: 'Informe o nome da filial.',
  nomeVazio: 'Preencha o nome ou remova a linha.',
  repetido: 'Há nomes repetidos. Diferencie-os.',
  gerente: 'Informe o gerente.',
  minimo: (n, setorId) => `Informe pelo menos ${n} ${n === 1 ? 'pessoa' : 'pessoas'} ${SETOR_POR_ID[setorId].em}.`,
  maximo: (n, setorId) => `Informe no máximo ${n} ${n === 1 ? 'pessoa' : 'pessoas'} ${SETOR_POR_ID[setorId].em}.`,
});

/** Chave para comparar nomes: sem espaços extras e sem diferença de maiúsculas. */
export function chaveNome(nome) {
  return limparNome(nome).toLocaleLowerCase('pt-BR');
}

/**
 * @param {import('./tipos.js').Equipe} equipe
 * @param {import('./tipos.js').Parametros} p
 * @returns {{
 *   valido: boolean,
 *   filial: string|null,
 *   setores: Record<string, {mensagem: string|null, linhas: (string|null)[]}>,
 *   gerente: string|null,
 *   gerenteAdministrativo: string|null,
 *   mensagens: string[],
 * }}
 */
export function validarEquipe(equipe, p) {
  const r = {
    valido: true,
    filial: null,
    setores: {},
    gerente: null,
    gerenteAdministrativo: null,
    mensagens: [],
  };

  if (!limparNome(equipe.filial)) r.filial = MENSAGENS_EQUIPE.filial;

  // Nomes repetidos em toda a filial (todos os setores e a Gerência).
  const contagem = new Map();
  const contar = (nome) => {
    const k = chaveNome(nome);
    if (k) contagem.set(k, (contagem.get(k) ?? 0) + 1);
  };
  for (const id of SETORES_LISTA) (equipe[id] ?? []).forEach(contar);
  contar(equipe.gerente);
  contar(equipe.gerenteAdministrativo);
  const repetido = (nome) => (contagem.get(chaveNome(nome)) ?? 0) > 1;

  for (const id of SETORES_LISTA) {
    const nomes = equipe[id] ?? [];
    const { min, max } = p.setores[id];
    let mensagem = null;
    if (nomes.length < min) mensagem = MENSAGENS_EQUIPE.minimo(min, id);
    else if (nomes.length > max) mensagem = MENSAGENS_EQUIPE.maximo(max, id);
    const linhas = nomes.map((nome) => {
      if (!limparNome(nome)) return MENSAGENS_EQUIPE.nomeVazio;
      if (repetido(nome)) return MENSAGENS_EQUIPE.repetido;
      return null;
    });
    r.setores[id] = { mensagem, linhas };
  }

  if (!limparNome(equipe.gerente)) {
    r.gerente = MENSAGENS_EQUIPE.gerente;
  } else if (repetido(equipe.gerente)) {
    r.gerente = MENSAGENS_EQUIPE.repetido;
  }
  const qtdGerencia = [equipe.gerente, equipe.gerenteAdministrativo].filter((n) => limparNome(n)).length;
  const limG = p.setores.gerencia;
  if (limparNome(equipe.gerenteAdministrativo) && repetido(equipe.gerenteAdministrativo)) {
    r.gerenteAdministrativo = MENSAGENS_EQUIPE.repetido;
  } else if (r.gerente === null && qtdGerencia < limG.min) {
    r.gerenteAdministrativo = MENSAGENS_EQUIPE.minimo(limG.min, 'gerencia');
  } else if (qtdGerencia > limG.max) {
    r.gerenteAdministrativo = MENSAGENS_EQUIPE.maximo(limG.max, 'gerencia');
  }

  const todas = [
    r.filial,
    ...SETORES_LISTA.flatMap((id) => [r.setores[id].mensagem, ...r.setores[id].linhas]),
    r.gerente,
    r.gerenteAdministrativo,
  ].filter(Boolean);
  r.mensagens = [...new Set(todas)];
  r.valido = r.mensagens.length === 0;
  return r;
}
