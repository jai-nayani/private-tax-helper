// Merge the IRS rule modules into one dictionary file, the same way the IRS build does
// (see vendor/irs-twe/tests/Scenario.scala -> loadTweFactDictionary and TweFactDictionary.scala upstream):
// take everything inside <Facts>...</Facts> of each module and wrap it in a single module.
// No rule text is changed. Output: build/twe-facts-merged.xml
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const dir = join(here, 'vendor', 'irs-twe', 'facts')
const files = readdirSync(dir).filter((f) => f.endsWith('.xml')).sort()
const parts = []
for (const f of files) {
  const text = readFileSync(join(dir, f), 'utf8')
  const m = text.match(/<Facts>([\s\S]*)<\/Facts>/)
  if (!m) throw new Error(`No <Facts> block in ${f}`)
  parts.push(`<!-- module: ${f} -->\n${m[1]}`)
}
mkdirSync(join(here, 'build'), { recursive: true })
const out = join(here, 'build', 'twe-facts-merged.xml')
writeFileSync(out, `<FactDictionaryModule><Facts>\n${parts.join('\n')}\n</Facts></FactDictionaryModule>\n`)
console.log(`merged ${files.length} modules -> ${out}`)
