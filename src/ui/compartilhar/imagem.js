/**
 * Imagem da grade (SPEC §7.6): gerada no cliente a partir do HTML, com largura fixa de 1080 px
 * (independe da tela). Download, Web Share API (iPhone: "Salvar imagem" ou WhatsApp) e cópia de texto.
 */
import { toBlob } from 'html-to-image';
import { LARGURA_IMAGEM } from '../visoes/apoio.js';

const ehSafari = () =>
  typeof navigator !== 'undefined' && /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

/**
 * Gera o PNG da grade. pixelRatio 1 → o arquivo tem exatamente 1080 px de largura.
 * @param {HTMLElement} elemento raiz da <GradeImagem>
 * @returns {Promise<Blob>}
 */
export async function gerarBlobImagem(elemento) {
  if (!elemento) throw new Error('Grade não encontrada.');
  if (typeof document !== 'undefined' && document.fonts?.ready) await document.fonts.ready;
  const opcoes = {
    width: LARGURA_IMAGEM,
    canvasWidth: LARGURA_IMAGEM,
    pixelRatio: 1,
    backgroundColor: '#fafafa',
  };
  // O Safari às vezes desenha a primeira captura sem as fontes; a segunda sai certa.
  if (ehSafari()) await toBlob(elemento, opcoes).catch(() => null);
  const blob = await toBlob(elemento, opcoes);
  if (!blob) throw new Error('Não foi possível gerar a imagem.');
  return blob;
}

/** Baixa o arquivo (link temporário com download). */
export function baixarBlob(blob, nomeArquivo) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** @returns {File} */
export function arquivoPng(blob, nomeArquivo) {
  return new File([blob], nomeArquivo, { type: 'image/png' });
}

/** O navegador consegue compartilhar este arquivo (Web Share API com arquivos)? */
export function podeCompartilharArquivo(arquivo) {
  try {
    return typeof navigator !== 'undefined' && typeof navigator.canShare === 'function'
      && typeof navigator.share === 'function' && navigator.canShare({ files: [arquivo] });
  } catch {
    return false;
  }
}

/**
 * Abre o "Compartilhar" do aparelho com o PNG. Precisa ser chamado direto no clique
 * (gere o arquivo antes). Retorna false se o usuário cancelar.
 */
export async function compartilharArquivo(arquivo, titulo) {
  try {
    await navigator.share({ files: [arquivo], title: titulo });
    return true;
  } catch (e) {
    if (e?.name === 'AbortError') return false;
    throw e;
  }
}

/**
 * Copia texto para a área de transferência, com plano B para navegadores sem Clipboard API.
 * @returns {Promise<boolean>}
 */
export async function copiarTexto(texto) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // segue para o plano B
  }
  const area = document.createElement('textarea');
  area.value = texto;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.top = '0';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  area.setSelectionRange(0, texto.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}
