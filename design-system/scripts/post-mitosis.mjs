#!/usr/bin/env node
// After `mitosis build`:
//  1. Copy shared modules (utils, locales, types) into output/vue/src/ so the
//     emitted components can resolve relative imports like `../utils/i18n`.
//  2. Patch Vue's inline-style emit and single-interpolation <template> blocks
//     (see in-line comments below) — both work around Mitosis 0.13 quirks.
//  3. Collect per-component CSS from .lite.tsx sources into output/components.css
//     for the Nuxt app to import once.
// Idempotent.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const outputDir = join(root, 'output');

if (!existsSync(outputDir)) {
  console.log('post-mitosis: no output/ dir yet; skipping.');
  process.exit(0);
}

const targets = readdirSync(outputDir).filter((entry) => {
  const full = join(outputDir, entry);
  return statSync(full).isDirectory();
});

const SHARED = [
  ['src/utils', 'src/utils'],
  ['src/locales', 'src/locales'],
  ['src/types.ts', 'src/types.ts'],
];

for (const target of targets) {
  for (const [source, dest] of SHARED) {
    const from = join(root, source);
    const to = join(outputDir, target, dest);
    if (!existsSync(from)) continue;
    mkdirSync(dirname(to), { recursive: true });
    cpSync(from, to, { recursive: true });
  }
  console.log(`post-mitosis: ${target} hydrated with utils/locales/types`);
}

// Inline `<template v-if="…">{{ expr }}</template>` blocks emitted across
// multiple lines so Vue's `whitespace: 'condense'` mode doesn't insert a
// leading/trailing space inside the text segment. Without this, a paragraph
// like "(mediapart.fr)" renders as "( @mediapart.fr )" because the text
// segments holding "(" and ")" each get padded with a space.
//
// Pattern is narrow on purpose — only touches templates whose body is a
// single `{{ … }}` expression with nothing else between the tags.
if (existsSync(join(outputDir, 'vue', 'src', 'components'))) {
  const dir = join(outputDir, 'vue', 'src', 'components');
  const INLINE_INTERP_RE = /(<template\s+[^>]*>)\s*\n\s*(\{\{[^}]+\}\})\s*\n\s*(<\/template>)/g;
  let patched = 0;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.vue'))) {
    const path = join(dir, file);
    const original = readFileSync(path, 'utf8');
    const next = original.replace(INLINE_INTERP_RE, '$1$2$3');
    if (next !== original) {
      writeFileSync(path, next);
      patched++;
    }
  }
  if (patched > 0) console.log(`post-mitosis: inlined single-interpolation <template> in ${patched} Vue file(s) (avoids whitespace padding)`);
}

// Strip Vue's inline-style emit. Mitosis 0.13 emits
//   <component :is="'style'">{{ `...CSS...` }}</component>
// which routes the CSS through Vue's text-interpolation. SSR HTML-escapes
// any of >, ", ', & in the CSS but the client renders the raw template
// literal, producing a "Hydration text mismatch in <style>" warning per
// component on every page load. We can't rewrite to a real <style> tag
// (Vue's compiler rejects them in component templates with "Tags with
// side effect are ignored"), and v-html on the dynamic <component> wrapper
// does not bind innerHTML to the rendered style node.
//
// So instead: strip the wrappers entirely. The same per-component CSS is
// already collected into output/components.css further down, and the Nuxt
// app imports that file once. Zero hydration warnings, all CSS still applies.
const vueComponentsDir = join(outputDir, 'vue', 'src', 'components');
if (existsSync(vueComponentsDir)) {
  // Whitespace-tolerant: Mitosis does not always emit the attributes with
  // single spaces, and a block it did not match was emitted verbatim as a
  // <style> inside a <div>, which is invalid HTML and only showed up in the
  // validity run on the pages that render that component.
  const STYLE_INTERP_RE =
    /<component\s+:is="'style'"\s*>\s*\{\{\s*\n?([\s\S]*?)\n?\s*\}\}\s*<\/component>/g;
  let patched = 0;
  for (const file of readdirSync(vueComponentsDir).filter((f) => f.endsWith('.vue'))) {
    const path = join(vueComponentsDir, file);
    const original = readFileSync(path, 'utf8');
    if (STYLE_INTERP_RE.test(original)) {
      writeFileSync(path, original.replace(STYLE_INTERP_RE, ''));
      patched++;
    }
  }
  if (patched > 0) console.log(`post-mitosis: stripped ${patched} Vue inline-style block(s) (now served via shared output/components.css)`);
}

// Extract per-component CSS from .lite.tsx sources into a single shared
// stylesheet imported by the Nuxt app alongside tokens.css.
//
// Hand-written sheets under src/styles come first, so a component block can
// still override the shared shape where it genuinely differs. They hold what
// several components share — the document card, which seven page components
// used to declare identically and separately.
const srcComponentsDir = join(root, 'src', 'components');
const srcStylesDir = join(root, 'src', 'styles');
const styleBlockRe = /<style>\{`([\s\S]*?)`\}<\/style>/g;
const cssChunks = [];
if (existsSync(srcStylesDir)) {
  for (const file of readdirSync(srcStylesDir).filter((f) => f.endsWith('.css')).sort()) {
    cssChunks.push(`/* styles/${file} */\n${readFileSync(join(srcStylesDir, file), 'utf8').trim()}`);
  }
}
const sharedCount = cssChunks.length;
for (const file of readdirSync(srcComponentsDir).filter((f) => f.endsWith('.lite.tsx'))) {
  const source = readFileSync(join(srcComponentsDir, file), 'utf8');
  const componentName = file.replace(/\.lite\.tsx$/, '');
  let match;
  while ((match = styleBlockRe.exec(source)) !== null) {
    cssChunks.push(`/* ${componentName} */\n${match[1].trim()}`);
  }
}
if (cssChunks.length > 0) {
  const banner = '/* Auto-generated by post-mitosis.mjs from src/components/*.lite.tsx — do not edit. */\n\n';
  writeFileSync(join(outputDir, 'components.css'), banner + cssChunks.join('\n\n') + '\n');
  console.log(
    `post-mitosis: wrote output/components.css with ${cssChunks.length - sharedCount} component block(s)` +
      (sharedCount > 0 ? ` and ${sharedCount} shared sheet(s)` : ''),
  );
}
