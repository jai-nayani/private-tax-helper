import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkVendor, engineRoot, sha256, upstreamCommit, vendorRoot } from './check-vendor.mjs';

export function buildDictionary({ vendorDir = vendorRoot, outputDir = join(engineRoot, 'dist') } = {}) {
  checkVendor(vendorDir);
  const factsDir = join(vendorDir, 'facts');
  const modules = readdirSync(factsDir).filter((name) => name.endsWith('.xml')).sort();
  const parts = modules.map((name) => {
    const text = readFileSync(join(factsDir, name), 'utf8');
    const match = text.match(/<Facts>([\s\S]*)<\/Facts>/);
    if (!match) throw new Error(`No <Facts> block in ${name}`);
    return `<!-- module: ${name} -->\n${match[1]}`;
  });
  const xml = `<FactDictionaryModule><Facts>\n${parts.join('\n')}\n</Facts></FactDictionaryModule>\n`;
  const metadata = { upstreamCommit, sha256: sha256(xml), modules };
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'dictionary.xml'), xml);
  writeFileSync(join(outputDir, 'dictionary.meta.json'), JSON.stringify(metadata, null, 2) + '\n');
  return metadata;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const metadata = buildDictionary();
  console.log(`Built ${metadata.modules.length} modules; dictionary SHA-256 ${metadata.sha256}`);
}
