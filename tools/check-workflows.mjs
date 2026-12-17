import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as yaml from 'js-yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, '.github/workflows');
const CRON = /^\S+( \S+){4}$/;

const problems = [];
const files = fs.readdirSync(DIR).filter((f) => /\.ya?ml$/.test(f)).sort();

for (const f of files) {
  const rel = `.github/workflows/${f}`;
  const bad = (msg) => problems.push(`${rel}  ${msg}`);
  let doc;
  try {
    doc = yaml.load(fs.readFileSync(path.join(DIR, f), 'utf8'));
  } catch (e) {
    bad(`not valid YAML, GitHub will not run it: line ${(e.mark?.line ?? 0) + 1}: ${e.reason ?? e.message}. Fix the YAML syntax.`);
    continue;
  }
  if (!doc || typeof doc !== 'object') { bad('empty or not a mapping. A workflow needs "on" and "jobs".'); continue; }
  if (!doc.on) bad('missing "on:" trigger.');
  const schedules = doc.on?.schedule;
  if (Array.isArray(schedules)) {
    for (const s of schedules) {
      if (typeof s?.cron !== 'string' || !CRON.test(s.cron.trim())) bad(`schedule entry ${JSON.stringify(s)} needs a "cron" string of 5 fields.`);
    }
  }
  const jobs = doc.jobs;
  if (!jobs || typeof jobs !== 'object' || !Object.keys(jobs).length) { bad('missing "jobs:".'); continue; }
  for (const [name, job] of Object.entries(jobs)) {
    if (!job || typeof job !== 'object') { bad(`job "${name}" is empty.`); continue; }
    if (!job.uses && !job['runs-on']) bad(`job "${name}" needs "runs-on:".`);
    if (!job.uses && !Array.isArray(job.steps)) bad(`job "${name}" needs a "steps:" list.`);
    (job.steps ?? []).forEach((s, i) => {
      if (!s || (!s.run && !s.uses)) bad(`job "${name}" step ${i + 1} needs "run:" or "uses:".`);
    });
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`workflows: ${files.length} files, 0 problems`);
