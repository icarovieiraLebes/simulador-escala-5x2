/**
 * Texto para WhatsApp (SPEC §7.5): por setor, uma linha por pessoa, títulos em *negrito*,
 * sem tabelas. Na semana com domingo aberto, traz "Semana com domingo aberto".
 */
import { NOME_FRASE, descreverDias, juntarLista } from './dias.js';
import { formatarFaixa } from './tempo.js';

export const TITULO_DOMINGO_ABERTO = 'Semana com domingo aberto';

/**
 * @param {import('./tipos.js').Escala} escala
 * @param {string} filial
 * @returns {string}
 */
export function gerarTextoWhatsApp(escala, filial) {
  const linhas = [];
  linhas.push(`*Escala 5x2 · ${filial.trim()}*`);
  if (escala.domingoAberto) linhas.push(`*${TITULO_DOMINGO_ABERTO}*`);
  linhas.push(`Loja: ${formatarFaixa(escala.turno.inicio, escala.turno.fim)}, ${descreverDias(escala.diasAbertos)}`);

  for (const setor of escala.setores) {
    if (!setor.pessoas.length) continue;
    linhas.push('');
    linhas.push(`*${setor.nome}*`);
    for (const pe of setor.pessoas) {
      const b = escala.blocos[pe.bloco];
      const dias = pe.folgas.map((d) => NOME_FRASE[d]);
      const folga = dias.length === 1 ? `folga ${dias[0]}` : `folgas ${juntarLista(dias)}`;
      linhas.push(`• ${pe.nome}: ${folga} · almoço ${formatarFaixa(b.inicio, b.fim)}`);
    }
  }

  if (!escala.diasAbertos.includes('dom')) {
    linhas.push('');
    linhas.push('Domingo: loja fechada.');
  }
  return linhas.join('\n');
}

/** Nome do arquivo da imagem: escala-filial-042-centro-semana.png */
export function nomeArquivoImagem(filial, domingoAberto) {
  const slug = String(filial)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'filial';
  return `escala-${slug}-${domingoAberto ? 'semana-com-domingo-aberto' : 'semana'}.png`;
}
