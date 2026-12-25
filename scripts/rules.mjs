// Đưa firestore.rules lên project (service account không đủ quyền để firebase-tools tự làm).
import fs from 'node:fs';
import { api, projectId } from './google.mjs';

const base = `https://firebaserules.googleapis.com/v1/projects/${projectId}`;
const content = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const { name } = await api('POST', `${base}/rulesets`, { source: { files: [{ name: 'firestore.rules', content }] } });
await api('PATCH', `${base}/releases/cloud.firestore`, {
  release: { name: `projects/${projectId}/releases/cloud.firestore`, rulesetName: name },
});
console.log('OK:', name);
