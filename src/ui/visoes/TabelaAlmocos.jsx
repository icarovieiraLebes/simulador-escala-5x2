/**
 * Almoços (SPEC §7.3): uma linha por bloco com quem almoça e, por dia, quantos ficam na loja
 * durante o bloco. Computador: docs/design/Almocos.dc.html. Celular: AlmocosCelular.dc.html.
 */
import { NOME_CURTO, NOME_LONGO } from '../../dominio/dias.js';
import { tabelaAlmocos } from '../../dominio/resumo.js';
import { formatarFaixa } from '../../dominio/tempo.js';
import { classeTotal } from '../comum/componentes.jsx';
import { quemAlmoca, textoBlocosFixos } from './apoio.js';
import './visoes.css';

/** Legenda das cores dos totais da loja. */
export function LegendaTotais() {
  const itens = [
    ['var(--n1-fundo)', 'Pouca gente', null],
    ['var(--n2-fundo)', 'Médio', '1px solid var(--loja-borda)'],
    ['var(--n3-fundo)', 'Bom', null],
    ['var(--n4-fundo)', 'Equipe cheia', null],
  ];
  return (
    <div className="legenda">
      {itens.map(([cor, texto, borda]) => (
        <span key={texto} className="legenda-item">
          <span className="legenda-cor" style={{ background: cor, border: borda ?? undefined }} />
          {texto}
        </span>
      ))}
    </div>
  );
}

/** @param {{escala: import('../../dominio/tipos.js').Escala}} props */
export function TabelaAlmocos({ escala }) {
  const linhas = tabelaAlmocos(escala);
  return (
    <div className="almocos-moldura">
      <table className="almocos-tabela">
        <caption className="sr-only">Pessoas na loja durante cada bloco de almoço, por dia</caption>
        <thead>
          <tr>
            <th scope="col">Bloco de almoço</th>
            {escala.diasAbertos.map((d) => <th key={d} scope="col">{NOME_CURTO[d]}</th>)}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.bloco.indice}>
              <th scope="row">
                <strong>{formatarFaixa(l.bloco.inicio, l.bloco.fim)}</strong>
                <span>{quemAlmoca(l.pessoas)}</span>
              </th>
              {l.porDia.map((c) => (
                <td key={c.dia} className={classeTotal(c.presentes, c.total)}>
                  {c.presentes}
                  <span className="sr-only"> na loja</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * @param {{escala: import('../../dominio/tipos.js').Escala, parametros: import('../../dominio/tipos.js').Parametros}} props
 */
export function AlmocosCartoes({ escala, parametros }) {
  const linhas = tabelaAlmocos(escala);
  const colunas = escala.diasAbertos.length;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p className="texto-pequeno" style={{ margin: 0, lineHeight: '19px' }}>
        Almoço fixo: o mesmo horário todos os dias. Os números mostram quantas pessoas ficam na loja durante o bloco.
      </p>
      {linhas.map((l) => (
        <section key={l.bloco.indice} className="almoco-cartao" aria-label={`Almoço das ${formatarFaixa(l.bloco.inicio, l.bloco.fim)}`}>
          <h3>{formatarFaixa(l.bloco.inicio, l.bloco.fim)}</h3>
          <p>{quemAlmoca(l.pessoas)}</p>
          <ul className="almoco-dias" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
            {l.porDia.map((c) => (
              <li key={c.dia}>
                <span aria-hidden="true">{NOME_CURTO[c.dia]}</span>
                <span className={classeTotal(c.presentes, c.total)}>
                  <span className="sr-only">{NOME_LONGO[c.dia]}: </span>
                  {c.presentes}
                  <span className="sr-only"> na loja</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p style={{ margin: 0, fontSize: 12 }} className="texto-secundario">{textoBlocosFixos(parametros, escala)}</p>
    </div>
  );
}
