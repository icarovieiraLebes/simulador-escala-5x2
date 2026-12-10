/**
 * Painel de parâmetros (SPEC §6) — SOMENTE homologação. Design: docs/design/Parametros.dc.html
 * e Estados.dc.html. Este módulo só é carregado quando VITE_HOMOLOG=true (ver App.jsx); no build
 * de produção ele não existe.
 */
import { useMemo, useState } from 'react';
import { PARAMETROS_PADRAO } from '../../config/parametrosPadrao.js';
import { calcularBlocos } from '../../dominio/blocos.js';
import { DIAS, NOME_CURTO, NOME_LONGO, juntarLista } from '../../dominio/dias.js';
import { codigoParametros, urlComParametros } from '../../dominio/parametrosUrl.js';
import { SETORES } from '../../dominio/setores.js';
import { formatarDuracaoCampo, formatarFaixa, formatarHorarioCampo, lerDuracao, lerHorario } from '../../dominio/tempo.js';
import { validarParametros } from '../../dominio/validarParametros.js';
import { copiarTexto } from '../compartilhar/imagem.js';
import { Cabecalho } from '../comum/componentes.jsx';
import { IconeBaixo, IconeCima, IconeErro } from '../comum/Icones.jsx';
import './parametros.css';

export const ROTULO_CRITERIO = Object.freeze({
  espalharFolgas: 'Espalhar as folgas do setor',
  manterFolga: 'Manter a folga de sempre (domingo aberto)',
  equilibrarAlmocos: 'Equilibrar os almoços',
});

const HORARIOS = ['abertura', 'fechamento', 'inicioPrimeiroBloco', 'limiteSaidaAlmoco'];
const DURACOES = ['jornadaDiaria', 'intervaloAlmoco', 'maxContinuo'];
const lerInteiro = (t) => (/^\s*\d+\s*$/.test(String(t)) ? Number(t) : null);

/** Parâmetros → textos dos campos. */
export function paraCampos(p) {
  return {
    abertura: formatarHorarioCampo(p.abertura),
    fechamento: formatarHorarioCampo(p.fechamento),
    jornadaDiaria: formatarDuracaoCampo(p.jornadaDiaria),
    intervaloAlmoco: formatarDuracaoCampo(p.intervaloAlmoco),
    maxContinuo: formatarDuracaoCampo(p.maxContinuo),
    inicioPrimeiroBloco: formatarHorarioCampo(p.inicioPrimeiroBloco),
    limiteSaidaAlmoco: formatarHorarioCampo(p.limiteSaidaAlmoco),
    diasFuncionamento: [...p.diasFuncionamento],
    diasSemFolga: [...p.diasSemFolga],
    diaLimiteFolgas: p.diaLimiteFolgas ?? '',
    maxFolgasPorSetorDia: String(p.maxFolgasPorSetorDia),
    minNoSetorAlmoco: String(p.minNoSetorAlmoco),
    setores: Object.fromEntries(SETORES.map((s) => [s.id, { min: String(p.setores[s.id].min), max: String(p.setores[s.id].max) }])),
    ordemCriterios: [...p.ordemCriterios],
    vermelhoAte: String(p.cores.vermelhoAte),
    amareloAte: String(p.cores.amareloAte),
    diasTrabalhoPorSemana: p.diasTrabalhoPorSemana,
  };
}

/** Textos dos campos → parâmetros + erros de formato por campo. */
export function deCampos(c) {
  const erros = {};
  const p = { diasTrabalhoPorSemana: c.diasTrabalhoPorSemana };
  for (const k of HORARIOS) {
    p[k] = lerHorario(c[k]);
    if (p[k] === null) erros[k] = 'Use o formato 08:30.';
  }
  for (const k of DURACOES) {
    p[k] = lerDuracao(c[k]);
    if (p[k] === null) erros[k] = 'Use o formato 1h36.';
  }
  p.diasFuncionamento = DIAS.filter((d) => c.diasFuncionamento.includes(d));
  p.diasSemFolga = DIAS.filter((d) => c.diasSemFolga.includes(d));
  p.diaLimiteFolgas = c.diaLimiteFolgas || null;
  for (const k of ['maxFolgasPorSetorDia', 'minNoSetorAlmoco']) {
    p[k] = lerInteiro(c[k]);
    if (p[k] === null) erros[k] = 'Informe um número inteiro.';
  }
  p.setores = {};
  for (const s of SETORES) {
    const min = lerInteiro(c.setores[s.id].min);
    const max = lerInteiro(c.setores[s.id].max);
    if (min === null || max === null) erros[`setores.${s.id}`] = `${s.nome}: informe números inteiros.`;
    p.setores[s.id] = { min, max };
  }
  p.ordemCriterios = [...c.ordemCriterios];
  p.cores = { vermelhoAte: lerInteiro(c.vermelhoAte), amareloAte: lerInteiro(c.amareloAte) };
  if (p.cores.vermelhoAte === null || p.cores.amareloAte === null) erros.cores = 'Informe números inteiros.';
  return { p, erros };
}

function Erro({ id, children }) {
  return <p id={id} className="mensagem-erro"><IconeErro />{children}</p>;
}

/** Campo de texto com rótulo à esquerda (como no design). */
function Campo({ id, rotulo, valor, onMudar, erro, numerico = false }) {
  return (
    <div className="parametro">
      <label>
        {rotulo}
        <input
          className="campo"
          type="text"
          value={valor}
          onChange={(e) => onMudar(e.target.value)}
          inputMode={numerico ? 'numeric' : undefined}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `erro-${id}` : undefined}
        />
      </label>
      {erro && <Erro id={`erro-${id}`}>{erro}</Erro>}
    </div>
  );
}

/** Escolha de dias em pílulas (aria-pressed). */
function Dias({ id, rotulo, selecionados, onMudar, erro }) {
  const alternar = (d) => onMudar(selecionados.includes(d) ? selecionados.filter((x) => x !== d) : [...selecionados, d]);
  return (
    <div className="parametro" role="group" aria-labelledby={`rotulo-${id}`}>
      <span id={`rotulo-${id}`} style={{ fontSize: 15 }}>{rotulo}</span>
      <div className="dias-pilulas">
        {DIAS.map((d) => (
          <button key={d} type="button" className="pilula" aria-pressed={selecionados.includes(d)} aria-label={NOME_LONGO[d]} onClick={() => alternar(d)}>
            {NOME_CURTO[d]}
          </button>
        ))}
      </div>
      {erro && <Erro id={`erro-${id}`}>{erro}</Erro>}
    </div>
  );
}

/**
 * @param {{
 *   parametros: import('../../dominio/tipos.js').Parametros,
 *   codigoParametros: string,
 *   onAplicar: (p: import('../../dominio/tipos.js').Parametros) => void,
 *   onVoltar: () => void,
 * }} props
 */
export default function PainelParametros({ parametros, codigoParametros: codigoAtual, onAplicar, onVoltar }) {
  const [campos, setCampos] = useState(() => paraCampos(parametros));
  const [erros, setErros] = useState({});
  const [mensagens, setMensagens] = useState([]);
  const [status, setStatus] = useState(null);

  const mudar = (k, valor) => setCampos((c) => ({ ...c, [k]: valor }));
  const mudarSetor = (id, lado, valor) =>
    setCampos((c) => ({ ...c, setores: { ...c.setores, [id]: { ...c.setores[id], [lado]: valor } } }));
  const moverCriterio = (i, delta) => setCampos((c) => {
    const lista = [...c.ordemCriterios];
    [lista[i], lista[i + delta]] = [lista[i + delta], lista[i]];
    return { ...c, ordemCriterios: lista };
  });

  // Blocos de almoço recalculados enquanto digita (R7).
  const blocos = useMemo(() => {
    const { p, erros: ef } = deCampos(campos);
    if (ef.inicioPrimeiroBloco || ef.limiteSaidaAlmoco || ef.intervaloAlmoco) return null;
    return calcularBlocos(p);
  }, [campos]);

  /** Valida tudo; devolve os parâmetros ou null (e mostra os erros). */
  const validar = () => {
    const { p, erros: ef } = deCampos(campos);
    if (Object.keys(ef).length) {
      setErros(ef);
      setMensagens(Object.values(ef));
      return null;
    }
    const v = validarParametros(p);
    if (!v.valido) {
      setErros(Object.fromEntries(v.erros.map((e) => [e.campo, e.mensagem])));
      setMensagens(v.erros.map((e) => e.mensagem));
      return null;
    }
    setErros({});
    setMensagens([]);
    return p;
  };

  const aplicar = () => {
    setStatus(null);
    const p = validar();
    if (!p) return;
    onAplicar(p);
    setStatus(`Parâmetros aplicados. Código ${codigoParametros(p)}.`);
  };

  const copiarLink = async () => {
    setStatus(null);
    const p = validar();
    if (!p) return;
    const url = new URL(urlComParametros(window.location.href, p));
    url.hash = '';
    const ok = await copiarTexto(url.toString());
    setStatus(ok ? 'Link copiado. Quem abrir terá exatamente estes parâmetros.' : 'Não foi possível copiar o link.');
  };

  const restaurar = () => {
    const p = structuredClone(PARAMETROS_PADRAO);
    setCampos(paraCampos(p));
    setErros({});
    setMensagens([]);
    onAplicar(p);
    setStatus(`Parâmetros padrão restaurados. Código ${codigoParametros(p)}.`);
  };

  const n = (k) => erros[k];

  return (
    <div>
      <Cabecalho direita={<button type="button" className="link-voltar" style={{ minHeight: 44 }} onClick={onVoltar}>Voltar para a escala</button>} />
      <div role="note" className="faixa-homolog">Somente homologação. Este painel não existe na versão de produção.</div>
      <main className="conteudo">
        <div className="formulario-topo" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h1 className="titulo-1">Parâmetros</h1>
          <p className="texto-secundario" style={{ margin: 0, lineHeight: '24px' }}>
            Os valores ficam no link da página. Copie o link para mandar exatamente esta configuração para outra pessoa testar.
          </p>
        </div>

        {mensagens.length > 0 && (
          <div role="alert" className="caixa-aviso alerta">
            <strong>Os parâmetros não foram aplicados.</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>
              {mensagens.map((m) => <li key={m}>{m}</li>)}
            </ul>
          </div>
        )}

        <div className="parametros-grade">
          <section className="cartao parametros-secao" aria-labelledby="sec-loja">
            <h2 id="sec-loja" className="titulo-setor">Loja e jornada</h2>
            <Campo id="abertura" rotulo="Abertura da loja" valor={campos.abertura} onMudar={(v) => mudar('abertura', v)} erro={n('abertura')} />
            <Campo id="fechamento" rotulo="Fechamento da loja" valor={campos.fechamento} onMudar={(v) => mudar('fechamento', v)} erro={n('fechamento')} />
            <Campo id="jornadaDiaria" rotulo="Jornada diária" valor={campos.jornadaDiaria} onMudar={(v) => mudar('jornadaDiaria', v)} erro={n('jornadaDiaria')} />
            <Campo id="intervaloAlmoco" rotulo="Intervalo de almoço (duração do bloco)" valor={campos.intervaloAlmoco} onMudar={(v) => mudar('intervaloAlmoco', v)} erro={n('intervaloAlmoco')} />
            <Campo id="maxContinuo" rotulo="Máx. horas seguidas sem intervalo" valor={campos.maxContinuo} onMudar={(v) => mudar('maxContinuo', v)} erro={n('maxContinuo')} />
            <Dias id="diasFuncionamento" rotulo="Dias de funcionamento" selecionados={campos.diasFuncionamento} onMudar={(v) => mudar('diasFuncionamento', v)} erro={n('diasFuncionamento')} />
          </section>

          <section className="cartao parametros-secao" aria-labelledby="sec-almoco">
            <h2 id="sec-almoco" className="titulo-setor">Almoço</h2>
            <Campo id="inicioPrimeiroBloco" rotulo="Início do primeiro bloco" valor={campos.inicioPrimeiroBloco} onMudar={(v) => mudar('inicioPrimeiroBloco', v)} erro={n('inicioPrimeiroBloco')} />
            <Campo id="limiteSaidaAlmoco" rotulo="Limite de saída para o almoço" valor={campos.limiteSaidaAlmoco} onMudar={(v) => mudar('limiteSaidaAlmoco', v)} erro={n('limiteSaidaAlmoco')} />
            <div className="blocos-calculados" aria-live="polite">
              <strong>Blocos calculados: {blocos ? blocos.length : '—'}</strong>
              <br />
              {blocos && blocos.length
                ? `${juntarLista(blocos.map((b) => formatarFaixa(b.inicio, b.fim)))}.`
                : 'Nenhum bloco começa até o limite de saída.'}
            </div>
          </section>

          <section className="cartao parametros-secao" aria-labelledby="sec-folgas">
            <h2 id="sec-folgas" className="titulo-setor">Folgas</h2>
            <Dias id="diasSemFolga" rotulo="Dias sem folga" selecionados={campos.diasSemFolga} onMudar={(v) => mudar('diasSemFolga', v)} erro={n('diasSemFolga')} />
            <div className="parametro">
              <label>
                Dia com limite de folgas (R14)
                <select className="campo" value={campos.diaLimiteFolgas} onChange={(e) => mudar('diaLimiteFolgas', e.target.value)}>
                  {DIAS.map((d) => <option key={d} value={d}>{NOME_LONGO[d]}</option>)}
                  <option value="">Nenhum</option>
                </select>
              </label>
            </div>
            <Campo id="maxFolgasPorSetorDia" rotulo="Máx. folgas por setor no dia" valor={campos.maxFolgasPorSetorDia} onMudar={(v) => mudar('maxFolgasPorSetorDia', v)} erro={n('maxFolgasPorSetorDia')} numerico />
          </section>

          <section className="cartao parametros-secao" aria-labelledby="sec-setores" style={{ gap: 12 }}>
            <h2 id="sec-setores" className="titulo-setor">Setores</h2>
            <div className="setores-tabela">
              <span className="cabeca">Setor</span>
              <span className="cabeca" style={{ textAlign: 'right' }}>Mín.</span>
              <span className="cabeca" style={{ textAlign: 'right' }}>Máx.</span>
              {SETORES.map((s) => (
                <SetorLimites key={s.id} setor={s} valores={campos.setores[s.id]} onMudar={mudarSetor} erro={n(`setores.${s.id}`)} />
              ))}
            </div>
            {SETORES.map((s) => n(`setores.${s.id}`) && <Erro key={s.id} id={`erro-setores-${s.id}`}>{n(`setores.${s.id}`)}</Erro>)}
            <Campo id="minNoSetorAlmoco" rotulo="Mínimo no setor durante o almoço" valor={campos.minNoSetorAlmoco} onMudar={(v) => mudar('minNoSetorAlmoco', v)} erro={n('minNoSetorAlmoco')} numerico />
          </section>

          <section className="cartao parametros-secao" aria-labelledby="sec-criterios" style={{ gap: 12 }}>
            <h2 id="sec-criterios" className="titulo-setor">Prioridade dos critérios</h2>
            <ol className="criterios">
              {campos.ordemCriterios.map((c, i) => (
                <li key={c}>
                  <span className="numero" aria-hidden="true">{i + 1}</span>
                  <span className="texto">{ROTULO_CRITERIO[c]}</span>
                  <button type="button" aria-label={`Subir: ${ROTULO_CRITERIO[c]}`} disabled={i === 0} onClick={() => moverCriterio(i, -1)}>
                    <IconeCima />
                  </button>
                  <button type="button" aria-label={`Descer: ${ROTULO_CRITERIO[c]}`} disabled={i === campos.ordemCriterios.length - 1} onClick={() => moverCriterio(i, 1)}>
                    <IconeBaixo />
                  </button>
                </li>
              ))}
            </ol>
            <span className="texto-pequeno">A cobertura do setor no almoço (R10) vem sempre antes destes critérios.</span>
          </section>

          <section className="cartao parametros-secao" aria-labelledby="sec-cores">
            <h2 id="sec-cores" className="titulo-setor">Cores das contagens</h2>
            <Campo id="vermelhoAte" rotulo="Vermelho: setor com até (pessoas)" valor={campos.vermelhoAte} onMudar={(v) => mudar('vermelhoAte', v)} erro={n('cores')} numerico />
            <Campo id="amareloAte" rotulo="Amarelo: setor com até (pessoas)" valor={campos.amareloAte} onMudar={(v) => mudar('amareloAte', v)} numerico />
            <span style={{ fontSize: 15 }}>
              Verde: setor com {lerInteiro(campos.amareloAte) === null ? '—' : lerInteiro(campos.amareloAte) + 1} ou mais pessoas
            </span>
          </section>
        </div>

        <div className="parametros-acoes">
          <button type="button" className="botao botao-primario botao-grande" onClick={aplicar}>Aplicar</button>
          <button type="button" className="botao botao-secundario botao-grande" style={{ fontSize: 16 }} onClick={copiarLink}>
            Copiar link com estes parâmetros
          </button>
          <button type="button" className="botao botao-contorno botao-grande" style={{ fontSize: 16 }} onClick={restaurar}>
            Restaurar padrão
          </button>
          <span>Código destes parâmetros: {codigoAtual}. Ele aparece no rodapé da imagem baixada.</span>
        </div>
        <div role="status" aria-live="polite">
          {status && <span className="estado-copiado" style={{ display: 'inline-flex', padding: '8px 12px', borderRadius: 8, background: 'var(--sucesso-fundo)', color: 'var(--sucesso-texto)', fontWeight: 600 }}>{status}</span>}
        </div>
      </main>
    </div>
  );
}

function SetorLimites({ setor, valores, onMudar, erro }) {
  const descr = erro ? `erro-setores-${setor.id}` : undefined;
  return (
    <>
      <span>{setor.nome}</span>
      <input className="campo" type="text" inputMode="numeric" value={valores.min} aria-label={`Mínimo de ${setor.nome}`} aria-invalid={erro ? true : undefined} aria-describedby={descr} onChange={(e) => onMudar(setor.id, 'min', e.target.value)} />
      <input className="campo" type="text" inputMode="numeric" value={valores.max} aria-label={`Máximo de ${setor.nome}`} aria-invalid={erro ? true : undefined} aria-describedby={descr} onChange={(e) => onMudar(setor.id, 'max', e.target.value)} />
    </>
  );
}
