/**
 * Grade de presença da semana (SPEC §7.1). É também a imagem baixada (§7.6): largura fixa de
 * 1080 px, com filial, data de geração e código dos parâmetros no rodapé.
 * Design: docs/design/Main.dc.html (semana normal) e GradeDomingo.dc.html (domingo aberto).
 */
import { Fragment } from 'react';
import { NOME_CURTO } from '../../dominio/dias.js';
import { estadoCelula, totaisPorDia } from '../../dominio/resumo.js';
import { formatarFaixa } from '../../dominio/tempo.js';
import { classeTotal } from '../comum/componentes.jsx';
import { IconeCheck } from '../comum/Icones.jsx';
import { LARGURA_IMAGEM, TEXTO_FOLGA_MOVIDA, rodapeImagem, subtituloGrade, tituloGrade } from './apoio.js';
import './visoes.css';

/** Célula de um dia da pessoa: ✓ na loja, "Folga" ou "Folga*" (folga que saiu do domingo). */
export function CelulaDia({ estado, compacta = false }) {
  if (estado === 'trabalho') {
    return (
      <td className="celula-loja">
        <IconeCheck tamanho={compacta ? 14 : 18} espessura={compacta ? 3 : 2.5} />
      </td>
    );
  }
  if (estado === 'folga-movida') {
    return (
      <td className="celula-movida">
        <span title={`Folga* = ${TEXTO_FOLGA_MOVIDA}`}>{compacta ? 'F*' : 'Folga*'}</span>
      </td>
    );
  }
  return (
    <td className="celula-folga">
      {compacta ? <abbr title="Folga" style={{ textDecoration: 'none' }}>F</abbr> : 'Folga'}
    </td>
  );
}

/**
 * @param {{
 *   escala: import('../../dominio/tipos.js').Escala,
 *   filial: string,
 *   codigoParametros: string,
 *   dataGeracao: Date|string|number|null,
 *   ref?: import('react').Ref<HTMLDivElement>,
 * }} props
 */
export default function GradeImagem({ escala, filial, codigoParametros, dataGeracao, ref }) {
  const dias = escala.diasAbertos;
  const totais = totaisPorDia(escala);
  const largPessoa = dias.length > 6 ? 150 : 170;
  const largAlmoco = dias.length > 6 ? 130 : 150;

  return (
    <div ref={ref} className="grade-imagem" style={{ width: LARGURA_IMAGEM }} data-testid="grade-imagem">
      <div className="grade-imagem-topo">
        <span className="grade-imagem-marca">Escala 5x2 · {filial}</span>
        <h2 className="grade-imagem-titulo">{tituloGrade(escala)}</h2>
        <p className="grade-imagem-subtitulo">{subtituloGrade(escala)}</p>
      </div>

      <div className="grade-moldura">
        <table className="grade-tabela">
          <caption className="sr-only">
            {tituloGrade(escala)}: dias de trabalho, folgas e horário de almoço de cada pessoa
          </caption>
          <colgroup>
            <col style={{ width: largPessoa }} />
            {dias.map((d) => <col key={d} />)}
            <col style={{ width: largAlmoco }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="col-pessoa">Pessoa</th>
              {dias.map((d) => <th key={d} scope="col">{NOME_CURTO[d]}</th>)}
              <th scope="col">Almoço</th>
            </tr>
          </thead>
          <tbody>
            {escala.setores.filter((s) => s.pessoas.length).map((s) => (
              <Fragment key={s.id}>
                <tr className="linha-setor">
                  <th colSpan={dias.length + 2} scope="colgroup">{s.nome}</th>
                </tr>
                {s.pessoas.map((pe) => {
                  const bloco = escala.blocos[pe.bloco];
                  return (
                    <tr key={pe.nome}>
                      <th scope="row">{pe.nome}</th>
                      {dias.map((d) => <CelulaDia key={d} estado={estadoCelula(escala, pe, d)} />)}
                      <td className="col-almoco">{formatarFaixa(bloco.inicio, bloco.fim)}</td>
                    </tr>
                  );
                })}
              </Fragment>
            ))}
            <tr className="linha-total">
              <th scope="row" style={{ fontWeight: 700 }}>Na loja</th>
              {totais.map((t) => (
                <td key={t.dia} className={classeTotal(t.presentes, t.total)}>{t.presentes}</td>
              ))}
              <td />
            </tr>
          </tbody>
        </table>
      </div>

      {escala.domingoAberto ? (
        <div className="legenda">
          <span className="legenda-item">
            <span className="legenda-cor" style={{ background: 'var(--folga-fundo)', border: '1px solid var(--folga-borda)' }} />
            Folga = folga de sempre ou no domingo
          </span>
          <span className="legenda-item">
            <span className="legenda-cor" style={{ background: '#fff', border: '2px dashed #712b13' }} />
            Folga* = {TEXTO_FOLGA_MOVIDA}
          </span>
        </div>
      ) : (
        <div className="legenda">
          <span className="legenda-item">
            <span className="legenda-cor" style={{ background: 'var(--loja-fundo)', border: '1px solid var(--loja-borda)' }} />
            Na loja
          </span>
          <span className="legenda-item">
            <span className="legenda-cor" style={{ background: 'var(--folga-fundo)', border: '1px solid var(--folga-borda)' }} />
            Folga
          </span>
          <span>Linha &quot;Na loja&quot;: amarelo = pouca gente, verde mais forte = equipe mais cheia</span>
        </div>
      )}

      <p className="grade-imagem-rodape">{rodapeImagem(filial, dataGeracao, codigoParametros)}</p>
    </div>
  );
}
