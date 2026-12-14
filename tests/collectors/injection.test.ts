import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { inspectStorage } from '../../src/collectors/storage';
import { inspectResources } from '../../src/collectors/resources';

describe('serialized collector functions', () => {
  it('detects a synthetic JWT in either area without relying on module scope', () => {
    const jwt = 'e30.eyJzdWIiOiJTWU5USEVUSUMifQ.';
    const storage = { length: 1, key: () => 'SECRET_KEY', getItem: () => jwt };
    for (const area of ['localStorage', 'sessionStorage']) {
      const result = runInNewContext(`(${inspectStorage.toString()})('${area}')`, { [area]: storage, atob, TextDecoder, Uint8Array });
      expect(result).toMatchObject({ status: 'COMPLETE', jwtLike: true });
      expect(JSON.stringify(result)).not.toContain(jwt);
      expect(JSON.stringify(result)).not.toContain('SECRET_KEY');
    }
  });
  it('projects resource references without relying on module scope or transmitting a URL', () => {
    const document = { baseURI: 'https://controlled.test/', querySelector: () => null, querySelectorAll: () => [{ tagName: 'SCRIPT', getAttribute: (name: string) => name === 'src' ? 'http://controlled.test/script.js?SECRET' : null }] };
    const result = runInNewContext(`(${inspectResources.toString()})()`, { document, location: { origin: 'https://controlled.test' }, URL });
    expect(result.resources).toEqual([{ scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED' }]);
    expect(JSON.stringify(result)).not.toContain('SECRET');
    expect(JSON.stringify(result)).not.toContain('controlled.test');
  });
});
