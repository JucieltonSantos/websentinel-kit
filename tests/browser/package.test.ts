import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';

test('ships a local MV3 release without dynamic code evaluation or development artifacts', () => {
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
    expect(code.match(/\b(?:eval|Function)\b/)?.[0] ?? null, name).toBeNull();
    expect(code.match(/\bimport\s*\(\s*["'`]https?:\/\//)?.[0] ?? null, name).toBeNull();
  }
  expect(manifest.version).toBe('1.0.1');
  expect(manifest.description).toMatch(/user-authorized local page scan/i);
  for (const name of ['LICENSE', 'THIRD_PARTY_NOTICES.md', 'knowledge/ATTRIBUTION.md', 'knowledge/OWASP-LICENSE.md', 'knowledge/MODEL-LICENSE.txt', 'knowledge/MODEL-PROVENANCE.json']) expect(readFileSync(join(root, name)).length).toBeGreaterThan(0);
  const sha256 = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
  const index = JSON.parse(readFileSync('knowledge/v1/manifest.json', 'utf8'));
  const baseline = JSON.parse(readFileSync('knowledge/manifest.json', 'utf8'));
  for (const [prefix, expected] of [['index-', index.indexSha256], ['corpus-', baseline.artifacts['corpus.json'].sha256]]) {
    const matches = files(root).filter(file => relative(root, file).startsWith(`assets/${prefix}`) && file.endsWith('.json'));
    expect(matches).toHaveLength(1);
    expect(sha256(matches[0]!)).toBe(expected);
  }
  for (const [source, target] of [['LICENSE', 'LICENSE'], ['THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES.md'], ['knowledge/ATTRIBUTION.md', 'knowledge/ATTRIBUTION.md'], ['knowledge/sources/LICENSE.md', 'knowledge/OWASP-LICENSE.md'], ['knowledge/model/LICENSE.txt', 'knowledge/MODEL-LICENSE.txt'], ['knowledge/model/provenance.json', 'knowledge/MODEL-PROVENANCE.json']] as const) expect(sha256(join(root, target))).toBe(sha256(source));
});
