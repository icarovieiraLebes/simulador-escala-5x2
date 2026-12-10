/**
 * Hora a hora (SPEC §7.4): escolhe o dia; por setor, a contagem de pessoas na loja em cada faixa
 * (0 vermelho, 1 amarelo, 2+ verde — parâmetro "cores") e a linha do tempo de cada pessoa.
 * Computador: docs/design/DetalheDia.dc.html. Celular: HoraCelular.dc.html.
 */
import { useState } from 'react';
import { NOME_CURTO, NOME_LONGO } from '../../dominio/dias.js';
import { linhaDoTempo, totaisPorDia } from '../../dominio/resumo.js';
import { formatarFaixa } from '../../dominio/tempo.js';
import { classeSetor } from '../comum/componentes.jsx';
import { legendaCoresSetor, marcasDeHora, porcentagem } from './apoio.js';
import './visoes.css';

const pessoas = (n) => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;

/**
 * @param {{
 *   escala: import('../../dominio/tipos.js').Escala,
 *   parametros: import('../../dominio/tipos.js').Parametros,
 *   celular?: boolean,
 *   dia?: string,
 *   onMudarDia?: (dia: string) => void,
 * }} props Pode ser controlado (dia + onMudarDia) ou não.
 */
export default function HoraAHora({ escala, parametros, celular = false, dia: diaControlado, onMudarDia }) {
  const [diaInterno, setDiaInterno] = useState(escala.diasAbertos[0]);
  const pedido = diaControlado ?? diaInterno;
  const dia = escala.diasAbertos.includes(pedido) ? pedido : escala.diasAbertos[0];
  const mudar = (d) => {
    setDiaInterno(d);
    onMudarDia?.(d);
  };

  const { turno } = escala;
  const linha = linhaDoTempo(escala, dia);
  const totais = totaisPorDia(escala);
  const pct = (m) => porcentagem(m, turno);
  const largura = (a, b) => `${pct(b) - pct(a)}%`;
  const marcas = marcasDeHora(turno, celular ? 2 : 1);
  const legenda = legendaCoresSetor(parametros.cores);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: celular ? 10 : 20 }}>
      <div
        className={`hora-dias${celular ? ' celular' : ''}`}
        role="group"
        aria-label="Escolha o dia"
        style={celular ? { gridTemplateColumns: `repeat(${escala.diasAbertos.length}, minmax(0, 1fr))` } : undefined}
      >
        {escala.diasAbertos.map((d) => {
          const t = totais.find((x) => x.dia === d);
          return (
            <button
              key={d}
              type="button"
              className="pilula"
              aria-pressed={d === dia}
              aria-label={`${NOME_LONGO[d]}, ${t.presentes} na loja`}
              onClick={() => mudar(d)}
            >
              {celular ? NOME_CURTO[d] : `${NOME_CURTO[d]} · ${t.presentes} na loja`}
            </button>
          );
        })}
      </div>

      <div className={`hora-quadro${celular ? ' celular' : ''}`}>
        <h3 className="sr-only">{NOME_LONGO[dia]}, hora a hora</h3>
        <div className="hora-linha" aria-hidden="true">
          <span />
          <div className="hora-trilha hora-marcas">
            {marcas.map((m) => (
              <span key={m.rotulo} style={{ left: `${m.esquerda}%`, fontSize: celular ? 12 : 13 }}>{m.rotulo}</span>
            ))}
          </div>
        </div>

        {linha.setores.map((s) => (
          <div key={s.id} className="hora-setor">
            <div className="hora-linha">
              <span className="hora-setor-nome">{s.nome}</span>
              <div
                className="hora-trilha hora-faixas"
                role="img"
                aria-label={`${s.nome} na loja: ${s.faixas.map((f) => `${formatarFaixa(f.inicio, f.fim)}, ${pessoas(f.contagem)}`).join('; ')}`}
              >
                {s.faixas.map((f) => (
                  <div
                    key={f.inicio}
                    className={`hora-faixa ${classeSetor(f.contagem, parametros.cores)}`}
                    style={{ left: `${pct(f.inicio)}%`, width: largura(f.inicio, f.fim), fontSize: celular ? 12 : 13 }}
                    title={`${formatarFaixa(f.inicio, f.fim)}: ${pessoas(f.contagem)}`}
                  >
                    {f.contagem}
                  </div>
                ))}
              </div>
            </div>
            {s.pessoas.map((pe) => (
              <div key={pe.nome} className="hora-linha">
                <span className="hora-pessoa-nome" title={pe.nome}>{pe.nome}</span>
                <div
                  className="hora-trilha"
                  role="img"
                  aria-label={pe.folga
                    ? `${pe.nome}: folga`
                    : `${pe.nome}: na loja ${formatarFaixa(turno.inicio, pe.almoco.inicio)} e ${formatarFaixa(pe.almoco.fim, turno.fim)}, almoço ${formatarFaixa(pe.almoco.inicio, pe.almoco.fim)}`}
                >
                  {pe.folga ? (
                    <div className="hora-folga">Folga</div>
                  ) : (
                    <>
                      <div className="hora-trabalho" style={{ left: 0, width: largura(turno.inicio, pe.almoco.inicio) }} />
                      <div className="hora-almoco" style={{ left: `${pct(pe.almoco.inicio)}%`, width: largura(pe.almoco.inicio, pe.almoco.fim) }}>
                        {celular ? null : 'almoço'}
                      </div>
                      <div className="hora-trabalho" style={{ left: `${pct(pe.almoco.fim)}%`, width: largura(pe.almoco.fim, turno.fim) }} />
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {celular ? (
        <div className="legenda" style={{ fontSize: 12, gap: '6px 12px' }}>
          <span>Tracejado = almoço</span>
          {legenda.filter((i) => i.celular).map((i) => <span key={i.nivel}>{i.celular}</span>)}
        </div>
      ) : (
        <div className="legenda" style={{ gap: '8px 18px' }}>
          <span className="legenda-item"><span className="legenda-cor" style={{ background: 'var(--n4-fundo)' }} />Na loja</span>
          <span className="legenda-item"><span className="legenda-cor" style={{ border: '1px dashed var(--almoco-borda)' }} />Almoço</span>
          <span className="legenda-item"><span className="legenda-cor" style={{ background: 'var(--folga-fundo)' }} />Folga</span>
          {legenda.map((i) => (
            <span key={i.nivel} className="legenda-item">
              <span className={`legenda-cor setor-${i.nivel}`} />
              {i.computador}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
