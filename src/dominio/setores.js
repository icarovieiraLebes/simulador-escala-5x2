/** Setores da filial. A Gerência é um setor (R4): gerente + gerente administrativo opcional. */
export const SETORES = Object.freeze([
  Object.freeze({ id: 'moda', nome: 'Moda', em: 'na Moda', artigo: 'a' }),
  Object.freeze({ id: 'eletro', nome: 'Eletro', em: 'no Eletro', artigo: 'o' }),
  Object.freeze({ id: 'crediario', nome: 'Crediário', em: 'no Crediário', artigo: 'o' }),
  Object.freeze({ id: 'gerencia', nome: 'Gerência', em: 'na Gerência', artigo: 'a' }),
]);

/** Setores preenchidos como lista de nomes no formulário (a Gerência tem campos próprios). */
export const SETORES_LISTA = Object.freeze(['moda', 'eletro', 'crediario']);

export const SETOR_POR_ID = Object.freeze(Object.fromEntries(SETORES.map((s) => [s.id, s])));

/** Remove espaços extras do nome. */
export function limparNome(nome) {
  return String(nome ?? '').trim().replace(/\s+/g, ' ');
}

/**
 * Converte a equipe do formulário em setores com a lista de nomes (ordem digitada).
 * @param {import('./tipos.js').Equipe} equipe
 * @returns {{id: import('./tipos.js').SetorId, nome: string, pessoas: string[]}[]}
 */
export function montarSetores(equipe) {
  return SETORES.map((s) => {
    let pessoas;
    if (s.id === 'gerencia') {
      pessoas = [equipe.gerente, equipe.gerenteAdministrativo].map(limparNome).filter(Boolean);
    } else {
      pessoas = (equipe[s.id] ?? []).map(limparNome);
    }
    return { id: s.id, nome: s.nome, pessoas };
  });
}
