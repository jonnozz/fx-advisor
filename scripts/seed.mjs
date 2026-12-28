// Tạo (hoặc cập nhật) một account và gắn key của các AI vào custom claim của account đó.
// Dùng: npm run seed -- <email> <password>
import { api, projectId } from './google.mjs';

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error('Dùng: npm run seed -- <email> <password>');
  process.exit(1);
}
if (!process.env.DEEP_SEEK_KEY) throw new Error('Thiếu DEEP_SEEK_KEY trong .env');

const claims = { deepseekKey: process.env.DEEP_SEEK_KEY };
if (process.env.CLAUDE_API_KEY) {
  // Có claudeKey là app chuyển sang Claude, nên key hỏng thì không gắn để chat vẫn chạy bằng DeepSeek.
  const res = await fetch('https://api.anthropic.com/v1/models', { headers: { 'x-api-key': process.env.CLAUDE_API_KEY, 'anthropic-version': '2023-06-01' } });
  if (res.ok) claims.claudeKey = process.env.CLAUDE_API_KEY;
  else console.warn(`CLAUDE_API_KEY không dùng được (${res.status}), app vẫn dùng DeepSeek.`);
}

const base = 'https://identitytoolkit.googleapis.com';
try {
  // Chỉ cho login bằng email/password, chặn người lạ tự đăng ký.
  await api(
    'PATCH',
    `${base}/admin/v2/projects/${projectId}/config?updateMask=signIn.email.enabled,signIn.email.passwordRequired,client.permissions.disabledUserSignup`,
    {
      signIn: { email: { enabled: true, passwordRequired: true } },
      client: { permissions: { disabledUserSignup: true } },
    },
  );
} catch (e) {
  if (e.message.includes('CONFIGURATION_NOT_FOUND')) {
    console.error(
      `Authentication chưa bật. Vào https://console.firebase.google.com/project/${projectId}/authentication bấm "Get started" rồi chạy lại.`,
    );
    process.exit(1);
  }
  throw e;
}

const accounts = `${base}/v1/projects/${projectId}/accounts`;
const found = await api('POST', `${accounts}:lookup`, { email: [email] });
const localId =
  found.users?.[0]?.localId ??
  (await api('POST', accounts, { email, password, emailVerified: true })).localId;

await api('POST', `${accounts}:update`, {
  localId,
  password,
  customAttributes: JSON.stringify(claims),
});
console.log(`OK: ${email} (${localId}), AI: ${claims.claudeKey ? 'Claude' : 'DeepSeek'}`);
