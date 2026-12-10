/**
 * Avisos do resultado (R10, R11, R12, R5, R15). A escala é sempre gerada; o que não puder
 * ser cumprido vira aviso dizendo regra, setor, dia e horário (R12).
 */
import { DIAS, NOME_LONGO, juntarLista } from './dias.js';
import { SETORES, SETOR_POR_ID } from './setores.js';
import { formatarHora } from './tempo.js';

export const TEXTO_AVISO_DOMINGOS =
  'Confira se cada pessoa folgou em pelo menos um domingo nas últimas 3 semanas.';

/** "na segunda", "no sábado" */
export function naDia(dia) {
  return `${dia === 'sab' || dia === 'dom' ? 'no' : 'na'} ${NOME_LONGO[dia].toLowerCase()}`;
}

const nomeSetorComArtigo = (id) => `${SETOR_POR_ID[id].artigo} ${SETOR_POR_ID[id].nome}`;
const capitalizar = (t) => t.charAt(0).toUpperCase() + t.slice(1);

function detalheDescoberto(deFolga, noAlmoco) {
  const partes = [];
  if (deFolga.length) partes.push(`${juntarLista(deFolga)} de folga`);
  if (noAlmoco.length) partes.push(`${juntarLista(noAlmoco)} no almoço`);
  return partes.join(', ');
}

function mensagemDescoberto({ dias, setor, inicio, fim, presentes, minimo, deFolga, noAlmoco }) {
  const quando = `${capitalizar(juntarLista(dias.map((d) => NOME_LONGO[d].toLowerCase())))}, das ${formatarHora(inicio)} às ${formatarHora(fim)}`;
  const situacao = presentes === 0
    ? 'fica sem ninguém'
    : `fica com ${presentes} ${presentes === 1 ? 'pessoa' : 'pessoas'}, abaixo do mínimo de ${minimo}`;
  return `${quando}: ${nomeSetorComArtigo(setor)} ${situacao} (${detalheDescoberto(deFolga, noAlmoco)}).`;
}

function mensagemGerente(dias) {
  const quando = capitalizar(juntarLista(dias.map((d) => NOME_LONGO[d].toLowerCase())));
  return `Gerente de folga. ${quando} a loja fica sem gerente. Defina quem fica encarregado.`;
}

const ordemGravidade = { alerta: 0, atencao: 1 };
const ordemRegra = { R10: 0, R12: 1, R11: 2, R5: 3, R15: 4 };
const idxSetor = (id) => SETORES.findIndex((s) => s.id === id);

/**
 * Monta os avisos de uma escala gerada.
 * @param {import('./tipos.js').Escala} escala
 * @param {import('./tipos.js').Parametros} p
 * @param {{regra: string, setor: string}[]} [relaxamentos] Regras que a busca precisou relaxar.
 * @returns {import('./tipos.js').Aviso[]}
 */
export function montarAvisos(escala, p, relaxamentos = []) {
  const avisos = [];
  const minimo = p.minNoSetorAlmoco;

  for (const setor of escala.setores) {
    if (setor.pessoas.length === 0) continue;
    const capRegra = setor.id === 'gerencia' ? 1 : p.maxFolgasPorSetorDia;

    for (const dia of escala.diasAbertos) {
      const deFolga = setor.pessoas.filter((pe) => pe.folgas.includes(dia));
      const trabalham = setor.pessoas.filter((pe) => !pe.folgas.includes(dia));

      if (trabalham.length === 0) {
        if (setor.id === 'gerencia') {
          avisos.push({
            regra: 'R11', tipo: 'gerente-de-folga', gravidade: 'atencao', setor: setor.id, dia,
            deFolga: deFolga.map((pe) => pe.nome), noAlmoco: [],
            mensagem: mensagemGerente([dia]),
          });
        } else {
          avisos.push({
            regra: 'R12', tipo: 'setor-vazio', gravidade: 'alerta', setor: setor.id, dia,
            inicio: escala.turno.inicio, fim: escala.turno.fim,
            deFolga: deFolga.map((pe) => pe.nome), noAlmoco: [],
            mensagem: `${NOME_LONGO[dia]}: ${nomeSetorComArtigo(setor.id)} fica sem ninguém o dia todo (${detalheDescoberto(deFolga.map((pe) => pe.nome), [])}).`,
          });
        }
      } else {
        for (const bloco of escala.blocos) {
          const noAlmoco = trabalham.filter((pe) => pe.bloco === bloco.indice);
          const presentes = trabalham.length - noAlmoco.length;
          if (noAlmoco.length > 0 && presentes < minimo) {
            const dados = {
              dias: [dia], setor: setor.id, inicio: bloco.inicio, fim: bloco.fim, presentes, minimo,
              deFolga: deFolga.map((pe) => pe.nome), noAlmoco: noAlmoco.map((pe) => pe.nome),
            };
            avisos.push({
              regra: 'R10', tipo: 'setor-descoberto', gravidade: 'alerta', setor: setor.id, dia,
              inicio: bloco.inicio, fim: bloco.fim, presentes,
              deFolga: dados.deFolga, noAlmoco: dados.noAlmoco,
              mensagem: mensagemDescoberto(dados),
            });
          }
        }
      }

      if (deFolga.length > capRegra) {
        const n = setor.pessoas.length;
        avisos.push({
          regra: 'R5', tipo: 'folgas-no-mesmo-dia', gravidade: 'atencao', setor: setor.id, dia,
          deFolga: deFolga.map((pe) => pe.nome), noAlmoco: [],
          mensagem: `${SETOR_POR_ID[setor.id].nome}: ${deFolga.length} pessoas de folga ${naDia(dia)} (${juntarLista(deFolga.map((pe) => pe.nome))}). Com ${n} pessoas no setor, algum dia precisa ter mais de ${capRegra} ${capRegra === 1 ? 'folga' : 'folgas'}.`,
        });
      }
    }
  }

  for (const r of relaxamentos) {
    avisos.push({
      regra: 'R12', tipo: 'regra-relaxada', gravidade: 'alerta', setor: r.setor,
      deFolga: [], noAlmoco: [],
      mensagem: `${SETOR_POR_ID[r.setor].nome}: não foi possível cumprir a regra ${r.regra} nesta escala. Revise as folgas do setor.`,
    });
  }

  if (escala.domingoAberto) {
    avisos.push({
      regra: 'R15', tipo: 'domingos', gravidade: 'atencao', deFolga: [], noAlmoco: [],
      mensagem: TEXTO_AVISO_DOMINGOS,
    });
  }

  return avisos.sort((a, b) =>
    ordemGravidade[a.gravidade] - ordemGravidade[b.gravidade]
    || ordemRegra[a.regra] - ordemRegra[b.regra]
    || (a.dia ? DIAS.indexOf(a.dia) : 9) - (b.dia ? DIAS.indexOf(b.dia) : 9)
    || (a.setor ? idxSetor(a.setor) : 9) - (b.setor ? idxSetor(b.setor) : 9)
    || (a.inicio ?? 0) - (b.inicio ?? 0));
}

/**
 * Junta avisos repetidos em vários dias para a tela (ex.: Gerência com 1 pessoa fica
 * descoberta no almoço todos os dias). Cada grupo mantém setor, dias e horário.
 * @param {import('./tipos.js').Aviso[]} avisos
 * @param {import('./tipos.js').Parametros} p
 * @returns {(import('./tipos.js').Aviso & {dias: string[]})[]}
 */
export function agruparAvisos(avisos, p) {
  const grupos = [];
  const porChave = new Map();
  for (const a of avisos) {
    let chave = null;
    if (a.regra === 'R10') {
      chave = ['R10', a.setor, a.inicio, a.fim, a.presentes, a.deFolga.join('|'), a.noAlmoco.join('|')].join('#');
    } else if (a.regra === 'R11') {
      chave = ['R11', a.setor].join('#');
    }
    if (chave && porChave.has(chave)) {
      porChave.get(chave).dias.push(a.dia);
      continue;
    }
    const g = { ...a, dias: a.dia ? [a.dia] : [] };
    if (chave) porChave.set(chave, g);
    grupos.push(g);
  }
  for (const g of grupos) {
    if (g.dias.length < 2) continue;
    if (g.regra === 'R10') {
      g.mensagem = mensagemDescoberto({ ...g, minimo: p.minNoSetorAlmoco });
    } else if (g.regra === 'R11') {
      g.mensagem = mensagemGerente(g.dias);
    }
  }
  return grupos;
}
