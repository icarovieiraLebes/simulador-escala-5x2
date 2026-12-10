/**
 * Validação dos parâmetros (SPEC §6) antes de aplicar. Também valida, em tempo de execução,
 * os parâmetros que chegam pela URL (?p=), que podem estar incompletos ou adulterados.
 */
import { calcularBlocos, calcularTurno, trechosDeTrabalho } from './blocos.js';
import { DIAS, ordenarDias } from './dias.js';
import { SETORES } from './setores.js';
import { formatarDuracao, formatarDuracaoCampo, formatarHora } from './tempo.js';

export const CRITERIOS = Object.freeze(['espalharFolgas', 'manterFolga', 'equilibrarAlmocos']);

const ehInteiro = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const ehListaDeDias = (v) => Array.isArray(v) && v.every((d) => DIAS.includes(d)) && new Set(v).size === v.length;

/**
 * @param {import('./tipos.js').Parametros} p
 * @returns {{valido: boolean, erros: {campo: string, mensagem: string}[]}}
 */
export function validarParametros(p) {
  const erros = [];
  const erro = (campo, mensagem) => erros.push({ campo, mensagem });

  if (!p || typeof p !== 'object') return { valido: false, erros: [{ campo: 'geral', mensagem: 'Parâmetros ausentes.' }] };

  // Formato (vale para o que vem da URL).
  const minutosDoDia = (campo, rotulo) => {
    if (!ehInteiro(p[campo], 0, 24 * 60 - 1)) erro(campo, `${rotulo}: informe um horário válido (ex.: 08:30).`);
  };
  const duracao = (campo, rotulo, max = 24 * 60) => {
    if (!ehInteiro(p[campo], 1, max)) erro(campo, `${rotulo}: informe uma duração válida (ex.: 1h36).`);
  };
  minutosDoDia('abertura', 'Abertura da loja');
  minutosDoDia('fechamento', 'Fechamento da loja');
  duracao('jornadaDiaria', 'Jornada diária');
  duracao('intervaloAlmoco', 'Intervalo de almoço');
  duracao('maxContinuo', 'Máx. horas seguidas sem intervalo');
  minutosDoDia('inicioPrimeiroBloco', 'Início do primeiro bloco');
  minutosDoDia('limiteSaidaAlmoco', 'Limite de saída para o almoço');
  if (!ehInteiro(p.diasTrabalhoPorSemana, 1, 7)) erro('diasTrabalhoPorSemana', 'Dias de trabalho por semana: informe de 1 a 7.');
  if (!ehListaDeDias(p.diasFuncionamento) || p.diasFuncionamento.length === 0) {
    erro('diasFuncionamento', 'Dias de funcionamento: escolha pelo menos um dia.');
  }
  if (!ehListaDeDias(p.diasSemFolga)) erro('diasSemFolga', 'Dias sem folga: lista inválida.');
  if (!ehInteiro(p.maxFolgasPorSetorDia, 1, 8)) erro('maxFolgasPorSetorDia', 'Máx. folgas por setor no dia: informe um número de 1 a 8.');
  if (!ehInteiro(p.minNoSetorAlmoco, 0, 8)) erro('minNoSetorAlmoco', 'Mínimo no setor durante o almoço: informe um número de 0 a 8.');
  if (!(p.diaLimiteFolgas === null || DIAS.includes(p.diaLimiteFolgas))) erro('diaLimiteFolgas', 'Dia com limite de folgas inválido.');
  if (!Array.isArray(p.ordemCriterios) || p.ordemCriterios.length !== CRITERIOS.length
    || !CRITERIOS.every((c) => p.ordemCriterios.includes(c))) {
    erro('ordemCriterios', 'Ordem dos critérios inválida.');
  }
  if (!p.cores || !ehInteiro(p.cores.vermelhoAte, 0, 8) || !ehInteiro(p.cores.amareloAte, 0, 8)
    || p.cores.amareloAte < p.cores.vermelhoAte) {
    erro('cores', 'Cores das contagens: o limite do amarelo deve ser maior ou igual ao do vermelho.');
  }
  if (!p.setores || typeof p.setores !== 'object') {
    erro('setores', 'Limites dos setores ausentes.');
  } else {
    for (const s of SETORES) {
      const lim = p.setores[s.id];
      const maxPossivel = s.id === 'gerencia' ? 2 : 30;
      if (!lim || !ehInteiro(lim.min, 1, maxPossivel) || !ehInteiro(lim.max, 1, maxPossivel)) {
        erro(`setores.${s.id}`, `${s.nome}: informe mínimo e máximo de 1 a ${maxPossivel}.`);
      } else if (lim.min > lim.max) {
        erro(`setores.${s.id}`, `${s.nome}: o mínimo (${lim.min}) é maior que o máximo (${lim.max}).`);
      }
    }
  }
  if (erros.length) return { valido: false, erros };

  // Regras do SPEC §6.
  const lojaAberta = p.fechamento - p.abertura;
  if (lojaAberta <= 0) {
    erro('fechamento', 'O fechamento precisa ser depois da abertura.');
  } else if (p.jornadaDiaria + p.intervaloAlmoco > lojaAberta) {
    erro('intervaloAlmoco',
      `Jornada de ${formatarDuracaoCampo(p.jornadaDiaria)} mais intervalo de ${formatarDuracaoCampo(p.intervaloAlmoco)} dá ${formatarDuracaoCampo(p.jornadaDiaria + p.intervaloAlmoco)}, mais que as ${formatarDuracao(lojaAberta)} da loja aberta. Ajuste antes de aplicar.`);
  }

  const blocos = calcularBlocos(p);
  if (blocos.length === 0) {
    erro('limiteSaidaAlmoco',
      `Nenhum bloco de almoço começa até o limite de saída (${formatarHora(p.limiteSaidaAlmoco)}). Ajuste o início do primeiro bloco ou o limite.`);
  } else if (erros.length === 0) {
    const turno = calcularTurno(p);
    for (const b of blocos) {
      const { manha, tarde } = trechosDeTrabalho(turno, b);
      if (manha < 0 || tarde < 0) {
        erro('inicioPrimeiroBloco', `O bloco de almoço das ${formatarHora(b.inicio)} fica fora do horário de trabalho. Ajuste antes de aplicar.`);
        break;
      }
      if (manha > p.maxContinuo) {
        erro('maxContinuo', `Com almoço às ${formatarHora(b.inicio)}, o trecho de trabalho da manhã seria de ${formatarDuracao(manha)}, mais que o máximo de ${formatarDuracao(p.maxContinuo)} seguidas. Ajuste antes de aplicar.`);
        break;
      }
      if (tarde > p.maxContinuo) {
        erro('maxContinuo', `Com almoço até as ${formatarHora(b.fim)}, o trecho de trabalho da tarde seria de ${formatarDuracao(tarde)}, mais que o máximo de ${formatarDuracao(p.maxContinuo)} seguidas. Ajuste antes de aplicar.`);
        break;
      }
    }
  }

  // A escala 5x2 precisa caber nos dias (semana normal e com domingo aberto).
  for (const comDomingo of [false, true]) {
    const abertos = ordenarDias(comDomingo ? [...p.diasFuncionamento, 'dom'] : p.diasFuncionamento);
    const elegiveis = abertos.filter((d) => !p.diasSemFolga.includes(d));
    const folgas = abertos.length - p.diasTrabalhoPorSemana;
    if (folgas < 0 || folgas > elegiveis.length) {
      erro('diasFuncionamento', `Com esses dias de funcionamento e dias sem folga, não dá para montar a escala de ${p.diasTrabalhoPorSemana} dias de trabalho${comDomingo ? ' na semana com domingo aberto' : ''}.`);
      break;
    }
  }

  return { valido: erros.length === 0, erros };
}

