import { describe, expect, it } from 'vitest';
import { PARAMETROS_PADRAO } from '../../src/config/parametrosPadrao.js';
import { codificarParametros, lerParametrosDaUrl } from '../../src/dominio/parametrosUrl.js';
import { TEXTOS_DO_PAINEL, verificarBuilds } from '../../scripts/verificar-build-producao.mjs';

describe('§6: painel de parâmetros só em homologação', () => {
  it('§6: o build de produção não contém o painel; o de homologação contém', () => {
    const r = verificarBuilds();
    expect(r.producao).toEqual([]);
    expect(r.homologacao).toEqual([...TEXTOS_DO_PAINEL]);
  }, 180_000);

  it('§6: em produção, "?p=" na URL é ignorado e valem os parâmetros padrão (p-0001)', () => {
    const alterados = { ...structuredClone(PARAMETROS_PADRAO), limiteSaidaAlmoco: 14 * 60 };
    const busca = `?p=${codificarParametros(alterados)}`;
    const producao = lerParametrosDaUrl(busca, { homologacao: false });
    expect(producao.parametros).toEqual(structuredClone(PARAMETROS_PADRAO));
    expect(producao.codigo).toBe('p-0001');
    const homologacao = lerParametrosDaUrl(busca, { homologacao: true });
    expect(homologacao.parametros.limiteSaidaAlmoco).toBe(14 * 60);
    expect(homologacao.codigo).not.toBe('p-0001');
  });
});
