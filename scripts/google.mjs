import crypto from 'node:crypto';
import fs from 'node:fs';

// Trên GitHub Actions không có .env, khóa nằm sẵn trong biến môi trường.
const envFile = new URL('../.env', import.meta.url);
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

export const serviceAccount = JSON.parse(
  Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE_64, 'base64').toString(),
);
export const projectId = serviceAccount.project_id;

async function accessToken() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: serviceAccount.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/firebase',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`;
  const sig = crypto.sign('RSA-SHA256', Buffer.from(unsigned), serviceAccount.private_key);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${sig.toString('base64url')}`,
    }),
  });
  const data = await res.json();
  if (!data.access_token) throw new Error(`Không lấy được access token: ${data.error}`);
  return data.access_token;
}

let token;
export async function api(method, url, body) {
  token ??= process.env.FIRESTORE_EMULATOR_HOST ? 'owner' : await accessToken();
  const res = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error?.message ?? `HTTP ${res.status}`), { status: res.status });
  return data;
}
