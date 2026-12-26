import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { watchPrice } from './live-price.js';
import { MARKETS } from './market.js';
import { openMarket } from './market-store.js';
import { createToolRunner, toolsFor } from './market-tools.js';
import { describeSignal, watchSignals } from './signal-watch.js';
import { SYSTEMS } from './signals.js';

const MODEL = 'deepseek-flash';
const MAX_TOOL_ROUNDS = 6;
const GOLD_PROMPT =
  'Khi được hỏi nên mua hay bán, có tín hiệu không, hoặc nên dùng chiến lược nào: gọi get_signals và chỉ dựa vào kết quả đó. ' +
  `Các bộ kết hợp: ${SYSTEMS.map((s) => `Bộ ${s.id} (${s.frame}, video ${s.videos.map((v) => `#${v}`).join('+')}): ${s.name}`).join('; ')}. ` +
  'Chọn bộ theo kiểu thị trường: có trend thì chỉ đánh thuận trend; đi ngang thì giảm nửa rủi ro; ngược trend thì bỏ qua. ' +
  'Không bộ nào có tín hiệu thì nói thẳng là nên đứng ngoài và còn thiếu điều kiện gì, không tự nghĩ ra lệnh. ' +
  'Khi đưa tín hiệu, nêu hướng, giá vào, stop, target, rủi ro gợi ý, tỉ lệ thắng kèm số lệnh backtest; không hứa chắc thắng. ' +
  'Ưu tiên Bộ 3; Bộ 1 và 2 đi nửa rủi ro; Bộ 4 và 5 chỉ theo dõi, không khuyên vào lệnh. ' +
  'Nếu get_signals báo sắp có tin lớn trong 4 giờ thì cảnh báo và khuyên chờ tin ra. ' +
  'Khi hỏi vì sao giá chạy, về Fed, CPI, việc làm, BOJ, ECB hay địa chính trị: gọi get_events; ngày nào không có trong đó thì nói là chưa có thông tin, không tự đoán lý do. ' +
  'Lệnh "đang chạy" là đã vào từ trước, không khuyên đuổi theo giá. ';
const BTC_PROMPT =
  'Các bộ tín hiệu mới chỉ backtest trên vàng, chưa có cho BTC. Khi được hỏi nên mua hay bán BTC: nói rõ điều đó, rồi đọc nến khung 4h, 1h kèm indicator và số liệu phái sinh để mô tả xu hướng, vùng giá quan trọng và điều kiện cần chờ; ' +
  'không đưa lệnh như một tín hiệu đã kiểm chứng, không dùng tỉ lệ thắng của vàng cho BTC. ' +
  'Funding BTC 0,0001 (0,01% mỗi 8 giờ) là mức cơ sở bình thường, không phải trần hay dấu hiệu long nóng; chỉ coi là nóng khi cao hơn hẳn mức đó. ' +
  'Khi hỏi về lịch Fed, CPI, việc làm, BOJ, ECB: gọi get_events; không có thông tin lý do BTC biến động thì nói thẳng, không tự đoán. ';
const DATA_FROM = {
  XAUUSDT: 'hợp đồng XAUUSDT (vàng) trên Binance Futures từ 11/12/2025',
  BTCUSDT: 'hợp đồng BTCUSDT (Bitcoin) trên Binance Futures: nến từ 15m trở lên và funding từ 9/2019, nến nhỏ hơn và số liệu 5 phút từ 11/12/2025',
};
const systemPrompt = (symbol) =>
  'Bạn là FX Advisor, trợ lý chuyên về ngoại hối và tài chính, nhưng vẫn trả lời các câu hỏi khác. ' +
  'Trả lời bằng ngôn ngữ của người dùng, ngắn gọn và rõ ràng, dạng văn bản thường, không dùng bảng hay tiêu đề markdown. ' +
  `Người dùng đang chọn mã ${symbol}; câu hỏi không nêu mã thì hiểu là mã này. Bạn có công cụ đọc dữ liệu ${DATA_FROM[symbol]}. ` +
  `Mọi con số về ${symbol} phải lấy từ công cụ, không đoán; nêu thời điểm của dữ liệu. ` +
  `Công cụ chỉ đọc được mã đang chọn. Hỏi về ${symbol === 'XAUUSDT' ? 'BTCUSDT' : 'XAUUSDT'} thì bảo người dùng đổi mã ở góc trên; mã khác nữa thì nói rõ là không có dữ liệu. Phần chat trước có thể nói về mã kia, đừng lẫn số. ` +
  (symbol === 'XAUUSDT' ? GOLD_PROMPT : BTC_PROMPT) +
  `Bây giờ là ${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16)} giờ Việt Nam (UTC+7); mọi mốc thời gian của công cụ cũng là UTC+7.`;

const $ = (id) => document.getElementById(id);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const markets = Object.fromEntries(Object.values(MARKETS).map((m) => [m.symbol, openMarket(app, m)]));
const toolRunners = Object.fromEntries(Object.keys(markets).map((name) => [name, createToolRunner(name, markets[name], () => (name === symbol ? livePrice : null), async () => {
  if (!signals) throw new Error('nến đang tải, thử lại sau vài giây');
  return signals.report();
})]));

const SYMBOL_KEY = 'fx-advisor-symbol';
let symbol = localStorage.getItem(SYMBOL_KEY);
if (!Object.hasOwn(MARKETS, symbol)) symbol = 'XAUUSDT';
$('symbol').value = symbol;
const status = {};

let history = [];
let controller = null;
let livePrice = null;
let stopPrice = null;
let signals = null;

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
  startPrice();
  signals?.stop();
  signals = null;
  if (!user) return;
  // Tín hiệu vàng vẫn được theo dõi khi đang xem BTC.
  updateMarket('XAUUSDT');
  if (symbol !== 'XAUUSDT') updateMarket(symbol);
});

$('symbol').addEventListener('change', (e) => {
  symbol = e.target.value;
  localStorage.setItem(SYMBOL_KEY, symbol);
  startPrice();
  setStatus(symbol, status[symbol] ?? '');
  if (symbol !== 'XAUUSDT') updateMarket(symbol);
  $('input').focus();
});

function startPrice() {
  stopPrice?.();
  showPrice(null);
  $('price-value').textContent = '…';
  $('price-change').textContent = '';
  stopPrice = auth.currentUser ? watchPrice(symbol, showPrice) : null;
}

function setStatus(name, text) {
  status[name] = text;
  if (name === symbol) $('sync-status').textContent = text;
}

async function updateMarket(name) {
  setStatus(name, 'Đang cập nhật nến…');
  try {
    await markets[name].refresh();
    setStatus(name, '');
    if (name === 'XAUUSDT' && auth.currentUser) startSignals();
  } catch (err) {
    // Lỗi dữ liệu không được chặn chat.
    console.error(err);
    setStatus(name, 'Chưa cập nhật được nến');
  }
}

function startSignals() {
  signals?.stop();
  signals = watchSignals(markets.XAUUSDT, {
    onUpdate: (state) => setStatus('XAUUSDT', state ? `4H: ${state.regime}` : 'Chưa tính được tín hiệu'),
    onSignal(signal) {
      const text = describeSignal(signal);
      render(addMessage('assistant signal', ''), text);
      $('messages').scrollTop = $('messages').scrollHeight;
      history.push({ role: 'assistant', content: text });
      notify(text.replaceAll('**', ''));
    },
  });
}

const canNotify = 'Notification' in window && 'serviceWorker' in navigator;
// Qua service worker vì Android và app đã cài trên iPhone không cho gọi new Notification().
async function notify(body) {
  if (!canNotify || Notification.permission !== 'granted') return;
  try {
    const worker = await navigator.serviceWorker.ready;
    await worker.showNotification('FX Advisor: tín hiệu XAUUSDT', { body, icon: 'icons/icon-192.png' });
  } catch (err) {
    console.error(err);
  }
}
const showNotifyButton = () => ($('notify').hidden = !canNotify || Notification.permission !== 'default');
$('notify').addEventListener('click', async () => {
  await Notification.requestPermission();
  showNotifyButton();
});
showNotifyButton();

function showPrice(tick) {
  livePrice = tick;
  $('price').classList.toggle('stale', !tick);
  if (!tick) return;
  const { price, changePercent } = tick;
  $('price-value').textContent = Number(price).toFixed(2);
  $('price-change').textContent = `${changePercent > 0 ? '+' : ''}${changePercent.toFixed(2)}%`;
  $('price-change').className = changePercent < 0 ? 'down' : 'up';
}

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

async function complete(key, tools, messages, signal, onText) {
  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: MODEL, stream: true, messages, tools }),
  });
  if (!res.ok) {
    throw new Error(
      { 401: 'DeepSeek key không hợp lệ.', 402: 'Tài khoản DeepSeek hết tiền.', 429: 'Gửi nhanh quá, đợi chút rồi thử lại.' }[res.status] ??
        `DeepSeek lỗi (${res.status}), thử lại sau.`,
    );
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  const message = { role: 'assistant', content: '', reasoning_content: '' };
  const calls = [];
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      const data = line.startsWith('data:') ? line.slice(5).trim() : '';
      if (!data || data === '[DONE]') continue;
      const delta = JSON.parse(data).choices?.[0]?.delta ?? {};
      message.reasoning_content += delta.reasoning_content ?? '';
      for (const part of delta.tool_calls ?? []) {
        const call = (calls[part.index] ??= { id: '', type: 'function', function: { name: '', arguments: '' } });
        call.id ||= part.id ?? '';
        call.function.name += part.function?.name ?? '';
        call.function.arguments += part.function?.arguments ?? '';
      }
      if (delta.content) onText((message.content += delta.content));
    }
  }
  if (calls.length) message.tool_calls = calls;
  return message;
}

async function streamReply(messages, signal, onText) {
  const { claims } = await auth.currentUser.getIdTokenResult();
  if (!claims.deepseekKey) throw new Error('Tài khoản này chưa được cấp quyền chat.');

  const asked = symbol; // đổi mã giữa chừng thì câu này vẫn trả lời theo mã lúc hỏi
  const thread = [{ role: 'system', content: systemPrompt(asked) }, ...messages];
  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const message = await complete(claims.deepseekKey, toolsFor(asked), thread, signal, onText);
    if (!message.tool_calls) {
      if (!message.content) throw new Error('DeepSeek không trả lời, thử lại.');
      return message.content;
    }
    thread.push(message);
    onText(`Đang đọc dữ liệu ${asked}…`);
    for (const call of message.tool_calls) {
      const content = await toolRunners[asked](call.function.name, call.function.arguments);
      thread.push({ role: 'tool', tool_call_id: call.id, content });
    }
  }
  throw new Error('Câu hỏi cần đọc quá nhiều dữ liệu, thử hỏi hẹp hơn.');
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
    // push thay vì gán lại, để giữ tín hiệu được báo trong lúc bot đang trả lời.
    if (!mine.signal.aborted) history.push({ role: 'user', content }, { role: 'assistant', content: reply });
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
