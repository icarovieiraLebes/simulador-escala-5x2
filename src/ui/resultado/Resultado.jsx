/**
 * Resultado da escala (SPEC §7). Computador: docs/design/Resultado.dc.html (abas Grade da semana,
 * Folgas e almoços, Hora a hora). Celular: ResultadoCelular/GradeCelular/AlmocosCelular/HoraCelular
 * (abas Por dia, Grade, Almoços, Por hora + barra fixa).
 *
 * Semana normal × domingo aberto: o seletor só troca a escala exibida; a equipe não é preenchida
 * de novo e a aba escolhida continua a mesma (R13).
 */
import { useId, useRef, useState } from 'react';
import { CODIGO_PARAMETROS_PADRAO } from '../../config/parametrosPadrao.js';
import { agruparAvisos } from '../../dominio/avisos.js';
import { NOME_FRASE } from '../../dominio/dias.js';
import { resumoRegras } from '../../dominio/resumo.js';
import { nomeArquivoImagem } from '../../dominio/textoWhatsApp.js';
import GradeParaExportar from '../compartilhar/GradeParaExportar.jsx';
import { baixarBlob, gerarBlobImagem } from '../compartilhar/imagem.js';
import { Cabecalho, CabecalhoCelular, Interruptor, Segmentado, useToast } from '../comum/componentes.jsx';
import { IconeAviso, IconeBaixar } from '../comum/Icones.jsx';
import { FolgasPorDiaCartoes, FolgasPorDiaLista } from '../visoes/FolgasPorDia.jsx';
import GradeCompacta from '../visoes/GradeCompacta.jsx';
import GradeImagem from '../visoes/GradeImagem.jsx';
import HoraAHora from '../visoes/HoraAHora.jsx';
import { AlmocosCartoes, LegendaTotais, TabelaAlmocos } from '../visoes/TabelaAlmocos.jsx';
import './resultado.css';

export const ROTULO_NORMAL = 'Semana normal';
export const ROTULO_DOMINGO = 'Calcular com loja aberta no domingo';

const ABAS_COMPUTADOR = [
  { id: 'grade', rotulo: 'Grade da semana' },
  { id: 'folgas', rotulo: 'Folgas e almoços' },
  { id: 'hora', rotulo: 'Hora a hora' },
];
const ABAS_CELULAR = [
  { id: 'dia', rotulo: 'Por dia' },
  { id: 'grade', rotulo: 'Grade' },
  { id: 'almocos', rotulo: 'Almoços' },
  { id: 'hora', rotulo: 'Por hora' },
];

/** "a quarta", "o sábado" */
const oDia = (dia) => `${dia === 'sab' || dia === 'dom' ? 'o' : 'a'} ${NOME_FRASE[dia]}`;

/** Abas acessíveis (setas, Home e End trocam de aba). */
function Abas({ rotulo, abas, atual, onMudar, idBase, className }) {
  const refs = useRef({});
  const aoTeclar = (e) => {
    const i = abas.findIndex((a) => a.id === atual);
    const destinos = { ArrowRight: (i + 1) % abas.length, ArrowLeft: (i - 1 + abas.length) % abas.length, Home: 0, End: abas.length - 1 };
    if (!(e.key in destinos)) return;
    e.preventDefault();
    const alvo = abas[destinos[e.key]].id;
    onMudar(alvo);
    refs.current[alvo]?.focus();
  };
  return (
    <div role="tablist" aria-label={rotulo} className={className} onKeyDown={aoTeclar}>
      {abas.map((a) => (
        <button
          key={a.id}
          ref={(el) => { refs.current[a.id] = el; }}
          type="button"
          role="tab"
          id={`${idBase}-aba-${a.id}`}
          aria-selected={a.id === atual}
          aria-controls={`${idBase}-painel`}
          tabIndex={a.id === atual ? 0 : -1}
          onClick={() => onMudar(a.id)}
        >
          {a.rotulo}
        </button>
      ))}
    </div>
  );
}

/** Mensagem com a primeira frase em negrito quando é um título ("Gerente de folga."). */
function MensagemAviso({ aviso }) {
  if (aviso.regra === 'R11') {
    const [titulo, ...resto] = aviso.mensagem.split('. ');
    return <><strong>{titulo}.</strong> {resto.join('. ')}</>;
  }
  return aviso.mensagem;
}

/** Avisos no topo do resultado (R10, R11, R12, R5, R15): vermelho = alerta, laranja = atenção. */
function Avisos({ grupos, onVerDia }) {
  const alertas = grupos.filter((g) => g.gravidade === 'alerta');
  const atencao = grupos.filter((g) => g.gravidade === 'atencao');
  return (
    <>
      {alertas.length > 0 && (
        <section aria-label="Avisos" className="caixa-aviso alerta avisos">
          <IconeAviso />
          <div className="avisos-corpo">
            <strong className="avisos-titulo">
              {alertas.length} {alertas.length === 1 ? 'aviso para revisar' : 'avisos para revisar'}
            </strong>
            <ul>
              {alertas.map((a, i) => (
                <li key={i}>
                  <MensagemAviso aviso={a} />{' '}
                  {a.dias.length > 0 && (
                    <button type="button" className="link-aviso" onClick={() => onVerDia(a.dias[0])}>
                      Ver {oDia(a.dias[0])} hora a hora
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {atencao.length > 0 && (
        <section aria-label="Atenção" className="caixa-aviso atencao avisos">
          <IconeAviso />
          <div className="avisos-corpo">
            <ul>
              {atencao.map((a, i) => <li key={i}><MensagemAviso aviso={a} /></li>)}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

/** Avisos do celular: curtos, com "Ver todos" quando são muitos. */
function AvisosCompactos({ grupos, onVerDia }) {
  const [todos, setTodos] = useState(false);
  if (!grupos.length) return null;
  const LIMITE = 2;
  const visiveis = todos ? grupos : grupos.slice(0, LIMITE);
  const temAlerta = grupos.some((g) => g.gravidade === 'alerta');
  return (
    <section aria-label="Avisos" className={`caixa-aviso ${temAlerta ? 'alerta' : 'atencao'} avisos-compactos`}>
      <strong>{grupos.length} {grupos.length === 1 ? 'aviso' : 'avisos'}:</strong>
      <ul>
        {visiveis.map((a, i) => (
          <li key={i}>
            <MensagemAviso aviso={a} />{' '}
            {a.regra === 'R10' && a.dias.length > 0 && (
              <button type="button" className="link-aviso" onClick={() => onVerDia(a.dias[0])}>
                Ver por hora
              </button>
            )}
          </li>
        ))}
      </ul>
      {grupos.length > LIMITE && (
        <button type="button" className="link-aviso" aria-expanded={todos} onClick={() => setTodos(!todos)}>
          {todos ? 'Mostrar menos' : `Ver todos (${grupos.length})`}
        </button>
      )}
    </section>
  );
}

/**
 * @param {{
 *   resultado: {escala: import('../../dominio/tipos.js').Escala, avisos: import('../../dominio/tipos.js').Aviso[]},
 *   filial: string,
 *   parametros: import('../../dominio/tipos.js').Parametros,
 *   codigoParametros: string,
 *   dataGeracao: Date|null,
 *   domingoAberto: boolean,
 *   onAlternarDomingo: (domingoAberto: boolean) => void,
 *   celular: boolean,
 *   texto: string,
 *   onEditarEquipe: () => void,
 *   onAbrirWhatsApp: () => void,
 *   onAbrirImagem: () => void,
 *   onAbrirParametros?: () => void,
 * }} props
 */
export default function Resultado(props) {
  const { resultado, filial, parametros, codigoParametros, dataGeracao, domingoAberto, onAlternarDomingo, celular } = props;
  const { escala, avisos } = resultado;
  const idBase = useId();
  const [abaComputador, setAbaComputador] = useState('grade');
  const [abaCelular, setAbaCelular] = useState('dia');
  const [diaHora, setDiaHora] = useState(null);
  const [gerando, setGerando] = useState(false);
  const refImagem = useRef(null);
  const refAbas = useRef(null);
  const toast = useToast();

  const grupos = agruparAvisos(avisos, parametros);
  const setoresComGente = escala.setores.filter((s) => s.pessoas.length);
  const totalPessoas = setoresComGente.reduce((acc, s) => acc + s.pessoas.length, 0);

  const verDia = (dia) => {
    setDiaHora(dia);
    if (celular) setAbaCelular('hora');
    else setAbaComputador('hora');
    requestAnimationFrame(() => refAbas.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const baixarImagem = async () => {
    setGerando(true);
    try {
      const blob = await gerarBlobImagem(refImagem.current);
      baixarBlob(blob, nomeArquivoImagem(filial, domingoAberto));
      toast.mostrar('Imagem baixada');
    } catch {
      toast.mostrar('Não foi possível gerar a imagem. Tente de novo.');
    } finally {
      setGerando(false);
    }
  };

  const hora = (
    <HoraAHora escala={escala} parametros={parametros} celular={celular} dia={diaHora ?? undefined} onMudarDia={setDiaHora} />
  );

  if (celular) {
    const paineis = {
      dia: <FolgasPorDiaLista escala={escala} />,
      grade: <GradeCompacta escala={escala} />,
      almocos: <AlmocosCartoes escala={escala} parametros={parametros} />,
      hora,
    };
    return (
      <div className="tela-celular">
        <CabecalhoCelular voltar={{ rotulo: 'Equipe', onClick: props.onEditarEquipe }} titulo="Escala da semana" />
        <div ref={refAbas}>
          <Abas rotulo="Visões" abas={ABAS_CELULAR} atual={abaCelular} onMudar={setAbaCelular} idBase={idBase} className="segmentado abas-celular" />
        </div>
        <div className="linha-domingo" role="group" aria-label="Qual semana calcular">
          <span aria-hidden="true">{ROTULO_DOMINGO}</span>
          <Interruptor rotulo={ROTULO_DOMINGO} ligado={domingoAberto} onMudar={onAlternarDomingo} />
        </div>
        {domingoAberto && <p className="faixa-domingo">Semana com domingo aberto: vale só para esta semana.</p>}
        <main className="resultado-celular-corpo">
          <p className="texto-pequeno" style={{ margin: 0 }}>
            {filial} · {totalPessoas} pessoas · Folga fixa{domingoAberto ? ' (exceto nesta semana)' : ''}
          </p>
          <AvisosCompactos grupos={grupos} onVerDia={verDia} />
          <div role="tabpanel" id={`${idBase}-painel`} aria-labelledby={`${idBase}-aba-${abaCelular}`}>
            {paineis[abaCelular]}
          </div>
        </main>
        <div className="espaco-barra-fixa" />
        {toast.elemento}
        <div className="barra-fixa">
          <button type="button" className="botao botao-primario" onClick={props.onAbrirImagem}>Baixar imagem</button>
          <button type="button" className="botao botao-secundario" onClick={props.onAbrirWhatsApp}>Texto WhatsApp</button>
        </div>
      </div>
    );
  }

  const paineis = {
    grade: (
      <>
        <p className="texto-secundario" style={{ margin: 0, fontSize: 14 }}>
          Prévia da imagem baixada. Rodapé da imagem:{' '}
          {codigoParametros === CODIGO_PARAMETROS_PADRAO
            ? `parâmetros padrão (código ${codigoParametros})`
            : `parâmetros ${codigoParametros}`}.
        </p>
        <div className="previa-grade">
          <GradeImagem escala={escala} filial={filial} codigoParametros={codigoParametros} dataGeracao={dataGeracao} />
        </div>
      </>
    ),
    folgas: (
      <>
        <h2 className="titulo-2">Folgas por dia</h2>
        <FolgasPorDiaCartoes escala={escala} />
        <h2 className="titulo-2" style={{ marginTop: 8 }}>Almoços (fixos para a semana toda)</h2>
        <TabelaAlmocos escala={escala} />
        <LegendaTotais />
      </>
    ),
    hora,
  };

  return (
    <div>
      <Cabecalho onAbrirParametros={props.onAbrirParametros} />
      <main className="conteudo">
        <div className="resultado-topo">
          <div className="resultado-topo-texto">
            <button type="button" className="link-voltar" onClick={props.onEditarEquipe}>← Editar equipe</button>
            <h1 className="titulo-1">{domingoAberto ? 'Semana com domingo aberto' : 'Escala da semana'} · {filial}</h1>
            <p>
              {totalPessoas} pessoas em {setoresComGente.length} setores.{' '}
              {domingoAberto
                ? 'Vale só para esta semana. A escala habitual não muda.'
                : 'Folga fixa: vale para todas as semanas.'}
            </p>
          </div>
          <div className="resultado-acoes">
            <button type="button" className="botao botao-secundario" onClick={props.onAbrirWhatsApp}>
              Copiar texto para WhatsApp
            </button>
            <button type="button" className="botao botao-primario" onClick={baixarImagem} disabled={gerando} aria-busy={gerando}>
              <IconeBaixar />
              {gerando ? 'Gerando imagem…' : 'Baixar imagem'}
            </button>
          </div>
        </div>

        <div className="seletor-semana">
          <Segmentado
            rotulo="Qual semana calcular"
            opcoes={[{ valor: 'normal', rotulo: ROTULO_NORMAL }, { valor: 'domingo', rotulo: ROTULO_DOMINGO }]}
            valor={domingoAberto ? 'domingo' : 'normal'}
            onMudar={(v) => onAlternarDomingo(v === 'domingo')}
          />
          <span>Usa a mesma equipe. Não precisa preencher de novo.</span>
        </div>

        <Avisos grupos={grupos} onVerDia={verDia} />

        <section aria-label="Resumo das regras" className="cartao resumo-regras">
          {resumoRegras(escala, parametros).map((f) => <span key={f}>{f}</span>)}
        </section>

        <div ref={refAbas}>
          <Abas rotulo="Visões" abas={ABAS_COMPUTADOR} atual={abaComputador} onMudar={setAbaComputador} idBase={idBase} className="abas" />
        </div>
        <div role="tabpanel" id={`${idBase}-painel`} aria-labelledby={`${idBase}-aba-${abaComputador}`} className="painel-aba" tabIndex={0}>
          {paineis[abaComputador]}
        </div>
      </main>
      {toast.elemento}
      <GradeParaExportar ref={refImagem} escala={escala} filial={filial} codigoParametros={codigoParametros} dataGeracao={dataGeracao} />
    </div>
  );
}
