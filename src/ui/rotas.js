/**
 * Navegação simples por hash (#/resultado), preservando ?p= na URL.
 * Nada é salvo: ao recarregar numa tela de resultado, a equipe precisa ser preenchida de novo.
 */
import { useEffect, useState } from 'react';

/** @typedef {'equipe'|'resultado'|'whatsapp'|'imagem'|'parametros'} Rota */
export const ROTAS = Object.freeze(['equipe', 'resultado', 'whatsapp', 'imagem', 'parametros']);

/** @returns {Rota} */
export function lerRota(hash = window.location.hash) {
  const r = hash.replace(/^#\/?/, '');
  return ROTAS.includes(r) ? r : 'equipe';
}

/** @param {Rota} rota */
export function navegar(rota) {
  const alvo = rota === 'equipe' ? '#/' : `#/${rota}`;
  if (window.location.hash !== alvo) window.location.hash = alvo;
  window.scrollTo(0, 0);
}

/** @returns {Rota} */
export function useRota() {
  const [rota, setRota] = useState(() => lerRota());
  useEffect(() => {
    const atualizar = () => setRota(lerRota());
    window.addEventListener('hashchange', atualizar);
    return () => window.removeEventListener('hashchange', atualizar);
  }, []);
  return rota;
}
