/** Componentes compartilhados pelas telas (cabeçalhos, controles, avisos, toast). */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { HOMOLOGACAO } from '../../config/ambiente.js';
import { nivelSetor, nivelTotal } from '../../dominio/resumo.js';

/** Largura máxima do layout de celular (px). */
export const LARGURA_CELULAR = 720;

/** true quando a tela é de celular (layout com abas e barra fixa). */
export function useCelular() {
  const consulta = `(max-width: ${LARGURA_CELULAR}px)`;
  return useSyncExternalStore(
    (avisar) => {
      const mq = window.matchMedia(consulta);
      mq.addEventListener('change', avisar);
      return () => mq.removeEventListener('change', avisar);
    },
    () => window.matchMedia(consulta).matches,
    () => false,
  );
}

/**
 * Cabeçalho do computador: "Escala 5x2 · Grupo Lebes" e, só em homologação, o link do painel.
 * @param {{direita?: import('react').ReactNode, onAbrirParametros?: () => void}} props
 */
export function Cabecalho({ direita, onAbrirParametros }) {
  return (
    <header className="cabecalho">
      <div className="cabecalho-marca">
        <strong>Escala 5x2</strong>
        <span>Grupo Lebes</span>
      </div>
      {direita ?? (HOMOLOGACAO && onAbrirParametros ? (
        <a
          href="#/parametros"
          className="link-homolog"
          onClick={(e) => {
            e.preventDefault();
            onAbrirParametros();
          }}
        >
          Parâmetros (homologação)
        </a>
      ) : null)}
    </header>
  );
}

/**
 * Cabeçalho do celular: link de voltar à esquerda, título no centro.
 * @param {{voltar?: {rotulo: string, onClick: () => void}, titulo?: string, marca?: boolean, direita?: import('react').ReactNode}} props
 */
export function CabecalhoCelular({ voltar, titulo, marca = false, direita }) {
  if (marca) {
    return (
      <header className="cabecalho-celular" style={{ justifyContent: 'space-between' }}>
        <div className="cabecalho-marca">
          <strong style={{ fontSize: 18, fontWeight: 700, color: 'var(--verde)' }}>Escala 5x2</strong>
          <span style={{ fontSize: 14 }}>Grupo Lebes</span>
        </div>
        {direita}
      </header>
    );
  }
  return (
    <header className="cabecalho-celular">
      {voltar ? (
        <button type="button" className="link-voltar" style={{ fontSize: 15, minHeight: 44 }} onClick={voltar.onClick}>
          ← {voltar.rotulo}
        </button>
      ) : (
        <span style={{ width: 56 }} />
      )}
      {titulo && <span className="titulo">{titulo}</span>}
      {direita ?? <span style={{ width: 56 }} />}
    </header>
  );
}

/**
 * Controle segmentado (ex.: "Semana normal" / "Calcular com loja aberta no domingo").
 * @param {{rotulo: string, opcoes: {valor: string, rotulo: string}[], valor: string, onMudar: (v: string) => void}} props
 */
export function Segmentado({ rotulo, opcoes, valor, onMudar }) {
  return (
    <div className="segmentado" role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={o.valor} type="button" aria-pressed={o.valor === valor} onClick={() => onMudar(o.valor)}>
          {o.rotulo}
        </button>
      ))}
    </div>
  );
}

/**
 * Interruptor (switch) acessível.
 * @param {{rotulo: string, ligado: boolean, onMudar: (v: boolean) => void}} props
 */
export function Interruptor({ rotulo, ligado, onMudar }) {
  return (
    <button
      type="button"
      role="switch"
      className="interruptor"
      aria-checked={ligado}
      aria-label={rotulo}
      onClick={() => onMudar(!ligado)}
    />
  );
}

/** Mensagem curta que some sozinha ("Texto copiado"). */
export function useToast(duracaoMs = 2500) {
  const [mensagem, setMensagem] = useState(null);
  const timer = useRef(null);
  const mostrar = useCallback((texto) => {
    setMensagem(texto);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMensagem(null), duracaoMs);
  }, [duracaoMs]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const elemento = mensagem ? <div className="toast" role="status">{mensagem}</div> : null;
  return { mostrar, elemento, mensagem };
}

/** Classe CSS da contagem de um setor (0 vermelho, 1 amarelo, 2+ verde — parâmetro "cores"). */
export function classeSetor(contagem, cores) {
  return `setor-${nivelSetor(contagem, cores)}`;
}

/** Classe CSS de um total da loja (nivel-1 amarelo … nivel-4 verde forte). */
export function classeTotal(presentes, total) {
  return `nivel-${nivelTotal(presentes, total)}`;
}

/** Data de geração para o rodapé: "10/12/2026 às 14:03". */
export function formatarDataGeracao(data) {
  const d = data instanceof Date ? data : new Date(data);
  const dois = (n) => String(n).padStart(2, '0');
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} às ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}
