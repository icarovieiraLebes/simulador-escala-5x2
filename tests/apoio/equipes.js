/** Equipes de exemplo para os testes. */

/** Gera nomes únicos: nomes('Moda', 3) → ['Moda 1', 'Moda 2', 'Moda 3'] */
export const nomes = (prefixo, n) => Array.from({ length: n }, (_, i) => `${prefixo} ${i + 1}`);

/** Equipe válida com tamanhos configuráveis por setor. */
export function equipe({ moda = 3, eletro = 3, crediario = 2, adm = true, filial = 'Filial 042 — Centro' } = {}) {
  return {
    filial,
    moda: nomes('Moda', moda),
    eletro: nomes('Eletro', eletro),
    crediario: nomes('Crediário', crediario),
    gerente: 'Gerente',
    gerenteAdministrativo: adm ? 'Administrativo' : '',
  };
}

/** Equipe do design (dados fictícios). */
export const EQUIPE_DESIGN = Object.freeze({
  filial: 'Filial 042 — Centro',
  moda: ['Ana', 'Bruno', 'Carla'],
  eletro: ['Diego', 'Elisa', 'Fábio'],
  crediario: ['Gabi', 'Hugo'],
  gerente: 'Iara',
  gerenteAdministrativo: 'João',
});
