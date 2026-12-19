import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sourcesConfig = JSON.parse(
  await fs.readFile(path.resolve(__dirname, '../config/sources.json'), 'utf8')
);

console.log('AI Dev Hub 数据源可达性检测:\n');
for (const src of sourcesConfig.sources) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(src.url, {
      method: 'GET',
      headers: { 'User-Agent': 'AI-Dev-Hub-Probe/1.0' },
      signal: controller.signal,
    });
    console.log(`[${src.tier}] ${src.id.padEnd(14)} HTTP ${res.status}  ${src.url}`);
  } catch (err) {
    console.log(`[${src.tier}] ${src.id.padEnd(14)} ERR  (${err.message})  ${src.url}`);
  } finally {
    clearTimeout(timer);
  }
}
