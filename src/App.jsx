/**
 * Estado da aplicação e navegação. Nada é salvo (SPEC §2): tudo vive na memória da página.
 *
 * Telas (hash):
 *   #/            Formulário da equipe
 *   #/resultado   Resultado (computador: abas Grade / Folgas e almoços / Hora a hora;
 *                 celular: abas Por dia / Grade / Almoços / Por hora + barra fixa)
 *   #/whatsapp    Texto para WhatsApp
 *   #/imagem      Imagem da escala (celular: Compartilhar / Salvar no aparelho)
 *   #/parametros  Painel de parâmetros (SÓ homologação)
 */
import { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import { HOMOLOGACAO } from './config/ambiente.js';
import { gerarEscala } from './dominio/gerarEscala.js';
import { codigoParametros, lerParametrosDaUrl, urlComParametros } from './dominio/parametrosUrl.js';
import { gerarTextoWhatsApp } from './dominio/textoWhatsApp.js';
import { validarEquipe } from './dominio/validarEquipe.js';
import TelaImagem from './ui/compartilhar/TelaImagem.jsx';
import TelaWhatsApp from './ui/compartilhar/TelaWhatsApp.jsx';
import { useCelular } from './ui/comum/componentes.jsx';
import Formulario from './ui/formulario/Formulario.jsx';
import Resultado from './ui/resultado/Resultado.jsx';
import { navegar, useRota } from './ui/rotas.js';

// Em produção a condição vira `false` no build e o painel nem entra no pacote. A checagem fica
// escrita aqui (e não via HOMOLOGACAO) para o bundler conseguir remover o import dinâmico.
const PainelParametros = import.meta.env.VITE_HOMOLOG === 'true'
  ? lazy(() => import('./ui/parametros/PainelParametros.jsx'))
  : null;

/**
 * Só no `npm run dev` (removido do build): ?demo abre direto com uma equipe de exemplo
 * (?demo, ?demo=grande, ?demo=gerente-sozinho). Ajuda a revisar telas e a depurar.
 */
const DEMOS = {
  '': { filial: 'Filial 042 — Centro', moda: ['Ana', 'Bruno', 'Carla'], eletro: ['Diego', 'Elisa', 'Fábio'], crediario: ['Gabi', 'Hugo'], gerente: 'Iara', gerenteAdministrativo: 'João' },
  grande: {
    filial: 'Filial 100 — Shopping',
    moda: ['Ana', 'Bruno', 'Carla', 'Davi', 'Eva', 'Flávia', 'Gil', 'Heitor'],
    eletro: ['Igor', 'Júlia', 'Kátia', 'Leo', 'Mara', 'Nina'],
    crediario: ['Otto', 'Paula', 'Quésia'],
    gerente: 'Rita',
    gerenteAdministrativo: 'Sérgio',
  },
  'gerente-sozinho': { filial: 'Filial 7', moda: ['Ana', 'Bruno'], eletro: ['Diego', 'Elisa'], crediario: ['Gabi', 'Hugo'], gerente: 'Iara', gerenteAdministrativo: '' },
};
const DEMO = import.meta.env.DEV ? DEMOS[new URLSearchParams(window.location.search).get('demo')] ?? null : null;

/** Equipe inicial: linhas vazias até o mínimo de cada setor. */
export function equipeVazia(p) {
  return {
    filial: '',
    moda: Array(p.setores.moda.min).fill(''),
    eletro: Array(p.setores.eletro.min).fill(''),
    crediario: Array(p.setores.crediario.min).fill(''),
    gerente: '',
    gerenteAdministrativo: '',
  };
}

export default function App() {
  const [config, setConfig] = useState(() =>
    lerParametrosDaUrl(window.location.search, { homologacao: HOMOLOGACAO }));
  const { parametros, codigo } = config;

  const [equipe, setEquipe] = useState(() => (DEMO ? structuredClone(DEMO) : equipeVazia(parametros)));
  const [tentouGerar, setTentouGerar] = useState(false);
  /** Equipe usada no último "Gerar escala" (o resultado não muda enquanto a equipe é editada). */
  const [gerada, setGerada] = useState(() => (DEMO ? structuredClone(DEMO) : null));
  const [dataGeracao, setDataGeracao] = useState(() => (DEMO ? new Date() : null));
  const [domingoAberto, setDomingoAberto] = useState(false);

  const rota = useRota();
  const celular = useCelular();

  const validacao = useMemo(
    () => (tentouGerar ? validarEquipe(equipe, parametros) : null),
    [tentouGerar, equipe, parametros],
  );

  // As duas semanas são calculadas a partir da mesma equipe: alternar não exige preencher de novo (R13).
  const resultadoNormal = useMemo(
    () => (gerada ? gerarEscala(gerada, parametros, { domingoAberto: false }) : null),
    [gerada, parametros],
  );
  const resultadoDomingo = useMemo(
    () => (gerada && domingoAberto ? gerarEscala(gerada, parametros, { domingoAberto: true }) : null),
    [gerada, parametros, domingoAberto],
  );
  const resultado = domingoAberto ? resultadoDomingo : resultadoNormal;
  const texto = useMemo(
    () => (resultado ? gerarTextoWhatsApp(resultado.escala, gerada.filial) : ''),
    [resultado, gerada],
  );

  const gerar = useCallback(() => {
    setTentouGerar(true);
    const v = validarEquipe(equipe, parametros);
    if (!v.valido) return false;
    setGerada(structuredClone(equipe));
    setDataGeracao(new Date());
    setDomingoAberto(false); // padrão: loja fechada no domingo
    navegar('resultado');
    return true;
  }, [equipe, parametros]);

  const aplicarParametros = useCallback((p) => {
    setConfig({ parametros: p, codigo: codigoParametros(p), daUrl: true, erro: null });
    window.history.replaceState(null, '', urlComParametros(window.location.href, p));
  }, []);

  const abrirParametros = HOMOLOGACAO ? () => navegar('parametros') : undefined;
  const voltarDoPainel = () => navegar(gerada ? 'resultado' : 'equipe');

  const avisoUrl = config.erro ? (
    <div role="alert" className="caixa-aviso atencao" style={{ margin: 16 }}>{config.erro}</div>
  ) : null;

  if (rota === 'parametros' && PainelParametros) {
    return (
      <Suspense fallback={null}>
        {avisoUrl}
        <PainelParametros
          parametros={parametros}
          codigoParametros={codigo}
          onAplicar={aplicarParametros}
          onVoltar={voltarDoPainel}
        />
      </Suspense>
    );
  }

  const semResultado = !resultado;
  if (rota === 'equipe' || rota === 'parametros' || semResultado) {
    return (
      <>
        {avisoUrl}
        <Formulario
          equipe={equipe}
          onMudar={setEquipe}
          onGerar={gerar}
          validacao={validacao}
          parametros={parametros}
          celular={celular}
          avisoRecarga={semResultado && rota !== 'equipe' && rota !== 'parametros'}
          onAbrirParametros={abrirParametros}
        />
      </>
    );
  }

  if (rota === 'whatsapp') {
    return (
      <TelaWhatsApp
        texto={texto}
        domingoAberto={domingoAberto}
        celular={celular}
        onVoltar={() => navegar('resultado')}
        onAbrirParametros={abrirParametros}
      />
    );
  }

  if (rota === 'imagem') {
    return (
      <TelaImagem
        escala={resultado.escala}
        filial={gerada.filial}
        codigoParametros={codigo}
        dataGeracao={dataGeracao}
        celular={celular}
        onVoltar={() => navegar('resultado')}
      />
    );
  }

  return (
    <>
      {avisoUrl}
      <Resultado
        resultado={resultado}
        filial={gerada.filial}
        parametros={parametros}
        codigoParametros={codigo}
        dataGeracao={dataGeracao}
        domingoAberto={domingoAberto}
        onAlternarDomingo={setDomingoAberto}
        celular={celular}
        texto={texto}
        onEditarEquipe={() => navegar('equipe')}
        onAbrirWhatsApp={() => navegar('whatsapp')}
        onAbrirImagem={() => navegar('imagem')}
        onAbrirParametros={abrirParametros}
      />
    </>
  );
}
