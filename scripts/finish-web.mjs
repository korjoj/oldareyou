// 웹 빌드(dist)에 오프라인용 파일 목록과 GitHub Pages 설정을 넣는다.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && !['sw.js', 'metadata.json', '.nojekyll'].includes(f.name))
  .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/'))
  .sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(f));
const urls = files.map((f) => f.replace(/^dist\//, '/oldareyou/').replace(/index\.html$/, ''));

const sw = readFileSync('dist/sw.js', 'utf8')
  .replace('__VERSION__', hash.digest('hex').slice(0, 12))
  .replace("['__FILES__']", JSON.stringify(urls));
writeFileSync('dist/sw.js', sw);
writeFileSync('dist/.nojekyll', '');
