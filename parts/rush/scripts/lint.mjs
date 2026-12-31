// Checks the joined script and the Node files with ESLint, and reports problems at their place in src/.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Linter } from 'eslint';
import { root, script } from './build.mjs';

const known = (list, to = 'readonly') => Object.fromEntries(list.split(' ').map(n => [n, to]));
const BROWSER = known('window self MessageChannel document navigator location localStorage matchMedia addEventListener requestAnimationFrame performance getComputedStyle getSelection devicePixelRatio innerWidth innerHeight ResizeObserver MutationObserver setTimeout clearTimeout setInterval clearInterval console atob btoa Worker Blob URL AbortController AbortSignal DOMException structuredClone queueMicrotask history scrollTo CSS Element HTMLElement PointerEvent THREE');
const NODE = known('process console setTimeout clearTimeout setInterval clearInterval URL Buffer AbortSignal AbortController fetch performance structuredClone');
const rules = {
  'no-undef': 2, 'no-unused-vars': [2, { args: 'after-used', caughtErrors: 'none', ignoreRestSiblings: true }], 'no-redeclare': 2, 'no-const-assign': 2, 'no-dupe-keys': 2, 'no-dupe-args': 2,
  'no-dupe-else-if': 2, 'no-duplicate-case': 2, 'no-unreachable': 2, 'no-self-assign': 2, 'no-self-compare': 2, 'no-unsafe-negation': 2, 'no-unsafe-finally': 2, 'no-sparse-arrays': 2,
  'no-func-assign': 2, 'no-import-assign': 2, 'no-loss-of-precision': 2, 'no-invalid-regexp': 2, 'no-irregular-whitespace': [2, { skipStrings: true, skipTemplates: true }], 'no-eval': 2, 'no-new-func': 2,
  'no-debugger': 2, 'no-cond-assign': [2, 'except-parens'], 'no-constant-condition': [2, { checkLoops: false }], 'no-compare-neg-zero': 2, 'no-unmodified-loop-condition': 2, 'no-template-curly-in-string': 2,
  'use-isnan': 2, 'valid-typeof': 2, 'getter-return': 2, 'no-this-before-super': 2, 'no-var': 2, 'no-unused-labels': 2, 'no-useless-escape': 2, 'no-promise-executor-return': 0,
};
// Safari before 16.4 can’t read “(?<=” in a pattern, and then runs nothing of the whole page.
const page = { 'no-restricted-syntax': [2, { selector: 'Literal[regex.pattern=/\\(\\?<[=!]/]', message: 'Older versions of Safari can’t read a pattern that looks behind.' }] };
const linter = new Linter(), problems = [];
const check = (code, name, globals, sourceType, at, more) => {
  for (const m of linter.verify(code, [{ languageOptions: { ecmaVersion: 2024, sourceType, globals }, linterOptions: { reportUnusedDisableDirectives: 'error' }, rules: { ...rules, ...more } }], { filename: 'x.js' })) problems.push(`${at(m.line)}:${m.column}  ${m.message}${m.ruleId ? `  (${m.ruleId})` : ''}`);
};
const { text, from } = script();
check(text, 'index.html', BROWSER, 'script', l => (from[l - 1] || ['?', l]).join(':'), page);
let files = 1;
for (const dir of ['scripts', 'tests']) for (const f of readdirSync(join(root, dir))) if (f.endsWith('.mjs')) {
  files++; check(readFileSync(join(root, dir, f), 'utf8'), f, { ...NODE, ...known('document innerWidth innerHeight getComputedStyle location localStorage sessionStorage Storage window Event NodeFilter requestAnimationFrame') }, 'module', l => `${dir}/${f}:${l}`);
}
if (problems.length) { console.error(problems.join('\n') + `\n\n${problems.length} problem${problems.length > 1 ? 's' : ''}`); process.exit(1); }
console.log(`Lint: ${files} files, no problems`);
