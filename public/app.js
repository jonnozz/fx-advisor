import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';

const MODEL = 'deepseek-flash';
const SYSTEM_PROMPT =
  'Bạn là FX Advisor, trợ lý chuyên về ngoại hối và tài chính, nhưng vẫn trả lời các câu hỏi khác. ' +
  'Trả lời bằng ngôn ngữ của người dùng, ngắn gọn và rõ ràng. ' +
  'Bạn không có dữ liệu giá thời gian thực: nói rõ điều đó khi được hỏi giá hiện tại, không bịa số.';

const $ = (id) => document.getElementById(id);
const auth = getAuth(initializeApp(firebaseConfig));

let history = [];
let controller = null;

function resetChat() {
  controller?.abort();
  controller = null;
  history = [];
  $('messages').replaceChildren();
  $('send').disabled = false;
}

onAuthStateChanged(auth, (user) => {
  resetChat();
  $('login').hidden = !!user;
  $('chat').hidden = !user;
  (user ? $('input') : $('email')).focus();
});

const LOGIN_ERRORS = {
  'auth/invalid-credential': 'Email hoặc mật khẩu không đúng.',
  'auth/too-many-requests': 'Thử sai quá nhiều lần, đợi vài phút rồi thử lại.',
  'auth/network-request-failed': 'Lỗi mạng, thử lại.',
  'auth/configuration-not-found': 'Hệ thống đăng nhập chưa được bật.',
};

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = e.target.querySelector('button');
  button.disabled = true;
  $('login-error').textContent = '';
  try {
    await signInWithEmailAndPassword(auth, $('email').value.trim(), $('password').value);
    e.target.reset();
  } catch (err) {
    $('login-error').textContent = LOGIN_ERRORS[err.code] ?? `Không đăng nhập được (${err.code}).`;
  } finally {
    button.disabled = false;
  }
});

$('logout').addEventListener('click', () => signOut(auth));
$('new-chat').addEventListener('click', () => { resetChat(); $('input').focus(); });

// Chỉ dựng text node và thẻ strong/code, không dùng innerHTML.
function render(el, text) {
  el.replaceChildren(
    ...text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/).map((part) => {
      const tag = /^\*\*.+\*\*$/.test(part) ? 'strong' : /^`.+`$/.test(part) ? 'code' : null;
      if (!tag) return part;
      const node = document.createElement(tag);
      node.textContent = tag === 'strong' ? part.slice(2, -2) : part.slice(1, -1);
      return node;
    }),
  );
}

function addMessage(role, text) {
  const el = document.createElement('div');
  el.className = `msg ${role}`;
  el.textContent = text;
  $('messages').append(el);
  $('messages').scrollTop = $('messages').scrollHeight;
  return el;
}

async function streamReply(messages, signal, onText) {
  const { claims } = await auth.currentUser.getIdTokenResult();
  if (!claims.deepseekKey) throw new Error('Tài khoản này chưa được cấp quyền chat.');
  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${claims.deepseekKey}` },
    body: JSON.stringify({
      model: MODEL,
      stream: true,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
    }),
  });
  if (!res.ok) {
    throw new Error(
      { 401: 'DeepSeek key không hợp lệ.', 402: 'Tài khoản DeepSeek hết tiền.', 429: 'Gửi nhanh quá, đợi chút rồi thử lại.' }[res.status] ??
        `DeepSeek lỗi (${res.status}), thử lại sau.`,
    );
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      const data = line.startsWith('data:') ? line.slice(5).trim() : '';
      if (!data || data === '[DONE]') continue;
      const delta = JSON.parse(data).choices?.[0]?.delta?.content;
      if (delta) onText((text += delta));
    }
  }
  if (!text) throw new Error('DeepSeek không trả lời, thử lại.');
  return text;
}

$('chat-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const content = $('input').value.trim();
  if (!content || controller) return;

  const mine = (controller = new AbortController());
  $('input').value = '';
  $('input').style.height = '';
  $('send').disabled = true;
  addMessage('user', content);
  const messages = [...history, { role: 'user', content }];
  const el = addMessage('assistant pending', 'Đang trả lời…');

  try {
    const reply = await streamReply(messages, mine.signal, (text) => {
      if (mine.signal.aborted) return;
      const box = $('messages');
      const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
      el.classList.remove('pending');
      render(el, text);
      if (atBottom) box.scrollTop = box.scrollHeight;
    });
    if (!mine.signal.aborted) history = [...messages, { role: 'assistant', content: reply }];
  } catch (err) {
    if (mine.signal.aborted) return;
    el.className = 'msg error';
    el.textContent = err instanceof TypeError ? 'Lỗi mạng, thử lại.' : err.message;
    $('input').value ||= content;
  } finally {
    if (controller === mine) {
      controller = null;
      $('send').disabled = false;
      $('input').focus();
    }
  }
});

$('input').addEventListener('input', (e) => {
  e.target.style.height = 'auto';
  e.target.style.height = `${e.target.scrollHeight + 2}px`;
});
$('input').addEventListener('keydown', (e) => {
  // isComposing: Enter khi đang gõ dấu tiếng Việt không gửi tin.
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $('chat-form').requestSubmit();
  }
});
