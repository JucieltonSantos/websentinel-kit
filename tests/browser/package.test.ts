import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createRequire } from 'node:module';

// Reuse WXT/Vite's installed build parser; no package or runtime dependency is added.
const fromWxt = createRequire(import.meta.resolve('wxt'));
const { parseSync } = createRequire(fromWxt.resolve('vite'))('rolldown/utils');

function dynamicCodeIdentifiers(code: string): string[] {
  const forbidden: string[] = [];
  const visit = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) { value.forEach(visit); return; }
    const node = value as Record<string, unknown>;
    if (node.type === 'Identifier' && (node.name === 'eval' || node.name === 'Function')) forbidden.push(node.name);
    Object.values(node).forEach(visit);
  };
  const parsed = parseSync('bundle.js', code);
  expect(parsed.errors).toEqual([]);
  visit(parsed.program);
  return forbidden;
}

test('ships a local MV3 release without dynamic code evaluation or development artifacts', () => {
  expect(dynamicCodeIdentifiers('eval("code"); new Function("code");')).toEqual(['eval', 'Function']);
  expect(dynamicCodeIdentifiers('const excerpt = "eval(code) and Function are OWASP examples";')).toEqual([]);
  expect(dynamicCodeIdentifiers('const excerpt = `eval(code) ${eval("code")} Function`;')).toEqual(['eval']);
  const root = resolve('.output/chrome-mv3');
  const files = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(join(directory, entry.name)) : [join(directory, entry.name)]);
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
  expect(manifest.manifest_version).toBe(3);
  expect(manifest.permissions.slice().sort()).toEqual(['sidePanel', 'activeTab', 'scripting', 'webNavigation'].sort());
  expect(manifest.host_permissions).toBeUndefined();
  expect(manifest.optional_host_permissions).toBeUndefined();
  expect(manifest.content_security_policy).toBeUndefined(); // Chrome MV3 restrictive default applies.
  for (const file of files(root)) {
    const name = relative(root, file);
    expect(name).not.toMatch(/(?:^|\/)(?:node_modules|demo|spikes|tests|\.cache)(?:\/|$)|\.(?:pem|key|crt|onnx|wasm|map|tmp)$/i);
    const code = readFileSync(file, 'utf8');
    expect(code.match(/-----BEGIN (?:[A-Z ]*PRIVATE KEY|CERTIFICATE)-----/)?.[0] ?? null, name).toBeNull();
    if (!name.endsWith('.js')) continue;
    // OWASP excerpts/translations contain eval examples as inert strings.
    // Inspect executable identifiers without treating licensed prose as code.
    expect(dynamicCodeIdentifiers(code), name).toEqual([]);
    expect(code, name).not.toMatch(/\b(?:InferenceSession|ONNXRuntime|AutoTokenizer|PreTrainedModel)\b/);
    expect(code.match(/\bimport\s*\(\s*["'`]https?:\/\//)?.[0] ?? null, name).toBeNull();
  }
  expect(manifest.version).toBe('1.3.0');
  expect(manifest.description).toMatch(/user-authorized local page scan/i);
  for (const name of ['LICENSE', 'THIRD_PARTY_NOTICES.md', 'knowledge/ATTRIBUTION.md', 'knowledge/OWASP-LICENSE.md', 'knowledge/MODEL-LICENSE.txt', 'knowledge/MODEL-PROVENANCE.json']) expect(readFileSync(join(root, name)).length).toBeGreaterThan(0);
  const sha256 = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
  const index = JSON.parse(readFileSync('knowledge/v1/manifest.json', 'utf8'));
  const supplemental = JSON.parse(readFileSync('knowledge/v1.1/manifest.json', 'utf8'));
  const clientSide = JSON.parse(readFileSync('knowledge/v1.2/manifest.json', 'utf8'));
  const policyValidation = JSON.parse(readFileSync('knowledge/v1.3/manifest.json', 'utf8'));
  const baseline = JSON.parse(readFileSync('knowledge/manifest.json', 'utf8'));
  for (const [prefix, expected] of [['index-', [index.indexSha256, supplemental.indexSha256, clientSide.indexSha256, policyValidation.indexSha256]], ['corpus-', [baseline.artifacts['corpus.json'].sha256]]] as const) {
    const matches = files(root).filter(file => relative(root, file).startsWith(`assets/${prefix}`) && file.endsWith('.json'));
    expect(matches.map(sha256).sort()).toEqual(expected.slice().sort());
  }
  for (const [source, target] of [['LICENSE', 'LICENSE'], ['THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES.md'], ['knowledge/ATTRIBUTION.md', 'knowledge/ATTRIBUTION.md'], ['knowledge/sources/LICENSE.md', 'knowledge/OWASP-LICENSE.md'], ['knowledge/model/LICENSE.txt', 'knowledge/MODEL-LICENSE.txt'], ['knowledge/model/provenance.json', 'knowledge/MODEL-PROVENANCE.json']] as const) expect(sha256(join(root, target))).toBe(sha256(source));
});
