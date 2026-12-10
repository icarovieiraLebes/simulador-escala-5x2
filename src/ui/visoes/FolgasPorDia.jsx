/**
 * Folgas por dia (SPEC §7.2): um cartão por dia com quem folga (e setor) e quantos ficam na loja.
 * Computador: docs/design/Almocos.dc.html (parte de cima). Celular: ResultadoCelular.dc.html.
 */
import { NOME_CURTO, NOME_LONGO } from '../../dominio/dias.js';
import { folgasPorDia } from '../../dominio/resumo.js';
import { classeTotal } from '../comum/componentes.jsx';
import { textoFolgasDoDia, textoSemFolgas } from './apoio.js';
import './visoes.css';

/** @param {{escala: import('../../dominio/tipos.js').Escala}} props */
export function FolgasPorDiaCartoes({ escala }) {
  const cartoes = folgasPorDia(escala);
  return (
    <ul
      className="folgas-cartoes"
      style={{ gridTemplateColumns: `repeat(${cartoes.length}, minmax(0, 1fr))`, margin: 0, padding: 0, listStyle: 'none' }}
      aria-label="Folgas por dia"
    >
      {cartoes.map((c) => (
        <li key={c.dia} className="folga-cartao">
          <div className="folga-cartao-topo">
            <strong>{NOME_CURTO[c.dia]}</strong>
            <span className={`selo ${classeTotal(c.presentes, c.total)}`} title={`${c.presentes} na loja`}>
              {c.presentes}
              <span className="sr-only"> na loja</span>
            </span>
          </div>
          {c.folgas.length ? c.folgas.map((f) => (
            <div key={f.nome} className="folga-pessoa">
              <span>{f.nome}{f.movida ? '*' : ''}</span>
              <span>{f.setorNome}</span>
            </div>
          )) : <span className="texto-secundario" style={{ fontSize: 14 }}>{textoSemFolgas(c.podeFolgar)}</span>}
        </li>
      ))}
    </ul>
  );
}

/** @param {{escala: import('../../dominio/tipos.js').Escala}} props */
export function FolgasPorDiaLista({ escala }) {
  const cartoes = folgasPorDia(escala);
  return (
    <ul className="folgas-lista" aria-label="Folgas por dia">
      {cartoes.map((c) => (
        <li key={c.dia}>
          <div className="dia">
            <strong>{NOME_LONGO[c.dia]}</strong>
            <span>{textoFolgasDoDia(c)}</span>
          </div>
          <span className={`selo ${classeTotal(c.presentes, c.total)}`}>{c.presentes} na loja</span>
        </li>
      ))}
    </ul>
  );
}
