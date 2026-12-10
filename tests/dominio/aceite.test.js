/**
 * Testes de aceite do domínio: um teste (ou it.each) para cada cenário de docs/aceite.feature.
 * O nome de cada teste cita a regra do SPEC.
 *
 * Cenários de UI (grade, legenda, imagem) são verificados no nível do domínio, pelos dados que a
 * UI mostra: diasAbertos (colunas da grade), folgaMovida/estadoCelula ("Folga*"), avisos, texto do
 * WhatsApp, nome do arquivo da imagem e código dos parâmetros. Largura de 1080 px, legenda e
 * ausência do painel no build de produção ficam para os testes de UI/E2E.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CODIGO_PARAMETROS_PADRAO, PARAMETROS_PADRAO } from '../../src/config/parametrosPadrao.js';
import { TEXTO_AVISO_DOMINGOS } from '../../src/dominio/avisos.js';
import { trechosDeTrabalho } from '../../src/dominio/blocos.js';
import { DIAS, NOME_LONGO } from '../../src/dominio/dias.js';
import { gerarEscala } from '../../src/dominio/gerarEscala.js';
import {
  codificarParametros,
  codigoParametros,
  decodificarParametros,
  lerParametrosDaUrl,
  urlComParametros,
} from '../../src/dominio/parametrosUrl.js';
import { estadoCelula, folgasPorDia, linhaDoTempo, trabalhaNoDia } from '../../src/dominio/resumo.js';
import { TITULO_DOMINGO_ABERTO, gerarTextoWhatsApp, nomeArquivoImagem } from '../../src/dominio/textoWhatsApp.js';
import { formatarFaixa, formatarHora } from '../../src/dominio/tempo.js';
import { validarEquipe } from '../../src/dominio/validarEquipe.js';
import { validarParametros } from '../../src/dominio/validarParametros.js';
import { EQUIPE_DESIGN, equipe, nomes } from '../apoio/equipes.js';

const P = PARAMETROS_PADRAO;
const DIAS_UTEIS = ['seg', 'ter', 'qua', 'qui', 'sex'];
const DIAS_FOLGA_DOMINGO_ABERTO = ['seg', 'ter', 'qua', 'qui', 'sex', 'dom'];
const LIMITE_14H00 = Object.freeze({ ...P, limiteSaidaAlmoco: 14 * 60 });
const MENSAGEM_DOMINGOS = 'Confira se cada pessoa folgou em pelo menos um domingo nas últimas 3 semanas.';
const URL_HOMOLOGACAO = 'https://escala-5x2-homolog.vercel.app/';

// ---------------------------------------------------------------------------------------------
// Apoio
// ---------------------------------------------------------------------------------------------

const memo = new Map();
/**
 * gerarEscala com cache: o cálculo é puro, o cache só evita refazer a mesma conta em vários
 * cenários. Os testes de determinismo chamam gerarEscala direto, sem cache.
 */
function gerar(eq, { domingoAberto = false, parametros = P } = {}) {
  const chave = JSON.stringify([eq, parametros, domingoAberto]);
  if (!memo.has(chave)) memo.set(chave, gerarEscala(eq, parametros, { domingoAberto }));
  return memo.get(chave);
}

const pessoasDa = (escala) => escala.setores.flatMap((s) => s.pessoas);
const setorDa = (escala, id) => escala.setores.find((s) => s.id === id);
const folgasNoDia = (setor, dia) => setor.pessoas.filter((pe) => pe.folgas.includes(dia)).length;
/** Dias trabalhados na semana inteira (domingo fechado conta como folga). */
const diasTrabalhados = (escala, pe) => DIAS.filter((d) => trabalhaNoDia(escala, pe, d)).length;
const faixasDoSetor = (escala, dia, id) => linhaDoTempo(escala, dia).setores.find((s) => s.id === id).faixas;
const nomesDigitados = (eq) =>
  [...eq.moda, ...eq.eletro, ...eq.crediario, eq.gerente, eq.gerenteAdministrativo].filter(Boolean);

/** Congela o objeto inteiro: se o cálculo tentar alterar a entrada, o teste quebra (módulos ES são strict). */
function congelar(obj) {
  if (obj && typeof obj === 'object') {
    Object.values(obj).forEach(congelar);
    Object.freeze(obj);
  }
  return obj;
}

/**
 * Amostra determinística de equipes válidas ("qualquer equipe válida"): cada tamanho de 2 a 8
 * aparece em todos os setores, com e sem gerente administrativo, mais a equipe do design e os
 * extremos (mínima e máxima).
 */
const TAMANHOS = [2, 3, 4, 5, 6, 7, 8];
const rotulo = (t) => `Moda ${t.moda}, Eletro ${t.eletro}, Crediário ${t.crediario}, Gerência ${t.adm ? 2 : 1}`;
const TAMANHOS_AMOSTRA = [
  ...TAMANHOS.map((n, i) => ({ moda: n, eletro: TAMANHOS[(i + 2) % 7], crediario: TAMANHOS[(i + 4) % 7], adm: i % 2 === 0 })),
  ...TAMANHOS.map((n, i) => ({ moda: TAMANHOS[(i + 5) % 7], eletro: n, crediario: TAMANHOS[(i + 3) % 7], adm: i % 2 === 1 })),
  { moda: 2, eletro: 2, crediario: 2, adm: false },
  { moda: 8, eletro: 8, crediario: 8, adm: true },
];
const AMOSTRA = [
  { nome: 'equipe do design', equipe: EQUIPE_DESIGN },
  ...TAMANHOS_AMOSTRA.map((t) => ({ nome: rotulo(t), equipe: equipe(t) })),
];
const AMOSTRA_COM_ADM = AMOSTRA.filter((c) => c.equipe.gerenteAdministrativo);
const MODOS = [
  { modo: 'semana normal', domingoAberto: false },
  { modo: 'domingo aberto', domingoAberto: true },
];
const AMOSTRA_NOS_DOIS_MODOS = MODOS.flatMap((m) => AMOSTRA.map((c) => ({ ...c, ...m })));

/** Equipe válida aleatória (fast-check): setores de 2 a 8 pessoas, Gerência com 1 ou 2. */
const arbEquipe = fc
  .record({
    moda: fc.integer({ min: 2, max: 8 }),
    eletro: fc.integer({ min: 2, max: 8 }),
    crediario: fc.integer({ min: 2, max: 8 }),
    adm: fc.boolean(),
  })
  .map((t) => equipe(t));

/**
 * Regras que valem para toda escala gerada (R1/R13, R2, R5, R6, R7, R8, R9, R10/R11 → avisos, R14).
 * Usada na amostra aleatória dos cenários "qualquer equipe válida".
 */
function verificarRegrasDaSemana(escala, avisos, domingoAberto) {
  const elegiveis = domingoAberto ? DIAS_FOLGA_DOMINGO_ABERTO : DIAS_UTEIS;
  const folgasPorPessoa = domingoAberto ? 2 : 1;
  expect(escala.diasElegiveis).toEqual(elegiveis);
  for (const s of escala.setores) {
    for (const pe of s.pessoas) {
      expect(diasTrabalhados(escala, pe)).toBe(5); // R1/R13
      expect(new Set(pe.folgas).size).toBe(folgasPorPessoa); // R1/R13
      for (const d of pe.folgas) expect(elegiveis).toContain(d); // R2: nunca no sábado
      const bloco = escala.blocos[pe.bloco]; // R7/R8: um bloco fixo por pessoa
      expect(bloco).toBeDefined();
      const { manha, tarde } = trechosDeTrabalho(escala.turno, bloco); // R9
      expect(manha).toBeLessThanOrEqual(P.maxContinuo);
      expect(tarde).toBeLessThanOrEqual(P.maxContinuo);
    }
    if (s.pessoas.length === 0) continue;
    const porDia = elegiveis.map((d) => folgasNoDia(s, d));
    const minimoPossivel = Math.max(
      P.maxFolgasPorSetorDia,
      Math.ceil((s.pessoas.length * folgasPorPessoa) / elegiveis.length),
    );
    expect(Math.max(...porDia)).toBeLessThanOrEqual(minimoPossivel); // R5
    const outros = elegiveis.filter((d) => d !== 'sex').map((d) => folgasNoDia(s, d));
    expect(folgasNoDia(s, 'sex')).toBeLessThanOrEqual(Math.min(...outros)); // R14
  }
  const [gerente, adm] = setorDa(escala, 'gerencia').pessoas;
  if (adm) expect(gerente.folgas.filter((d) => adm.folgas.includes(d))).toEqual([]); // R6
  for (const s of escala.setores) {
    for (const dia of escala.diasAbertos) {
      const trabalham = s.pessoas.filter((pe) => !pe.folgas.includes(dia)).length;
      for (const f of faixasDoSetor(escala, dia, s.id)) {
        if (f.contagem >= P.minNoSetorAlmoco) continue;
        expect(trabalham).toBeLessThanOrEqual(1); // R10: com 2+ pessoas no dia, o setor nunca fica descoberto
        const avisado = avisos.some(
          (a) => a.setor === s.id && a.dia === dia
            && (a.regra === 'R11' || a.regra === 'R12' || (a.regra === 'R10' && a.inicio <= f.inicio && f.fim <= a.fim)),
        );
        expect(avisado).toBe(true); // R12: todo descumprimento aparece nos avisos
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Cenários
// ---------------------------------------------------------------------------------------------

describe('Aceite: Sugestão de escala 5x2 (docs/aceite.feature)', () => {
  describe('R1: cada pessoa folga domingo e mais 1 dia útil', () => {
    it.each(AMOSTRA)('R1: $nome — trabalha exatamente 5 dias, folga no domingo e em exatamente 1 dia de segunda a sexta', ({ equipe: eq }) => {
      const { escala } = gerar(eq);
      expect(escala.domingoAberto).toBe(false);
      expect(escala.diasAbertos).not.toContain('dom'); // domingo: loja fechada = folga de todos
      expect(pessoasDa(escala).map((pe) => pe.nome)).toEqual(nomesDigitados(eq));
      for (const pe of pessoasDa(escala)) {
        expect(diasTrabalhados(escala, pe)).toBe(5);
        expect(trabalhaNoDia(escala, pe, 'dom')).toBe(false);
        expect(pe.folgas).toHaveLength(1);
        expect(DIAS_UTEIS).toContain(pe.folgas[0]);
      }
    });
  });

  describe('R2: sábado ninguém folga', () => {
    it.each(AMOSTRA)('R2: $nome — nenhuma pessoa tem folga no sábado', ({ equipe: eq }) => {
      const { escala } = gerar(eq);
      expect(escala.diasAbertos).toContain('sab');
      expect(escala.diasElegiveis).not.toContain('sab');
      for (const pe of pessoasDa(escala)) {
        expect(pe.folgas).not.toContain('sab');
        expect(trabalhaNoDia(escala, pe, 'sab')).toBe(true);
      }
    });
  });

  describe('R5 + critério 1: no máximo 1 folga por setor em cada dia', () => {
    it.each([
      { n: 2, max: 1 },
      { n: 3, max: 1 },
      { n: 5, max: 1 },
      { n: 6, max: 2 },
      { n: 8, max: 2 },
    ])('R5 + critério 1: Moda com $n pessoas → nenhum dia tem mais de $max folgas na Moda', ({ n, max }) => {
      const { escala, avisos } = gerar(equipe({ moda: n }));
      const moda = setorDa(escala, 'moda');
      expect(moda.pessoas).toHaveLength(n);
      const porDia = escala.diasAbertos.map((d) => folgasNoDia(moda, d));
      expect(Math.max(...porDia)).toBeLessThanOrEqual(max);
      expect(porDia.reduce((a, b) => a + b, 0)).toBe(n);
      // R12: dia com mais folgas que o parâmetro (só quando o setor tem mais folgas que dias) vira aviso R5.
      escala.diasAbertos.forEach((dia, i) => {
        const avisado = avisos.some((a) => a.regra === 'R5' && a.setor === 'moda' && a.dia === dia);
        expect(avisado).toBe(porDia[i] > P.maxFolgasPorSetorDia);
      });
    });
  });

  describe('R14: sexta (dia a evitar)', () => {
    it('R14: setor de 4 pessoas não usa a sexta — folgas do Eletro em 4 dias diferentes de segunda a quinta', () => {
      const { escala } = gerar(equipe({ eletro: 4 }));
      const eletro = setorDa(escala, 'eletro');
      const dias = eletro.pessoas.flatMap((pe) => pe.folgas);
      expect(dias).toHaveLength(4);
      expect([...new Set(dias)].sort()).toEqual(['qua', 'qui', 'seg', 'ter']);
      expect(folgasNoDia(eletro, 'sex')).toBe(0);
    });

    it('R14 + critério 1: setor de 5 pessoas usa a sexta em vez de juntar folgas — cada pessoa da Moda num dia diferente de segunda a sexta', () => {
      const { escala } = gerar(equipe({ moda: 5 }));
      const dias = setorDa(escala, 'moda').pessoas.flatMap((pe) => pe.folgas);
      expect(dias).toHaveLength(5);
      expect(new Set(dias)).toEqual(new Set(DIAS_UTEIS));
    });

    it('R14: setor de 6 pessoas nunca dobra folga na sexta — exatamente um dia com 2 folgas na Moda, e não é a sexta', () => {
      const { escala } = gerar(equipe({ moda: 6 }));
      const moda = setorDa(escala, 'moda');
      const comDuas = DIAS_UTEIS.filter((d) => folgasNoDia(moda, d) === 2);
      expect(comDuas).toHaveLength(1);
      expect(comDuas[0]).not.toBe('sex');
      expect(DIAS_UTEIS.map((d) => folgasNoDia(moda, d)).sort()).toEqual([1, 1, 1, 1, 2]);
    });

    it.each(AMOSTRA_NOS_DOIS_MODOS)('R14: $nome ($modo) — em cada setor, a sexta tem no máximo o menor número de folgas dos outros dias em que se pode folgar', ({ equipe: eq, domingoAberto }) => {
      const { escala, avisos } = gerar(eq, { domingoAberto });
      for (const s of escala.setores) {
        if (s.pessoas.length === 0) continue;
        const outros = escala.diasElegiveis.filter((d) => d !== 'sex').map((d) => folgasNoDia(s, d));
        expect(folgasNoDia(s, 'sex')).toBeLessThanOrEqual(Math.min(...outros));
      }
      // A busca não precisou relaxar a R14 (seria um aviso R12 "regra-relaxada").
      expect(avisos.filter((a) => a.tipo === 'regra-relaxada')).toEqual([]);
    });
  });

  describe('R13: semana com domingo aberto', () => {
    it.each(AMOSTRA)('R13: $nome — a grade tem a coluna domingo e cada pessoa trabalha 5 dias e folga exatamente 2 entre segunda e domingo, nunca no sábado', ({ equipe: eq }) => {
      const { escala } = gerar(eq, { domingoAberto: true });
      expect(escala.domingoAberto).toBe(true);
      expect(escala.diasAbertos).toEqual(DIAS); // colunas da grade: Seg–Dom
      expect(escala.diasElegiveis).toEqual(DIAS_FOLGA_DOMINGO_ABERTO);
      for (const pe of pessoasDa(escala)) {
        expect(estadoCelula(escala, pe, 'dom')).not.toBe('fechado');
        expect(diasTrabalhados(escala, pe)).toBe(5);
        expect(pe.folgas).toHaveLength(2);
        expect(new Set(pe.folgas).size).toBe(2);
        for (const d of pe.folgas) expect(DIAS_FOLGA_DOMINGO_ABERTO).toContain(d);
        expect(pe.folgas).not.toContain('sab');
      }
    });

    it.each([
      { nome: 'Crediário com 2 pessoas', equipe: equipe({ crediario: 2 }) },
      { nome: 'equipe do design (Gabi e Hugo)', equipe: EQUIPE_DESIGN },
      { nome: 'equipe mínima', equipe: equipe({ moda: 2, eletro: 2, crediario: 2, adm: false }) },
    ])('R13 + R5: domingo aberto respeita a cobertura — $nome: no domingo pelo menos 1 pessoa do Crediário trabalha e as folgas do Crediário ficam em 4 dias diferentes', ({ equipe: eq }) => {
      const { escala } = gerar(eq, { domingoAberto: true });
      const cred = setorDa(escala, 'crediario');
      expect(cred.pessoas).toHaveLength(2);
      expect(cred.pessoas.filter((pe) => trabalhaNoDia(escala, pe, 'dom')).length).toBeGreaterThanOrEqual(1);
      const dias = cred.pessoas.flatMap((pe) => pe.folgas);
      expect(dias).toHaveLength(4);
      expect(new Set(dias).size).toBe(4);
      for (const dia of escala.diasAbertos) expect(folgasNoDia(cred, dia)).toBeLessThanOrEqual(1);
    });

    it.each(AMOSTRA)('R13 (§7): $nome — a folga que foi do domingo para outro dia fica marcada como "Folga*" (folgaMovida)', ({ equipe: eq }) => {
      const { escala } = gerar(eq, { domingoAberto: true });
      let movidas = 0;
      for (const pe of pessoasDa(escala)) {
        const segunda = pe.folgas.find((d) => d !== pe.folgaHabitual);
        expect(estadoCelula(escala, pe, pe.folgaHabitual)).toBe('folga');
        if (segunda === 'dom') {
          expect(pe.folgaMovida).toBeNull();
          expect(estadoCelula(escala, pe, 'dom')).toBe('folga');
        } else {
          movidas += 1;
          expect(pe.folgaMovida).toBe(segunda);
          expect(estadoCelula(escala, pe, segunda)).toBe('folga-movida'); // "Folga*" com borda tracejada
          expect(estadoCelula(escala, pe, 'dom')).toBe('trabalho');
        }
      }
      // Se o domingo comporta só parte das folgas, alguém precisa mover a folga para outro dia.
      expect(movidas).toBeGreaterThan(0);
      // Os cartões "Por dia" marcam a mesma folga.
      const marcadas = folgasPorDia(escala).flatMap((c) => c.folgas.filter((f) => f.movida).map((f) => `${f.nome}@${c.dia}`));
      const esperadas = pessoasDa(escala).filter((pe) => pe.folgaMovida).map((pe) => `${pe.nome}@${pe.folgaMovida}`);
      expect(marcadas.sort()).toEqual(esperadas.sort());
      // Na semana normal nenhuma folga é marcada como movida.
      for (const pe of pessoasDa(gerar(eq).escala)) expect(pe.folgaMovida).toBeNull();
    });

    it('R13: o padrão é a loja fechada no domingo — sem opção, a escala é da "Semana normal" e a de domingo aberto sai da mesma equipe', () => {
      const eq = EQUIPE_DESIGN;
      const padrao = gerarEscala(eq);
      expect(padrao).toEqual(gerarEscala(eq, P, { domingoAberto: false }));
      expect(padrao.escala.domingoAberto).toBe(false);
      expect(padrao.escala.diasAbertos).toEqual(['seg', 'ter', 'qua', 'qui', 'sex', 'sab']);
      for (const pe of pessoasDa(padrao.escala)) expect(estadoCelula(padrao.escala, pe, 'dom')).toBe('fechado');
      // A opção "Calcular com loja aberta no domingo" usa a mesma equipe, sem nada novo.
      const comDomingo = gerarEscala(eq, P, { domingoAberto: true });
      expect(comDomingo.escala.domingoAberto).toBe(true);
      expect(pessoasDa(comDomingo.escala).map((pe) => pe.nome)).toEqual(pessoasDa(padrao.escala).map((pe) => pe.nome));
    });

    it.each(AMOSTRA)('R13 + critério 2: $nome — domingo aberto mantém a folga de sempre e só a segunda folga muda de dia', ({ equipe: eq }) => {
      const normal = gerar(eq).escala;
      const domingo = gerar(eq, { domingoAberto: true }).escala;
      domingo.setores.forEach((s, k) => {
        s.pessoas.forEach((pe, i) => {
          const habitual = normal.setores[k].pessoas[i];
          expect(pe.nome).toBe(habitual.nome);
          expect(pe.folgaHabitual).toBe(habitual.folgas[0]);
          expect(pe.folgas).toContain(habitual.folgas[0]);
          const segunda = pe.folgas.filter((d) => d !== habitual.folgas[0]);
          expect(segunda).toHaveLength(1);
          expect(pe.folgaMovida).toBe(segunda[0] === 'dom' ? null : segunda[0]);
        });
      });
    });

    it.each(AMOSTRA)('R5 + R13: $nome — domingo aberto continua espalhando as folgas (o mínimo possível no mesmo dia)', ({ equipe: eq }) => {
      const { escala } = gerar(eq, { domingoAberto: true });
      for (const s of escala.setores) {
        const n = s.pessoas.length;
        const porDia = DIAS_FOLGA_DOMINGO_ABERTO.map((d) => folgasNoDia(s, d)).sort((a, b) => b - a);
        // 2n folgas em 6 dias, o mais espalhado possível (ex.: 8 pessoas → 3,3,3,3,2,2).
        const q = Math.floor((2 * n) / 6);
        const r = (2 * n) % 6;
        const ideal = DIAS_FOLGA_DOMINGO_ABERTO.map((_, i) => (i < r ? q + 1 : q));
        expect(porDia).toEqual(ideal);
      }
    });
  });

  describe('R13: alternar entre as duas escalas', () => {
    it('R13: alternar normal → domingo aberto → normal não exige preencher de novo e devolve a mesma escala normal', () => {
      const eq = congelar(structuredClone(EQUIPE_DESIGN)); // qualquer escrita na entrada quebraria o teste
      const primeira = gerarEscala(eq, P);
      const domingo = gerarEscala(eq, P, { domingoAberto: true });
      const deNovo = gerarEscala(eq, P);
      expect(domingo.escala.diasAbertos).toContain('dom');
      expect(deNovo).toEqual(primeira);
      expect(eq).toEqual(EQUIPE_DESIGN); // a equipe preenchida continua igual
    });
  });

  describe('R15: aviso dos 3 domingos', () => {
    it('R15: domingo aberto mostra o aviso "Confira se cada pessoa folgou em pelo menos um domingo nas últimas 3 semanas."', () => {
      expect(TEXTO_AVISO_DOMINGOS).toBe(MENSAGEM_DOMINGOS);
      const { avisos } = gerar(EQUIPE_DESIGN, { domingoAberto: true });
      const r15 = avisos.filter((a) => a.regra === 'R15');
      expect(r15).toHaveLength(1);
      expect(r15[0].mensagem).toBe(MENSAGEM_DOMINGOS);
      expect(gerar(EQUIPE_DESIGN).avisos.some((a) => a.regra === 'R15')).toBe(false);
    });
  });

  describe('§7: imagem e texto identificam a semana com domingo', () => {
    it('§7: no domingo aberto, o texto, o título da imagem e o nome do arquivo trazem "Semana com domingo aberto"', () => {
      const filial = EQUIPE_DESIGN.filial;
      const domingo = gerar(EQUIPE_DESIGN, { domingoAberto: true }).escala;
      const texto = gerarTextoWhatsApp(domingo, filial);
      expect(texto).toContain('Semana com domingo aberto');
      expect(texto.split('\n')).toContain('*Semana com domingo aberto*');
      expect(TITULO_DOMINGO_ABERTO).toBe('Semana com domingo aberto'); // título usado na imagem
      expect(nomeArquivoImagem(filial, domingo.domingoAberto)).toContain('semana-com-domingo-aberto');
      // A escala habitual não pode ser confundida com a de domingo aberto.
      const normal = gerar(EQUIPE_DESIGN).escala;
      expect(gerarTextoWhatsApp(normal, filial)).not.toContain('domingo aberto');
      expect(nomeArquivoImagem(filial, normal.domingoAberto)).not.toContain('domingo');
    });
  });

  describe('R6: gerentes não folgam no mesmo dia', () => {
    it.each(AMOSTRA_COM_ADM)('R6: $nome — a folga do gerente é diferente da folga do administrativo (semana normal e domingo aberto)', ({ equipe: eq }) => {
      for (const domingoAberto of [false, true]) {
        const [gerente, adm] = setorDa(gerar(eq, { domingoAberto }).escala, 'gerencia').pessoas;
        expect(gerente.nome).toBe(eq.gerente);
        expect(adm.nome).toBe(eq.gerenteAdministrativo);
        expect(gerente.folgas.filter((d) => adm.folgas.includes(d))).toEqual([]);
      }
    });
  });

  describe('R11: Gerência com 1 pessoa', () => {
    it('R11: Gerência só com o gerente — a escala é gerada e aparece o aviso "Gerente de folga" no dia da folga do gerente', () => {
      const { escala, avisos } = gerar(equipe({ adm: false }));
      const gerencia = setorDa(escala, 'gerencia');
      expect(gerencia.pessoas).toHaveLength(1);
      const [folga] = gerencia.pessoas[0].folgas;
      const r11 = avisos.filter((a) => a.regra === 'R11');
      expect(r11).toHaveLength(1);
      expect(r11[0]).toMatchObject({ setor: 'gerencia', dia: folga });
      expect(r11[0].mensagem).toContain('Gerente de folga.');
      expect(r11[0].mensagem).toContain(NOME_LONGO[folga]);
      expect(r11[0].mensagem).toContain('Defina quem fica encarregado.');
    });

    it('R11 + R13: no domingo aberto, o aviso aparece nos 2 dias de folga do gerente', () => {
      const { escala, avisos } = gerar(equipe({ adm: false }), { domingoAberto: true });
      const [gerente] = setorDa(escala, 'gerencia').pessoas;
      const dias = avisos.filter((a) => a.regra === 'R11').map((a) => a.dia);
      expect(dias.sort()).toEqual([...gerente.folgas].sort());
    });
  });

  describe('R7 + R8: blocos de almoço', () => {
    it('R7 + R8: limite 14:12 → blocos 11h00–12h36, 12h36–14h12 e 14h12–15h48, e cada pessoa tem o mesmo bloco em todos os dias', () => {
      const { escala } = gerar(EQUIPE_DESIGN);
      expect(P.limiteSaidaAlmoco).toBe(14 * 60 + 12);
      expect(escala.blocos.map((b) => formatarFaixa(b.inicio, b.fim))).toEqual(['11h00–12h36', '12h36–14h12', '14h12–15h48']);
      for (const pe of pessoasDa(escala)) {
        expect(Number.isInteger(pe.bloco)).toBe(true);
        expect(escala.blocos[pe.bloco]).toBeDefined();
      }
      // R8: na linha do tempo de cada dia, o almoço de cada pessoa é sempre o mesmo.
      const almocos = escala.diasAbertos.map((dia) =>
        linhaDoTempo(escala, dia).setores.flatMap((s) => s.pessoas.map((pe) => `${pe.nome} ${formatarFaixa(pe.almoco.inicio, pe.almoco.fim)}`)));
      for (const doDia of almocos) expect(doDia).toEqual(almocos[0]);
    });

    it('R7: limite às 14:00 (parâmetro) deixa só os blocos 11h00–12h36 e 12h36–14h12', () => {
      expect(validarParametros(LIMITE_14H00).valido).toBe(true);
      const { escala } = gerar(EQUIPE_DESIGN, { parametros: LIMITE_14H00 });
      expect(escala.blocos.map((b) => formatarFaixa(b.inicio, b.fim))).toEqual(['11h00–12h36', '12h36–14h12']);
      for (const pe of pessoasDa(escala)) expect([0, 1]).toContain(pe.bloco);
    });
  });

  describe('R9: trabalho contínuo', () => {
    it.each(AMOSTRA_NOS_DOIS_MODOS)('R9: $nome ($modo) — ninguém trabalha mais de 6h seguidas sem intervalo', ({ equipe: eq, domingoAberto }) => {
      const { escala } = gerar(eq, { domingoAberto });
      expect(formatarFaixa(escala.turno.inicio, escala.turno.fim)).toBe('08h30–18h30'); // R3
      for (const pe of pessoasDa(escala)) {
        const { manha, tarde } = trechosDeTrabalho(escala.turno, escala.blocos[pe.bloco]);
        expect(manha).toBeGreaterThan(0);
        expect(tarde).toBeGreaterThan(0);
        expect(manha).toBeLessThanOrEqual(6 * 60);
        expect(tarde).toBeLessThanOrEqual(6 * 60);
      }
    });
  });

  describe('R10 + R12: cobertura no almoço', () => {
    it.each([
      { nome: 'Crediário com 2 pessoas', equipe: equipe({ crediario: 2 }) },
      { nome: 'equipe do design (Gabi e Hugo)', equipe: EQUIPE_DESIGN },
    ])('R10 + R12: $nome — no dia da folga de uma, o Crediário fica sem ninguém no almoço de quem trabalha, com aviso de setor, dia e horário', ({ equipe: eq }) => {
      const { escala, avisos } = gerar(eq);
      const cred = setorDa(escala, 'crediario');
      expect(cred.pessoas).toHaveLength(2);
      cred.pessoas.forEach((deFolga, i) => {
        const quemTrabalha = cred.pessoas[1 - i];
        const [dia] = deFolga.folgas; // o dia em que uma delas folga (ex.: quarta)
        expect(quemTrabalha.folgas).not.toContain(dia);
        const bloco = escala.blocos[quemTrabalha.bloco];
        // Na linha do tempo do dia, o Crediário fica com 0 pessoas durante o almoço de quem trabalha.
        const faixa = faixasDoSetor(escala, dia, 'crediario').find((f) => f.inicio === bloco.inicio && f.fim === bloco.fim);
        expect(faixa.contagem).toBe(0);
        // E aparece o aviso com setor, dia e horário.
        const doDia = avisos.filter((a) => a.regra === 'R10' && a.setor === 'crediario' && a.dia === dia);
        expect(doDia).toHaveLength(1);
        expect(doDia[0]).toMatchObject({
          inicio: bloco.inicio,
          fim: bloco.fim,
          deFolga: [deFolga.nome],
          noAlmoco: [quemTrabalha.nome],
        });
        expect(doDia[0].mensagem).toBe(
          `${NOME_LONGO[dia]}, das ${formatarHora(bloco.inicio)} às ${formatarHora(bloco.fim)}: o Crediário fica sem ninguém (${deFolga.nome} de folga, ${quemTrabalha.nome} no almoço).`,
        );
      });
    });

    it('R10 + R12: limite 14:00 e Moda com 3 pessoas — em pelo menos um dia a Moda fica sem ninguém num bloco de almoço, e esse dia aparece nos avisos', () => {
      const { escala, avisos } = gerar(equipe({ moda: 3 }), { parametros: LIMITE_14H00 });
      const descobertos = escala.diasAbertos.flatMap((dia) =>
        faixasDoSetor(escala, dia, 'moda').filter((f) => f.contagem === 0).map((f) => ({ dia, ...f })));
      expect(descobertos.length).toBeGreaterThanOrEqual(1);
      for (const d of descobertos) {
        const aviso = avisos.find((a) => a.regra === 'R10' && a.setor === 'moda' && a.dia === d.dia && a.inicio === d.inicio && a.fim === d.fim);
        expect(aviso).toBeDefined();
        expect(aviso.mensagem).toContain(`${NOME_LONGO[d.dia]}, das ${formatarHora(d.inicio)} às ${formatarHora(d.fim)}: a Moda fica sem ninguém`);
      }
    });

    it('R10: limite 14:12 e Moda com 3 pessoas — em todo horário de todos os dias há pelo menos 1 pessoa da Moda na loja', () => {
      const { escala, avisos } = gerar(equipe({ moda: 3 }));
      for (const dia of escala.diasAbertos) {
        for (const f of faixasDoSetor(escala, dia, 'moda')) expect(f.contagem).toBeGreaterThanOrEqual(1);
      }
      expect(avisos.filter((a) => a.setor === 'moda')).toEqual([]);
    });

    it('R10: Moda com 4 pessoas — em todo horário de todos os dias há pelo menos 1 pessoa da Moda na loja', () => {
      const { escala, avisos } = gerar(equipe({ moda: 4 }));
      for (const dia of escala.diasAbertos) {
        for (const f of faixasDoSetor(escala, dia, 'moda')) expect(f.contagem).toBeGreaterThanOrEqual(1);
      }
      expect(avisos.filter((a) => a.setor === 'moda')).toEqual([]);
    });

    it.each(AMOSTRA_NOS_DOIS_MODOS)('R10: $nome ($modo) — todo setor com 2 ou mais pessoas no dia tem alguém na loja em todos os horários', ({ equipe: eq, domingoAberto }) => {
      const { escala } = gerar(eq, { domingoAberto });
      for (const s of escala.setores) {
        for (const dia of escala.diasAbertos) {
          const trabalham = s.pessoas.filter((pe) => !pe.folgas.includes(dia)).length;
          if (trabalham < 2) continue;
          for (const f of faixasDoSetor(escala, dia, s.id)) expect(f.contagem).toBeGreaterThanOrEqual(P.minNoSetorAlmoco);
        }
      }
    });
  });

  describe('Qualquer equipe válida: amostra aleatória (fast-check)', () => {
    it('R1, R2, R5, R6, R7, R8, R9, R10/R11 → avisos, R14: valem para equipes aleatórias na semana normal', () => {
      fc.assert(
        fc.property(arbEquipe, (eq) => {
          const { escala, avisos } = gerarEscala(eq, P);
          verificarRegrasDaSemana(escala, avisos, false);
        }),
        { numRuns: 15 },
      );
    });

    it('R13, R2, R5, R6, R7, R8, R9, R10/R11 → avisos, R14, R15: valem para equipes aleatórias no domingo aberto', () => {
      fc.assert(
        fc.property(arbEquipe, (eq) => {
          const { escala, avisos } = gerarEscala(eq, P, { domingoAberto: true });
          verificarRegrasDaSemana(escala, avisos, true);
          expect(avisos.filter((a) => a.regra === 'R15')).toHaveLength(1);
        }),
        { numRuns: 6 },
      );
    });
  });

  describe('Determinismo', () => {
    it.each([
      { nome: 'equipe do design', equipe: EQUIPE_DESIGN, domingoAberto: false },
      { nome: 'equipe do design', equipe: EQUIPE_DESIGN, domingoAberto: true },
      { nome: 'Moda 5, Eletro 6, Crediário 7, Gerência 1', equipe: equipe({ moda: 5, eletro: 6, crediario: 7, adm: false }), domingoAberto: false },
      { nome: 'Moda 8, Eletro 8, Crediário 8, Gerência 2', equipe: equipe({ moda: 8, eletro: 8, crediario: 8 }), domingoAberto: true },
    ])('Determinismo: $nome (domingo aberto: $domingoAberto) — mesma entrada gerada duas vezes dá escala e avisos idênticos', ({ equipe: eq, domingoAberto }) => {
      const a = gerarEscala(eq, P, { domingoAberto });
      const b = gerarEscala(structuredClone(eq), structuredClone(P), { domingoAberto });
      expect(b).toEqual(a);
    });

    it('Determinismo: o desempate final é a ordem digitada — trocar os nomes (mesma ordem de posições) dá a mesma escala por posição', () => {
      const forma = (escala) => escala.setores.map((s) => s.pessoas.map((pe) => [pe.folgas, pe.bloco, pe.folgaMovida]));
      const invertida = {
        ...EQUIPE_DESIGN,
        moda: [...EQUIPE_DESIGN.moda].reverse(),
        eletro: [...EQUIPE_DESIGN.eletro].reverse(),
        crediario: [...EQUIPE_DESIGN.crediario].reverse(),
        gerente: EQUIPE_DESIGN.gerenteAdministrativo,
        gerenteAdministrativo: EQUIPE_DESIGN.gerente,
      };
      for (const domingoAberto of [false, true]) {
        const original = gerar(EQUIPE_DESIGN, { domingoAberto }).escala;
        const trocada = gerar(invertida, { domingoAberto }).escala;
        expect(forma(trocada)).toEqual(forma(original));
        // Quem foi digitado primeiro fica com a sugestão da primeira posição.
        expect(setorDa(trocada, 'moda').pessoas[0].nome).toBe('Carla');
      }
    });
  });

  describe('§3: validação do formulário', () => {
    const valida = () => structuredClone(equipe());
    it.each([
      { situacao: 'o Crediário com 1 pessoa', montar: (e) => ({ ...e, crediario: nomes('Crediário', 1) }), mensagem: 'Informe pelo menos 2 pessoas no Crediário.' },
      { situacao: 'a Moda com 9 pessoas', montar: (e) => ({ ...e, moda: nomes('Moda', 9) }), mensagem: 'Informe no máximo 8 pessoas na Moda.' },
      { situacao: 'um nome vazio no Eletro', montar: (e) => ({ ...e, eletro: ['Eletro 1', '', 'Eletro 3'] }), mensagem: 'Preencha o nome ou remova a linha.' },
      { situacao: 'dois nomes iguais na filial', montar: (e) => ({ ...e, moda: ['Ana', 'Moda 2'], eletro: ['Eletro 1', 'Ana'] }), mensagem: 'Há nomes repetidos. Diferencie-os.' },
      { situacao: 'sem gerente', montar: (e) => ({ ...e, gerente: '' }), mensagem: 'Informe o gerente.' },
    ])('§3: equipe inválida impede gerar — $situacao → "$mensagem"', ({ montar, mensagem }) => {
      expect(validarEquipe(valida(), P).valido).toBe(true);
      const r = validarEquipe(montar(valida()), P);
      expect(r.valido).toBe(false); // a tela não chama gerarEscala com equipe inválida
      expect(r.mensagens).toContain(mensagem);
    });
  });

  describe('§6: parâmetros (homologação)', () => {
    const MENSAGEM_JORNADA = 'Jornada de 8h24 mais intervalo de 2h00 dá 10h24, mais que as 10h da loja aberta. Ajuste antes de aplicar.';

    it('§6: parâmetro inválido não é aplicado — intervalo de almoço 2h00 → jornada mais intervalo passa do horário da loja aberta', () => {
      const invalido = { ...P, intervaloAlmoco: 120 };
      const v = validarParametros(invalido);
      expect(v.valido).toBe(false);
      const erro = v.erros.find((e) => e.campo === 'intervaloAlmoco');
      expect(erro).toBeDefined();
      expect(erro.mensagem).toMatch(/jornada/i);
      expect(erro.mensagem).toMatch(/intervalo/i);
      expect(erro.mensagem).toMatch(/loja aberta/i);
      expect(erro.mensagem).toBe(MENSAGEM_JORNADA); // texto do design (Estados)
      // Chegando pelo link, também não é aplicado: valem os padrões, com o motivo.
      const lido = lerParametrosDaUrl(`?p=${codificarParametros(invalido)}`, { homologacao: true });
      expect(lido.parametros).toEqual(P);
      expect(lido.codigo).toBe(CODIGO_PARAMETROS_PADRAO);
      expect(lido.daUrl).toBe(false);
      expect(lido.erro).toContain(MENSAGEM_JORNADA);
    });

    it('§6: parâmetros viajam no link — a escala é gerada com os mesmos parâmetros e o rodapé mostra o mesmo código', () => {
      const alterados = { ...structuredClone(P), limiteSaidaAlmoco: 14 * 60, maxFolgasPorSetorDia: 2 };
      expect(validarParametros(alterados).valido).toBe(true);
      // codificar → decodificar
      expect(decodificarParametros(codificarParametros(alterados))).toEqual(alterados);
      // link copiado e aberto em outro navegador (homologação)
      const link = urlComParametros(URL_HOMOLOGACAO, alterados);
      const lido = lerParametrosDaUrl(new URL(link).search, { homologacao: true });
      expect(lido.erro).toBeNull();
      expect(lido.daUrl).toBe(true);
      expect(lido.parametros).toEqual(alterados);
      expect(lido.codigo).toBe(codigoParametros(alterados));
      expect(lido.codigo).not.toBe(CODIGO_PARAMETROS_PADRAO);
      // mesma escala
      const original = gerarEscala(EQUIPE_DESIGN, alterados);
      expect(gerarEscala(EQUIPE_DESIGN, lido.parametros)).toEqual(original);
      expect(original.escala.blocos).toHaveLength(2); // os parâmetros do link foram aplicados
    });

    it('§6: produção não tem painel — com "?p=" na URL, os parâmetros padrão são usados', () => {
      const alterados = { ...structuredClone(P), limiteSaidaAlmoco: 14 * 60 };
      const lido = lerParametrosDaUrl(`?p=${codificarParametros(alterados)}`, { homologacao: false });
      expect(lido.parametros).toEqual(P);
      expect(lido.codigo).toBe('p-0001');
      expect(lido.daUrl).toBe(false);
      expect(lido.erro).toBeNull();
    });
  });

  describe('§7: saídas', () => {
    it('§7: imagem — o rodapé usa a filial e o código dos parâmetros (p-0001 no padrão); a largura de 1080 px é verificada no E2E', () => {
      expect(codigoParametros(P)).toBe('p-0001');
      expect(nomeArquivoImagem(EQUIPE_DESIGN.filial, false)).toBe('escala-filial-042-centro-semana.png');
    });
  });
});
