import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { projectId, serviceAccount } from './google.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fx-advisor-'));
const file = path.join(dir, 'sa.json');
fs.writeFileSync(file, JSON.stringify(serviceAccount), { mode: 0o600 });
try {
  const { status } = spawnSync(
    'npx',
    ['--yes', 'firebase-tools@latest', 'deploy', '--only', 'hosting', '--project', projectId, '--non-interactive'],
    { stdio: 'inherit', env: { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: file } },
  );
  process.exitCode = status ?? 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
