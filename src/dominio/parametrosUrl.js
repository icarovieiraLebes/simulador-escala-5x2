/**
 * Parâmetros na URL (?p=<JSON em base64url>) e código curto do conjunto (§6).
 * Em produção a URL é ignorada: valem sempre os padrões.
 */
import { CODIGO_PARAMETROS_PADRAO, PARAMETROS_PADRAO } from '../config/parametrosPadrao.js';
import { validarParametros } from './validarParametros.js';

/** JSON com chaves em ordem estável (o mesmo conjunto gera sempre o mesmo texto). */
export function jsonCanonico(valor) {
  if (Array.isArray(valor)) return `[${valor.map(jsonCanonico).join(',')}]`;
  if (valor && typeof valor === 'object') {
    return `{${Object.keys(valor).sort().map((k) => `${JSON.stringify(k)}:${jsonCanonico(valor[k])}`).join(',')}}`;
  }
  return JSON.stringify(valor);
}

function paraBase64Url(texto) {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deBase64Url(texto) {
  const b64 = texto.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Parâmetros → texto para ?p= */
export function codificarParametros(p) {
  return paraBase64Url(jsonCanonico(p));
}

/**
 * Texto de ?p= → parâmetros completos (campos ausentes usam o padrão). Lança erro se o texto
 * não for um JSON válido.
 */
export function decodificarParametros(texto) {
  const obj = JSON.parse(deBase64Url(texto));
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('formato inválido');
  return completarParametros(obj);
}

/** Junta um objeto parcial com os padrões (só chaves conhecidas). */
export function completarParametros(parcial) {
  const base = structuredClone(PARAMETROS_PADRAO);
  for (const k of Object.keys(base)) {
    if (!(k in parcial)) continue;
    if (k === 'setores' && parcial.setores && typeof parcial.setores === 'object') {
      for (const s of Object.keys(base.setores)) {
        if (parcial.setores[s] && typeof parcial.setores[s] === 'object') {
          base.setores[s] = { ...base.setores[s], ...parcial.setores[s] };
        }
      }
    } else if (k === 'cores' && parcial.cores && typeof parcial.cores === 'object') {
      base.cores = { ...base.cores, ...parcial.cores };
    } else {
      base[k] = parcial[k];
    }
  }
  return base;
}

/** São os parâmetros padrão? */
export function ehPadrao(p) {
  return jsonCanonico(p) === jsonCanonico(PARAMETROS_PADRAO);
}

/** Código curto do conjunto: "p-0001" para o padrão; senão "p-" + hash de 4 caracteres. */
export function codigoParametros(p) {
  if (ehPadrao(p)) return CODIGO_PARAMETROS_PADRAO;
  // FNV-1a 32 bits
  let h = 0x811c9dc5;
  const texto = jsonCanonico(p);
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  let codigo = h.toString(36).slice(-4).padStart(4, '0');
  if (codigo === CODIGO_PARAMETROS_PADRAO.slice(2)) codigo = 'x001';
  return `p-${codigo}`;
}

/**
 * Lê os parâmetros da URL.
 * @param {string} search location.search
 * @param {{homologacao: boolean}} opcoes Em produção (homologacao=false), ?p= é ignorado.
 * @returns {{parametros: import('./tipos.js').Parametros, codigo: string, daUrl: boolean, erro: string|null}}
 */
export function lerParametrosDaUrl(search, { homologacao }) {
  const padrao = { parametros: structuredClone(PARAMETROS_PADRAO), codigo: CODIGO_PARAMETROS_PADRAO, daUrl: false, erro: null };
  if (!homologacao) return padrao;
  const texto = new URLSearchParams(search).get('p');
  if (!texto) return padrao;
  let p;
  try {
    p = decodificarParametros(texto);
  } catch {
    return { ...padrao, erro: 'O link tem parâmetros ilegíveis. Usando os parâmetros padrão.' };
  }
  const v = validarParametros(p);
  if (!v.valido) {
    return { ...padrao, erro: `Os parâmetros do link são inválidos (${v.erros[0].mensagem}). Usando os parâmetros padrão.` };
  }
  return { parametros: p, codigo: codigoParametros(p), daUrl: true, erro: null };
}

/** Monta a URL com ?p= (ou sem ?p= quando os parâmetros são os padrão). */
export function urlComParametros(href, p) {
  const url = new URL(href);
  if (ehPadrao(p)) url.searchParams.delete('p');
  else url.searchParams.set('p', codificarParametros(p));
  return url.toString();
}
