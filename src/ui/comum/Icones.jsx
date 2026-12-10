/** Ícones SVG do design (traço, herdam a cor do texto). */

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

/** ✓ "Na loja" — tem rótulo acessível próprio. */
export function IconeCheck({ tamanho = 18, espessura = 2.5, rotulo = 'Na loja' }) {
  return (
    <svg {...base} width={tamanho} height={tamanho} strokeWidth={espessura} role="img" aria-label={rotulo} style={{ verticalAlign: -3 }}>
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

export function IconeFechar({ tamanho = 20 }) {
  return (
    <svg {...base} width={tamanho} height={tamanho} strokeWidth={2} aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function IconeBaixar({ tamanho = 20 }) {
  return (
    <svg {...base} width={tamanho} height={tamanho} strokeWidth={2.2} aria-hidden="true">
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}

export function IconeCopiar({ tamanho = 20 }) {
  return (
    <svg {...base} width={tamanho} height={tamanho} strokeWidth={2.2} aria-hidden="true">
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M4 16V5a1 1 0 0 1 1-1h11" />
    </svg>
  );
}

export function IconeAviso({ tamanho = 24 }) {
  return (
    <svg {...base} width={tamanho} height={tamanho} strokeWidth={2} role="img" aria-label="Aviso" style={{ flex: 'none', marginTop: 2 }}>
      <path d="M12 3l10 18H2z" />
      <path d="M12 10v5M12 18h.01" />
    </svg>
  );
}

export function IconeErro({ tamanho = 18 }) {
  return (
    <svg {...base} width={tamanho} height={tamanho} strokeWidth={2} aria-hidden="true" style={{ flex: 'none' }}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6M12 16h.01" />
    </svg>
  );
}

export function IconeCima({ tamanho = 18 }) {
  return (
    <svg {...base} width={tamanho} height={tamanho} strokeWidth={2} aria-hidden="true">
      <path d="M6 15l6-6 6 6" />
    </svg>
  );
}

export function IconeBaixo({ tamanho = 18 }) {
  return (
    <svg {...base} width={tamanho} height={tamanho} strokeWidth={2} aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function IconeCompartilhar({ tamanho = 20 }) {
  return (
    <svg {...base} width={tamanho} height={tamanho} strokeWidth={2.2} aria-hidden="true">
      <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  );
}
