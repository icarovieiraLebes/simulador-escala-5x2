/**
 * Grade compacta do celular (docs/design/GradeCelular.dc.html): "F" = folga, "F*" = folga que
 * saiu do domingo, sem a coluna de almoço.
 */
import { Fragment } from 'react';
import { NOME_CURTO } from '../../dominio/dias.js';
import { estadoCelula, totaisPorDia } from '../../dominio/resumo.js';
import { classeTotal } from '../comum/componentes.jsx';
import { CelulaDia } from './GradeImagem.jsx';
import { notaGradeCompacta, tituloGrade } from './apoio.js';
import './visoes.css';

/** @param {{escala: import('../../dominio/tipos.js').Escala}} props */
export default function GradeCompacta({ escala }) {
  const dias = escala.diasAbertos;
  const totais = totaisPorDia(escala);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="grade-compacta">
        <table>
          <caption className="sr-only">{tituloGrade(escala)}: dias de trabalho e folgas</caption>
          <colgroup>
            <col className="col-pessoa" />
            {dias.map((d) => <col key={d} />)}
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="col-pessoa">Pessoa</th>
              {dias.map((d) => <th key={d} scope="col">{NOME_CURTO[d]}</th>)}
            </tr>
          </thead>
          <tbody>
            {escala.setores.filter((s) => s.pessoas.length).map((s) => (
              <Fragment key={s.id}>
                <tr className="linha-setor">
                  <th colSpan={dias.length + 1} scope="colgroup">{s.nome}</th>
                </tr>
                {s.pessoas.map((pe) => (
                  <tr key={pe.nome}>
                    <th scope="row" title={pe.nome}>{pe.nome}</th>
                    {dias.map((d) => <CelulaDia key={d} estado={estadoCelula(escala, pe, d)} compacta />)}
                  </tr>
                ))}
              </Fragment>
            ))}
            <tr className="linha-total">
              <th scope="row" style={{ fontWeight: 700 }}>Na loja</th>
              {totais.map((t) => (
                <td key={t.dia} className={classeTotal(t.presentes, t.total)}>{t.presentes}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="texto-pequeno" style={{ margin: 0, lineHeight: '19px' }}>{notaGradeCompacta(escala)}</p>
    </div>
  );
}
