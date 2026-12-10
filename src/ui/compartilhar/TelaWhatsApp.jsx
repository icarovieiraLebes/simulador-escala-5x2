/**
 * Texto para WhatsApp (SPEC §7.5). Computador: docs/design/WhatsApp.dc.html.
 * Celular: WhatsAppCelular.dc.html.
 */
import { useState } from 'react';
import { TITULO_DOMINGO_ABERTO } from '../../dominio/textoWhatsApp.js';
import { Cabecalho, CabecalhoCelular, useToast } from '../comum/componentes.jsx';
import { IconeCopiar } from '../comum/Icones.jsx';
import { copiarTexto } from './imagem.js';
import './compartilhar.css';

const ERRO_COPIA = 'Não foi possível copiar. Selecione o texto e copie manualmente.';

/**
 * @param {{
 *   texto: string, domingoAberto: boolean, celular: boolean,
 *   onVoltar: () => void, onAbrirParametros?: () => void,
 * }} props
 */
export default function TelaWhatsApp({ texto, domingoAberto, celular, onVoltar, onAbrirParametros }) {
  const [estado, setEstado] = useState(null); // null | 'copiado' | 'erro'
  const toast = useToast();

  const copiar = async () => {
    const ok = await copiarTexto(texto);
    setEstado(ok ? 'copiado' : 'erro');
    if (celular) toast.mostrar(ok ? 'Texto copiado' : ERRO_COPIA);
  };

  const compartilhar = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text: texto });
      } catch {
        // cancelado pelo usuário
      }
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  };

  const previa = (
    <section aria-label="Prévia do texto" className="whatsapp-previa">
      <p>{texto}</p>
    </section>
  );

  if (celular) {
    return (
      <div className="tela-celular">
        <CabecalhoCelular voltar={{ rotulo: 'Escala', onClick: onVoltar }} titulo="Texto para WhatsApp" />
        <main className="celular-corpo">
          {domingoAberto && <span className="estado-copiado" style={{ background: 'var(--atencao-fundo)', color: 'var(--atencao-texto)' }}>{TITULO_DOMINGO_ABERTO}</span>}
          <p className="texto-pequeno" style={{ margin: 0, lineHeight: '19px' }}>Os asteriscos viram negrito no WhatsApp.</p>
          {previa}
        </main>
        <div className="espaco-barra-fixa" />
        {toast.elemento}
        <div className="barra-fixa">
          <button type="button" className="botao botao-primario" onClick={copiar}>Copiar texto</button>
          <button type="button" className="botao botao-secundario" onClick={compartilhar}>Compartilhar</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Cabecalho onAbrirParametros={onAbrirParametros} />
      <main className="whatsapp-conteudo">
        <div className="whatsapp-explicacao">
          <button type="button" className="link-voltar" onClick={onVoltar}>← Voltar para a escala</button>
          <h1 className="titulo-1">Texto para WhatsApp</h1>
          {domingoAberto && <span className="estado-copiado" style={{ background: 'var(--atencao-fundo)', color: 'var(--atencao-texto)' }}>{TITULO_DOMINGO_ABERTO}</span>}
          <p className="texto-secundario" style={{ lineHeight: '24px' }}>
            Um texto curto por pessoa, para os vendedores verem a própria folga e o horário de almoço.
            Sem tabela: no WhatsApp as colunas não se alinham.
          </p>
          <p className="texto-secundario" style={{ fontSize: 14, lineHeight: '21px' }}>
            Os asteriscos viram negrito quando a mensagem é enviada.
          </p>
          <button type="button" className="botao botao-primario botao-grande" style={{ alignSelf: 'flex-start' }} onClick={copiar}>
            <IconeCopiar />
            Copiar texto
          </button>
          <div role="status" aria-live="polite">
            {estado === 'copiado' && <span className="estado-copiado">Texto copiado</span>}
            {estado === 'erro' && <span className="estado-copiado estado-erro">{ERRO_COPIA}</span>}
          </div>
        </div>
        {previa}
      </main>
    </div>
  );
}
