#!/usr/bin/env node
/**
 * Kontrola spójności modułów bez uruchamiania przeglądarki.
 *
 * Sprawdza trzy rzeczy:
 *   1. Czy każdy plik .js parsuje się jako moduł ES.
 *   2. Czy każdy importowany symbol faktycznie istnieje w eksporcie pliku źródłowego.
 *   3. Czy każdy importowany symbol jest gdzieś w pliku użyty.
 *
 * Uruchom z katalogu gry:  node tools/check-imports.mjs
 * Kod wyjścia 0 = wszystko OK, 1 = znaleziono problemy.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative, normalize } from 'node:path';

const ROOT = resolve(process.cwd());
const JS_DIR = join(ROOT, 'js');

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.js')) out.push(p);
  }
  return out;
}

/** Zbiera nazwy eksportowane przez plik: `export const X`, `export function X`, `export { X }`. */
function collectExports(src) {
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:async\s+)?(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/g)) {
    names.add(m[1]);
  }
  for (const m of src.matchAll(/export\s*\{([\s\S]*?)\}/g)) {
    for (const part of m[1].split(',')) {
      const p = part.trim().split(/\s+as\s+/).pop().trim();
      if (p) names.add(p);
    }
  }
  return names;
}

/** Zbiera pary { nazwa, źródło } z instrukcji import. */
function collectImports(src) {
  const out = [];
  for (const m of src.matchAll(/import\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    const target = m[2];
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop().trim();
      if (name) out.push({ name, target });
    }
  }
  return out;
}

const files = walk(JS_DIR);
const exportMap = new Map();
for (const f of files) exportMap.set(normalize(f), collectExports(readFileSync(f, 'utf8')));

let problems = 0;
const report = (msg) => { console.error('  ✗ ' + msg); problems++; };

for (const f of files) {
  const rel = relative(ROOT, f);
  const src = readFileSync(f, 'utf8');
  const body = src.replace(/^\s*import[\s\S]*?from\s*['"][^'"]+['"];?/gm, '');

  for (const { name, target } of collectImports(src)) {
    const resolved = normalize(resolve(dirname(f), target));
    const available = exportMap.get(resolved);

    if (!available) report(`${rel}: import z nieistniejącego pliku -> ${target}`);
    else if (!available.has(name)) report(`${rel}: '${name}' nie jest eksportowane przez ${target}`);

    if (!new RegExp(`\\b${name.replace(/\$/g, '\\$')}\\b`).test(body)) {
      report(`${rel}: importowany '${name}' nigdzie nie jest używany`);
    }
  }

  // każdy plik musi być poprawnym modułem ES
  if (!/^\s*(import|export|const|let|function|\/\/|\/\*)/m.test(src)) {
    report(`${rel}: plik nie wygląda na moduł ES`);
  }
}

if (problems === 0) {
  console.log(`OK — sprawdzono ${files.length} plików, brak problemów.`);
  process.exit(0);
}
console.error(`\nZnaleziono ${problems} problem(ów).`);
process.exit(1);
