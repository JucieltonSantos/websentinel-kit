import { copyFile, mkdir } from 'node:fs/promises';

for (const name of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) {
  await copyFile(name, `.output/chrome-mv3/${name}`);
}

await mkdir('.output/chrome-mv3/knowledge', { recursive: true });
for (const [source, name] of [
  ['knowledge/sources/LICENSE.md', 'OWASP-LICENSE.md'],
  ['knowledge/model/LICENSE.txt', 'MODEL-LICENSE.txt'],
  ['knowledge/model/provenance.json', 'MODEL-PROVENANCE.json'],
  ['knowledge/ATTRIBUTION.md', 'ATTRIBUTION.md'],
]) await copyFile(source, `.output/chrome-mv3/knowledge/${name}`);
