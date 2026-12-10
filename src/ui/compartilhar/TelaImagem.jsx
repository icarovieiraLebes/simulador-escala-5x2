/**
 * Imagem da escala (docs/design/ImagemCelular.dc.html): prévia do PNG de 1080 px,
 * "Compartilhar imagem" (Web Share API: WhatsApp ou "Salvar imagem" no iPhone) e "Salvar no aparelho".
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { nomeArquivoImagem } from '../../dominio/textoWhatsApp.js';
import { Cabecalho, CabecalhoCelular, useToast } from '../comum/componentes.jsx';
import GradeParaExportar from './GradeParaExportar.jsx';
import { arquivoPng, baixarBlob, compartilharArquivo, gerarBlobImagem, podeCompartilharArquivo } from './imagem.js';
import './compartilhar.css';

/**
 * @param {{
 *   escala: import('../../dominio/tipos.js').Escala, filial: string, codigoParametros: string,
 *   dataGeracao: Date|null, celular: boolean, onVoltar: () => void,
 * }} props
 */
export default function TelaImagem({ escala, filial, codigoParametros, dataGeracao, celular, onVoltar }) {
  const ref = useRef(null);
  const [blob, setBlob] = useState(null);
  const [erro, setErro] = useState(null);
  const toast = useToast();
  const nome = nomeArquivoImagem(filial, escala.domingoAberto);

  // Gera o PNG ao abrir a tela: o "Compartilhar" precisa do arquivo pronto no momento do clique.
  useEffect(() => {
    let ativo = true;
    setBlob(null);
    setErro(null);
    gerarBlobImagem(ref.current)
      .then((b) => { if (ativo) setBlob(b); })
      .catch(() => { if (ativo) setErro('Não foi possível gerar a imagem. Volte para a escala e tente de novo.'); });
    return () => { ativo = false; };
  }, [escala, filial, codigoParametros, dataGeracao]);

  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const arquivo = useMemo(() => (blob ? arquivoPng(blob, nome) : null), [blob, nome]);
  const podeCompartilhar = arquivo ? podeCompartilharArquivo(arquivo) : false;

  const compartilhar = async () => {
    try {
      await compartilharArquivo(arquivo, nome);
    } catch {
      toast.mostrar('Não foi possível compartilhar. Use "Salvar no aparelho".');
    }
  };
  const salvar = () => {
    baixarBlob(blob, nome);
    toast.mostrar('Imagem salva');
  };

  const corpo = (
    <main className="imagem-corpo">
      <div className="imagem-previa" aria-busy={!blob && !erro}>
        {url && <img src={url} alt={`Prévia da imagem: ${nome}`} />}
        {!url && !erro && <span className="texto-secundario">Gerando a imagem…</span>}
        {erro && <span role="alert" style={{ color: 'var(--erro)', fontWeight: 600, padding: 16 }}>{erro}</span>}
      </div>
      <div className="imagem-info">
        <strong>{nome}</strong>
        <span>1080 px de largura, a mesma no celular e no computador.</span>
        <span>Rodapé: filial, data de geração e parâmetros {codigoParametros}.</span>
      </div>
      <div className="imagem-nota">
        No iPhone, use Compartilhar e escolha &quot;Salvar imagem&quot; ou o WhatsApp direto.
      </div>
    </main>
  );

  const acoes = (
    <>
      {podeCompartilhar && (
        <button type="button" className="botao botao-primario" disabled={!arquivo} onClick={compartilhar}>
          Compartilhar imagem
        </button>
      )}
      <button
        type="button"
        className={`botao ${podeCompartilhar ? 'botao-secundario' : 'botao-primario'}`}
        disabled={!blob}
        onClick={salvar}
      >
        Salvar no aparelho
      </button>
    </>
  );

  const exportar = (
    <GradeParaExportar ref={ref} escala={escala} filial={filial} codigoParametros={codigoParametros} dataGeracao={dataGeracao} />
  );

  if (celular) {
    return (
      <div className="tela-celular">
        <CabecalhoCelular voltar={{ rotulo: 'Escala', onClick: onVoltar }} titulo="Imagem da escala" />
        {corpo}
        <div className="espaco-barra-fixa" style={{ height: podeCompartilhar ? 180 : 110 }} />
        {toast.elemento}
        <div className="barra-fixa imagem-acoes">{acoes}</div>
        {exportar}
      </div>
    );
  }

  return (
    <div>
      <Cabecalho />
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '24px 16px 0' }}>
        <button type="button" className="link-voltar" onClick={onVoltar}>← Voltar para a escala</button>
        <h1 className="titulo-1" style={{ marginTop: 8 }}>Imagem da escala</h1>
      </div>
      {corpo}
      <div className="barra-fixa imagem-acoes computador" style={{ maxWidth: 760, margin: '0 auto', padding: '0 16px 32px' }}>
        {acoes}
      </div>
      {toast.elemento}
      {exportar}
    </div>
  );
}
