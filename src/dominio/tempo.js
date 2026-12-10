/** Utilitários de horário. Internamente tudo é minuto desde 00:00 (horário) ou minutos (duração). */

const dois = (n) => String(n).padStart(2, '0');

/** 660 → "11h00" (formato do design). */
export function formatarHora(min) {
  return `${dois(Math.floor(min / 60))}h${dois(min % 60)}`;
}

/** (660, 756) → "11h00–12h36" */
export function formatarFaixa(inicio, fim) {
  return `${formatarHora(inicio)}–${formatarHora(fim)}`;
}

/** 660 → "11:00" (formato dos campos do painel). */
export function formatarHorarioCampo(min) {
  return `${dois(Math.floor(min / 60))}:${dois(min % 60)}`;
}

/** 504 → "8h24"; 360 → "6h"; 120 → "2h". */
export function formatarDuracao(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h${dois(m)}`;
}

/** 120 → "2h00"; 504 → "8h24" (sempre com minutos, como o usuário digita no painel). */
export function formatarDuracaoCampo(min) {
  return `${Math.floor(min / 60)}h${dois(min % 60)}`;
}

/**
 * Lê um horário digitado: "08:30", "8:30", "08h30", "8h". Retorna minutos ou null.
 * @param {string} texto
 * @returns {number|null}
 */
export function lerHorario(texto) {
  const t = String(texto ?? '').trim().toLowerCase();
  const m = t.match(/^(\d{1,2})\s*(?:[:h]\s*(\d{2})?)?$/);
  if (!m) return null;
  const h = Number(m[1]);
  const mi = m[2] === undefined ? 0 : Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}

/**
 * Lê uma duração digitada: "8h24", "8:24", "6h", "1h36", "96min", "96". Retorna minutos ou null.
 * @param {string} texto
 * @returns {number|null}
 */
export function lerDuracao(texto) {
  const t = String(texto ?? '').trim().toLowerCase().replace(/\s+/g, '');
  let m = t.match(/^(\d{1,2})(?:h|:)(\d{2})?$/);
  if (m) {
    const mi = m[2] === undefined ? 0 : Number(m[2]);
    if (mi > 59) return null;
    return Number(m[1]) * 60 + mi;
  }
  m = t.match(/^(\d{1,4})(?:min)?$/);
  if (m) return Number(m[1]);
  return null;
}
