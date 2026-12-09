import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = /^(reference\/|package-lock\.json$|tools\/package-lock\.json$)|\.(png|jpe?g|gif|ico|mp3|rnnn|woff2?)$/i;
const MARKER = /^(<{7}( .*)?|>{7}( .*)?|={7})$/;

const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' })
  .split('\0')
  .filter((f) => f && !SKIP.test(f) && fs.existsSync(path.join(ROOT, f)));

const problems = [];
for (const f of files) {
  const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (MARKER.test(line.replace(/\r$/, ''))) {
      problems.push(`${f}:${i + 1}  merge conflict marker "${line.slice(0, 7)}". Pick the lines to keep and delete every <<<<<<<, =======, >>>>>>> line.`);
    }
  });
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`${problems.length} conflict marker line(s)`);
  process.exit(1);
}
console.log(`conflict markers: ${files.length} tracked files, 0 problems`);
