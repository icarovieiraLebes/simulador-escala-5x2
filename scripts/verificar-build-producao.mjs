/**
 * Garante (SPEC §6, CLAUDE.md) que o painel de parâmetros NÃO está no build de produção e
 * está no build de homologação. Uso: `npm run verificar:producao` (sai com código 1 se falhar).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Textos que só existem no painel de parâmetros. */
export const TEXTOS_DO_PAINEL = Object.freeze([
  'Somente homologação. Este painel não existe na versão de produção.',
  'Copiar link com estes parâmetros',
  'Prioridade dos critérios',
]);

function buildar(pasta, homologacao) {
  rmSync(pasta, { recursive: true, force: true });
  const vite = join(RAIZ, 'node_modules', 'vite', 'bin', 'vite.js');
  const args = [vite, 'build', '--outDir', pasta, '--emptyOutDir', '--logLevel', 'warn'];
  if (homologacao) args.push('--mode', 'homolog');
  // Em produção, garante que nenhuma variável do ambiente ligue a homologação por engano.
  const env = { ...process.env, VITE_HOMOLOG: homologacao ? 'true' : '' };
  execFileSync(process.execPath, args, { cwd: RAIZ, env, stdio: 'pipe' });
}

function javascriptDoBuild(pasta) {
  const assets = join(pasta, 'assets');
  if (!existsSync(assets)) return '';
  return readdirSync(assets)
    .filter((f) => f.endsWith('.js'))
    .map((f) => readFileSync(join(assets, f), 'utf8'))
    .join('\n');
}

/**
 * Faz os dois builds em pastas temporárias e confere os textos do painel.
 * @returns {{producao: string[], homologacao: string[]}} textos do painel encontrados em cada build
 */
export function verificarBuilds(pastaBase = join(RAIZ, '.tmp', 'verificar-build')) {
  const prod = join(pastaBase, 'producao');
  const homol = join(pastaBase, 'homologacao');
  buildar(prod, false);
  buildar(homol, true);
  const jsProd = javascriptDoBuild(prod);
  const jsHomol = javascriptDoBuild(homol);
  return {
    producao: TEXTOS_DO_PAINEL.filter((t) => jsProd.includes(t)),
    homologacao: TEXTOS_DO_PAINEL.filter((t) => jsHomol.includes(t)),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = verificarBuilds();
  let ok = true;
  if (r.producao.length) {
    ok = false;
    console.error(`ERRO: o build de produção contém o painel de parâmetros: ${r.producao.join(' | ')}`);
  }
  if (r.homologacao.length !== TEXTOS_DO_PAINEL.length) {
    ok = false;
    console.error('ERRO: o build de homologação deveria conter o painel de parâmetros.');
  }
  console.log(ok ? 'OK: painel ausente em produção e presente em homologação.' : 'Falhou.');
  process.exit(ok ? 0 : 1);
}
