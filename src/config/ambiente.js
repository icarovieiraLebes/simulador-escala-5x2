/**
 * Homologação: só com VITE_HOMOLOG=true no build (`npm run build:homolog`, arquivo .env.homolog).
 * Em produção esta constante vira `false` no build, o painel de parâmetros é removido do
 * pacote e ?p= na URL é ignorado (SPEC §6).
 */
export const HOMOLOGACAO = import.meta.env.VITE_HOMOLOG === 'true';
