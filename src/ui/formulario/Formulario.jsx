/**
 * Formulário da equipe (SPEC §3). Computador: docs/design/Formulario.dc.html.
 * Celular: FormularioCelular.dc.html (setores em acordeão, botão fixo). Erros: Estados.dc.html.
 * Os erros só aparecem depois da primeira tentativa de gerar; eles impedem gerar a escala.
 */
import { useEffect, useRef, useState } from 'react';
import { calcularTurno } from '../../dominio/blocos.js';
import { DIAS, NOME_FRASE, descreverDias, juntarLista } from '../../dominio/dias.js';
import { SETORES_LISTA, SETOR_POR_ID, limparNome } from '../../dominio/setores.js';
import { formatarDuracaoCampo, formatarFaixa, formatarHora } from '../../dominio/tempo.js';
import { Cabecalho, CabecalhoCelular } from '../comum/componentes.jsx';
import { IconeErro, IconeFechar } from '../comum/Icones.jsx';
import './formulario.css';

const SECOES = [...SETORES_LISTA, 'gerencia'];
const pessoas = (n) => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;
const capitalizar = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** Mensagem de erro ligada ao campo por aria-describedby. */
function MensagemErro({ id, children }) {
  return (
    <p id={id} className="mensagem-erro">
      <IconeErro />
      {children}
    </p>
  );
}

/** Seções com erro, na ordem da tela. */
function secoesComErro(v) {
  if (!v || v.valido) return [];
  const lista = [];
  if (v.filial) lista.push('filial');
  for (const id of SETORES_LISTA) {
    if (v.setores[id].mensagem || v.setores[id].linhas.some(Boolean)) lista.push(id);
  }
  if (v.gerente || v.gerenteAdministrativo) lista.push('gerencia');
  return lista;
}

/** Quantos itens precisam ser corrigidos. */
function contarErros(v) {
  if (!v || v.valido) return 0;
  let n = (v.filial ? 1 : 0) + (v.gerente ? 1 : 0) + (v.gerenteAdministrativo ? 1 : 0);
  for (const id of SETORES_LISTA) n += (v.setores[id].mensagem ? 1 : 0) + v.setores[id].linhas.filter(Boolean).length;
  return n;
}

/** Cartão de um setor com a lista de nomes (Moda, Eletro, Crediário). */
function CartaoSetor({ id, nomes, erro, limites, onMudarNome, onAdicionar, onRemover, cabecalho, aoTeclar }) {
  const setor = SETOR_POR_ID[id];
  const idErro = `erro-${id}`;
  return (
    <section className={`cartao cartao-setor${erro?.mensagem ? ' com-erro' : ''}`} aria-labelledby={`titulo-${id}`}>
      {cabecalho ?? (
        <div className="cartao-setor-topo">
          <h2 id={`titulo-${id}`} className="titulo-setor">{setor.nome}</h2>
          <span className="texto-pequeno">{pessoas(nomes.length)}</span>
        </div>
      )}
      {nomes.map((nome, i) => {
        const msg = erro?.linhas[i] ?? null;
        const idMsg = `erro-${id}-${i}`;
        const limpo = limparNome(nome);
        return (
          <div key={i} className="linha-pessoa">
            <div className="linha-pessoa-campos">
              <input
                type="text"
                className="campo"
                value={nome}
                onChange={(e) => onMudarNome(i, e.target.value)}
                onKeyDown={aoTeclar}
                aria-label={`${setor.nome}, pessoa ${i + 1}`}
                aria-invalid={msg ? true : undefined}
                aria-describedby={msg ? idMsg : undefined}
                data-campo={`${id}-${i}`}
                autoComplete="off"
                autoCapitalize="words"
                enterKeyHint="next"
                maxLength={60}
              />
              <button
                type="button"
                className="botao botao-icone"
                aria-label={limpo ? `Remover ${limpo}` : `Remover ${setor.nome}, pessoa ${i + 1}`}
                onClick={() => onRemover(i)}
              >
                <IconeFechar />
              </button>
            </div>
            {msg && <MensagemErro id={idMsg}>{msg}</MensagemErro>}
          </div>
        );
      })}
      <button
        type="button"
        className="botao-adicionar"
        onClick={onAdicionar}
        data-foco-erro={erro?.mensagem ? 'true' : undefined}
        aria-describedby={erro?.mensagem ? idErro : undefined}
      >
        + Adicionar pessoa
      </button>
      {erro?.mensagem && <MensagemErro id={idErro}>{erro.mensagem}</MensagemErro>}
      <span className="texto-pequeno">Mínimo {limites.min}, máximo {limites.max} pessoas.</span>
    </section>
  );
}

/** Cartão da Gerência: gerente (obrigatório) e gerente administrativo (opcional). */
function CartaoGerencia({ equipe, v, onMudar, cabecalho, aoTeclar }) {
  return (
    <section className="cartao cartao-setor" aria-labelledby="titulo-gerencia">
      {cabecalho ?? <h2 id="titulo-gerencia" className="titulo-setor">Gerência</h2>}
      <div className="linha-pessoa">
        <label className="rotulo">
          Gerente
          <input
            type="text"
            className="campo"
            value={equipe.gerente}
            onChange={(e) => onMudar({ gerente: e.target.value })}
            onKeyDown={aoTeclar}
            aria-invalid={v?.gerente ? true : undefined}
            aria-describedby={v?.gerente ? 'erro-gerente' : undefined}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="next"
            maxLength={60}
          />
        </label>
        {v?.gerente && <MensagemErro id="erro-gerente">{v.gerente}</MensagemErro>}
      </div>
      <div className="linha-pessoa">
        <label className="rotulo">
          Gerente administrativo (opcional)
          <input
            type="text"
            className="campo"
            value={equipe.gerenteAdministrativo}
            onChange={(e) => onMudar({ gerenteAdministrativo: e.target.value })}
            onKeyDown={aoTeclar}
            aria-invalid={v?.gerenteAdministrativo ? true : undefined}
            aria-describedby={v?.gerenteAdministrativo ? 'erro-adm' : undefined}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
            maxLength={60}
          />
        </label>
        {v?.gerenteAdministrativo && <MensagemErro id="erro-adm">{v.gerenteAdministrativo}</MensagemErro>}
      </div>
      <span className="texto-pequeno">
        Os dois nunca folgam no mesmo dia. Sem administrativo, a folga do gerente gera um aviso.
      </span>
    </section>
  );
}

/**
 * @param {{
 *   equipe: import('../../dominio/tipos.js').Equipe,
 *   onMudar: (equipe: import('../../dominio/tipos.js').Equipe) => void,
 *   onGerar: () => boolean,
 *   validacao: ReturnType<typeof import('../../dominio/validarEquipe.js').validarEquipe>|null,
 *   parametros: import('../../dominio/tipos.js').Parametros,
 *   celular: boolean,
 *   avisoRecarga: boolean,
 *   onAbrirParametros?: () => void,
 * }} props
 */
export default function Formulario({ equipe, onMudar, onGerar, validacao, parametros, celular, avisoRecarga, onAbrirParametros }) {
  const [aberto, setAberto] = useState('moda');
  const [pedirFoco, setPedirFoco] = useState(0);
  const [focoNovo, setFocoNovo] = useState(null);
  const refForm = useRef(null);
  const v = validacao;

  const mudar = (parcial) => onMudar({ ...equipe, ...parcial });
  const mudarNome = (id, i, valor) => {
    const lista = equipe[id].slice();
    lista[i] = valor;
    mudar({ [id]: lista });
  };
  const adicionar = (id) => {
    mudar({ [id]: [...equipe[id], ''] });
    setFocoNovo(`${id}-${equipe[id].length}`);
  };
  const remover = (id, i) => mudar({ [id]: equipe[id].filter((_, j) => j !== i) });

  // Foco no campo recém-adicionado.
  useEffect(() => {
    if (!focoNovo) return;
    refForm.current?.querySelector(`[data-campo="${focoNovo}"]`)?.focus();
    setFocoNovo(null);
  }, [focoNovo, equipe]);

  // Depois de uma tentativa com erro: abre a seção (celular) e foca o primeiro campo com erro.
  useEffect(() => {
    if (!pedirFoco || !v || v.valido) return;
    const primeira = secoesComErro(v)[0];
    if (celular && primeira && primeira !== 'filial' && aberto !== primeira) {
      setAberto(primeira);
      return;
    }
    refForm.current?.querySelector('[aria-invalid="true"], [data-foco-erro="true"]')?.focus();
    setPedirFoco(0);
  }, [pedirFoco, v, celular, aberto]);

  const enviar = (e) => {
    e.preventDefault();
    if (!onGerar()) setPedirFoco((n) => n + 1);
  };

  // No celular, Enter passa para o próximo campo (não gera a escala sem querer).
  const aoTeclar = (e) => {
    if (!celular || e.key !== 'Enter') return;
    e.preventDefault();
    const campos = [...refForm.current.querySelectorAll('input')];
    const proximo = campos[campos.indexOf(e.currentTarget) + 1];
    if (proximo) proximo.focus();
    else e.currentTarget.blur();
  };

  const turno = calcularTurno(parametros);
  const fechados = DIAS.filter((d) => !parametros.diasFuncionamento.includes(d));
  const horario = `${formatarFaixa(turno.inicio, turno.fim)}, ${descreverDias(parametros.diasFuncionamento)}`;
  const textoFechados = fechados.length ? ` ${capitalizar(juntarLista(fechados.map((d) => NOME_FRASE[d])))} fechada.` : '';

  const nErros = contarErros(v);
  const resumoErros = nErros > 0 && (
    <div role="alert" className="caixa-aviso alerta">
      Corrija {nErros} {nErros === 1 ? 'item' : 'itens'} para gerar a escala.
    </div>
  );
  const avisoDeRecarga = avisoRecarga && (
    <div role="status" className="caixa-aviso atencao">
      A página foi recarregada. Nada é salvo: preencha a equipe de novo.
    </div>
  );

  const campoFilial = (
    <div className="linha-pessoa">
      <label className="rotulo">
        Nome da filial
        <input
          type="text"
          className="campo"
          placeholder="Filial 042 — Centro"
          value={equipe.filial}
          onChange={(e) => mudar({ filial: e.target.value })}
          onKeyDown={aoTeclar}
          aria-invalid={v?.filial ? true : undefined}
          aria-describedby={v?.filial ? 'erro-filial' : undefined}
          autoComplete="off"
          enterKeyHint="next"
          maxLength={60}
        />
      </label>
      {v?.filial && <MensagemErro id="erro-filial">{v.filial}</MensagemErro>}
    </div>
  );

  const cartao = (id, cabecalho) => (id === 'gerencia'
    ? <CartaoGerencia key={id} equipe={equipe} v={v} onMudar={mudar} cabecalho={cabecalho} aoTeclar={aoTeclar} />
    : (
      <CartaoSetor
        key={id}
        id={id}
        nomes={equipe[id]}
        erro={v?.setores[id]}
        limites={parametros.setores[id]}
        onMudarNome={(i, valor) => mudarNome(id, i, valor)}
        onAdicionar={() => adicionar(id)}
        onRemover={(i) => remover(id, i)}
        cabecalho={cabecalho}
        aoTeclar={aoTeclar}
      />
    ));

  if (celular) {
    const comErro = new Set(secoesComErro(v));
    const contagem = (id) => (id === 'gerencia'
      ? [equipe.gerente, equipe.gerenteAdministrativo].filter((n) => limparNome(n)).length
      : equipe[id].length);
    const cabecalhoAcordeao = (id, estaAberto) => (
      <button
        type="button"
        className={`acordeao${estaAberto ? ' aberto' : ''}${comErro.has(id) && !estaAberto ? ' com-erro' : ''}`}
        aria-expanded={estaAberto}
        aria-controls={`secao-${id}`}
        onClick={() => setAberto(estaAberto ? null : id)}
      >
        <span id={`titulo-${id}`}>{SETOR_POR_ID[id].nome}</span>
        <span className="contagem">
          {comErro.has(id) && <span className="corrigir">Corrigir · </span>}
          {pessoas(contagem(id))}
        </span>
      </button>
    );
    return (
      <div className="tela-celular">
        <CabecalhoCelular
          marca
          direita={onAbrirParametros ? (
            <a href="#/parametros" className="link-homolog" onClick={(e) => { e.preventDefault(); onAbrirParametros(); }}>
              Parâmetros
            </a>
          ) : null}
        />
        <form ref={refForm} className="formulario-celular" noValidate onSubmit={enviar} aria-labelledby="titulo-form">
          {avisoDeRecarga}
          <h1 id="titulo-form" className="titulo-1">Montar escala da semana</h1>
          {resumoErros}
          {campoFilial}
          <p className="texto-pequeno" style={{ margin: 0 }}>Loja {horario}.</p>
          {SECOES.map((id) => (aberto === id
            ? <div key={id} id={`secao-${id}`}>{cartao(id, cabecalhoAcordeao(id, true))}</div>
            : <div key={id} id={`secao-${id}`}>{cabecalhoAcordeao(id, false)}</div>))}
          <p className="texto-pequeno" style={{ margin: 0 }}>
            Nada é salvo. Se a página for recarregada, a equipe precisa ser preenchida de novo.
          </p>
          <div className="espaco-barra-fixa" />
          <div className="barra-fixa">
            <button type="submit" className="botao botao-primario botao-grande">Gerar escala</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <Cabecalho onAbrirParametros={onAbrirParametros} />
      <main>
        <form ref={refForm} className="conteudo" style={{ gap: 24 }} noValidate onSubmit={enviar} aria-labelledby="titulo-form">
          {avisoDeRecarga}
          <div className="formulario-topo">
            <h1 id="titulo-form" className="titulo-1">Montar escala da semana</h1>
            <p>Informe a equipe da filial. O sistema sugere a folga e o horário de almoço de cada pessoa.</p>
          </div>
          {resumoErros}
          <section className="cartao formulario-filial" aria-label="Filial">
            {campoFilial}
            <div className="funcionamento">
              <strong>Funcionamento da loja</strong>
              <span>{horario}.{textoFechados}</span>
              <span style={{ fontSize: 13 }}>
                Vem dos parâmetros. Todos trabalham das {formatarHora(turno.inicio)} às {formatarHora(turno.fim)}, com{' '}
                {formatarDuracaoCampo(parametros.intervaloAlmoco)} de almoço.
              </span>
            </div>
          </section>
          <div className="formulario-setores">
            {SECOES.map((id) => cartao(id))}
          </div>
          <div className="formulario-rodape">
            <p>Nada é salvo. Se a página for recarregada, a equipe precisa ser preenchida de novo.</p>
            <button type="submit" className="botao botao-primario botao-grande">Gerar escala</button>
          </div>
        </form>
      </main>
    </div>
  );
}
