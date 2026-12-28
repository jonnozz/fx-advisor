import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js';
import { askAdvisor } from './advisor.js';
import { pickAI } from './ai/index.js';
import { SIGNALS_ID, addMessage, createConversation, openConversations, splitArchive } from './conversations.js';
import { connectEvents, describeRelease, watchReleases } from './events.js';
import { firebaseConfig } from './firebase-config.js';
import { watchPrice } from './live-price.js';
import { MARKETS, banLeft } from './market.js';
import { openMarket } from './market-store.js';
import { createToolRunner } from './market-tools.js';
import { describeSignal, watchSignals } from './signal-watch.js';
import { createStrategyBoard } from './strategy-board.js';
import { createSkillEditor } from './skill-editor.js';
import { RESERVED, expandSkill, openSkills } from './skills.js';

const $ = (id) => document.getElementById(id);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
connectEvents(app);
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

let livePrice = null;
let stopPrice = null;
let signals = null;
let stopReleases = null;

let store = null; // hội thoại của tài khoản đang đăng nhập
let skillStore = null;
let skills = [];
let conversations = [];
let fresh = createConversation(); // chat mới chưa gửi tin nào nên chưa lưu
let current = fresh;

// ---------- đăng nhập, dữ liệu ----------
onAuthStateChanged(auth, async (user) => {
  for (const conv of conversations) {
    conv.deleted = true; // câu đang trả lời dở của tài khoản trước không được ghi nữa
    conv.pending?.controller.abort();
  }
  conversations = [];
  setSkills([]);
  fresh = createConversation();
  store = user && openConversations(app, user.uid);
  skillStore = user && openSkills(app, user.uid);
  $('toast').hidden = true;
  $('login').hidden = !!user;
  $('workspace').hidden = !user;
  startPrice();
  signals?.stop();
  signals = null;
  stopReleases?.();
  stopReleases = user && watchReleases((event) => receiveRelease(event).catch(console.error));
  if (!user) {
    show(fresh);
    $('email').focus();
    return;
  }
  // Tín hiệu vàng vẫn được theo dõi khi đang xem BTC.
  updateMarket('XAUUSDT');
  if (symbol !== 'XAUUSDT') updateMarket(symbol);
  skillStore.list().then((list) => { if (auth.currentUser === user) setSkills(list.sort((a, b) => a.name.localeCompare(b.name))); }).catch(console.error);
  show(fresh);
  $('list-note').textContent = 'Đang tải…';
  await refreshList();
  if (auth.currentUser === user) route();
});

$('symbol').addEventListener('change', (e) => {
  selectSymbol(e.target.value);
  $('input').focus();
});

function selectSymbol(name) {
  if (name === symbol) return;
  symbol = name;
  $('symbol').value = name;
  localStorage.setItem(SYMBOL_KEY, name);
  startPrice();
  setStatus(name, status[name] ?? '');
  if (name !== 'XAUUSDT') updateMarket(name);
}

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
    const wait = banLeft();
    setStatus(name, wait ? `Binance tạm chặn mạng này, thử lại sau ${Math.ceil(wait / 60_000)} phút` : 'Chưa cập nhật được nến, sẽ thử lại');
    const user = auth.currentUser;
    setTimeout(() => {
      if (user && user === auth.currentUser && (name === 'XAUUSDT' || name === symbol)) updateMarket(name);
    }, wait + 30_000 + Math.random() * 30_000);
  }
}

function startSignals() {
  signals?.stop();
  signals = watchSignals(markets.XAUUSDT, {
    onUpdate: (state) => setStatus('XAUUSDT', state ? `4H: ${state.regime}` : 'Chưa tính được tín hiệu'),
    onSignal: (signal) => receiveSignal(signal).catch(console.error),
  });
}

const LAST_ALERT_KEY = 'fx-advisor-last-alert';
/** Tín hiệu và tin vừa ra vào chung một cuộc chat. Id theo bộ và giờ, nên nhiều máy cùng báo cũng chỉ lưu một tin. */
const receiveSignal = (signal) =>
  alertUser('FX Advisor: tín hiệu XAUUSDT', describeSignal(signal), `${signal.system.id}-${signal.trade.time}`, `Tín hiệu mới: ${signal.trade.side > 0 ? 'LONG' : 'SHORT'} XAUUSDT. Bấm để xem.`);

const receiveRelease = (event) => alertUser('FX Advisor: tin vừa ra', describeRelease(event), `news-${event.type}-${Date.parse(event.time)}`, 'Tin kinh tế vừa ra. Bấm để xem.');

async function alertUser(title, text, id, toast) {
  if (localStorage.getItem(LAST_ALERT_KEY) === id) return; // tải lại trang thì không báo lại
  localStorage.setItem(LAST_ALERT_KEY, id);
  notify(title, text.replaceAll('**', ''));
  $('toast').textContent = toast;
  $('toast').hidden = false;

  await listReady; // danh sách tải xong mới biết đã có cuộc chat tín hiệu chưa
  let conv = conversations.find((c) => c.id === SIGNALS_ID);
  if (!conv) conversations.push((conv = createConversation({ id: SIGNALS_ID, title: 'Tín hiệu và tin', symbol: 'XAUUSDT' })));
  await loadMessages(conv);
  if (conv.messages.some((m) => m.id === id)) return;
  append(conv, { id, role: 'assistant', kind: 'signal', content: text });
}

$('toast').addEventListener('click', () => go(SIGNALS_ID));

const canNotify = 'Notification' in window && 'serviceWorker' in navigator;
// Qua service worker vì Android và app đã cài trên iPhone không cho gọi new Notification().
async function notify(title, body) {
  if (!canNotify || Notification.permission !== 'granted') return;
  try {
    const worker = await navigator.serviceWorker.ready;
    await worker.showNotification(title, { body, icon: 'icons/icon-192.png' });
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

// ---------- danh sách chat ----------
let listReady = Promise.resolve();
const refreshList = () => (listReady = loadList());

async function loadList() {
  const from = store, before = new Set(conversations.filter((c) => c.stored));
  try {
    const saved = await from.list();
    if (from !== store) return;
    const local = new Map(conversations.map((c) => [c.id, c]));
    const found = new Set(saved.map((c) => c.id));
    conversations = saved.map((meta) => {
      const conv = local.get(meta.id);
      if (!conv) return meta;
      if (conv.updatedAt <= meta.updatedAt) Object.assign(conv, meta);
      return conv;
    });
    // Đã lưu từ trước mà không còn trên Firestore là đã xóa ở máy khác; còn lại là cuộc mới tạo, giữ nguyên.
    for (const conv of local.values()) if (!found.has(conv.id) && !before.has(conv) && !conv.deleted) conversations.push(conv);
    $('list-note').textContent = '';
    if (conversations.includes(current) && isStale(current)) await open(current.id);
  } catch (err) {
    console.error(err);
    if (from === store) $('list-note').textContent = 'Không tải được danh sách chat.';
  }
  renderList();
}

/** Máy khác đã thêm tin sau lần tải gần nhất. */
const isStale = (conv) => conv.stored && !conv.pending && conv.updatedAt > (conv.loadedAt ?? 0) && conv.messages?.every((m) => m.saved);

async function loadMessages(conv) {
  if (conv.messages && !isStale(conv)) return;
  const upTo = conv.updatedAt, saved = await store.messages(conv.id), ids = new Set(saved.map((m) => m.id));
  conv.messages = [...saved, ...(conv.messages ?? []).filter((m) => !m.saved && !ids.has(m.id))];
  conv.loadedAt = upTo;
}

const timeLabel = (ms) => {
  const date = new Date(ms), today = date.toDateString() === new Date().toDateString();
  return date.toLocaleString('vi-VN', today ? { hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: '2-digit' });
};

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function button(className, text, onClick) {
  const el = element('button', className, text);
  el.type = 'button';
  el.addEventListener('click', onClick);
  return el;
}

function listItem(conv) {
  const item = element('div', `item${conv.unread ? ' unread' : ''}`);
  const row = button('row', '', () => go(conv.id));
  row.setAttribute('aria-current', String(conv === current));
  row.append(element('b', '', conv.title || 'Không tên'), element('small', '', timeLabel(conv.updatedAt)), element('span', '', conv.pending ? 'Đang trả lời…' : conv.preview));
  const more = button('quiet more', '⋯', () => openMenu(conv, more));
  more.setAttribute('aria-label', `Tùy chọn cho ${conv.title}`);
  item.append(row, more);
  return item;
}

function renderList() {
  const word = $('search').value.trim().toLowerCase();
  const { recent, archived } = splitArchive(conversations.filter((c) => !word || `${c.title} ${c.preview}`.toLowerCase().includes(word)));
  $('recent').replaceChildren(...recent.map(listItem));
  $('archived').replaceChildren(...archived.map(listItem));
  $('archive').hidden = !archived.length;
  $('archive').querySelector('summary').textContent = `Lưu trữ (${archived.length})`;
  if (word && archived.length) $('archive').open = true;
}

$('search').addEventListener('input', renderList);
$('new-chat').addEventListener('click', () => go('new'));
$('back').addEventListener('click', () => go(''));
document.addEventListener('visibilitychange', () => { if (!document.hidden && store) refreshList(); });

let menuFor = null;
function openMenu(conv, anchor) {
  menuFor = conv;
  $('menu-archive').textContent = splitArchive(conversations).archived.includes(conv) ? 'Bỏ lưu trữ' : 'Lưu trữ';
  const menu = $('row-menu'), box = anchor.getBoundingClientRect();
  menu.showPopover();
  menu.style.left = `${Math.min(box.left, innerWidth - menu.offsetWidth - 8)}px`;
  menu.style.top = `${Math.min(box.bottom, innerHeight - menu.offsetHeight - 8)}px`;
}

async function changeMenuItem(run) {
  const conv = menuFor;
  $('row-menu').hidePopover();
  try {
    await run(conv);
  } catch (err) {
    console.error(err);
    alert('Chưa lưu được thay đổi, thử lại.');
  }
  renderList();
  $('title').textContent = current.title;
}
$('menu-rename').addEventListener('click', () => changeMenuItem(async (conv) => {
  const title = prompt('Tên mới', conv.title)?.trim().slice(0, 100);
  if (!title) return;
  await store.update(conv.id, { title });
  conv.title = title;
}));
$('menu-archive').addEventListener('click', () => changeMenuItem(async (conv) => {
  const archived = !splitArchive(conversations).archived.includes(conv);
  await store.update(conv.id, { archived });
  conv.archived = archived;
}));
$('menu-delete').addEventListener('click', () => changeMenuItem(async (conv) => {
  if (!confirm(`Xóa hẳn "${conv.title}"? Không lấy lại được.`)) return;
  conv.pending?.controller.abort();
  await store.remove(conv);
  conversations = conversations.filter((c) => c !== conv);
  if (conv === current) go('');
}));

// ---------- mở chat: #new là chat mới, #<id> là chat cũ, trống là danh sách (trên điện thoại) ----------
function go(id) {
  if (location.hash.slice(1) !== id) history.pushState(null, '', id ? `#${id}` : location.pathname);
  route();
}
window.addEventListener('hashchange', () => store && route());

function route() {
  const id = location.hash.slice(1);
  if (id && id !== 'new') return open(id);
  show(fresh);
  if (id) $('input').focus();
}

async function open(id) {
  const conv = conversations.find((c) => c.id === id);
  if (!conv) return go('');
  try {
    if (!conv.messages) $('messages').replaceChildren(element('div', 'msg pending', 'Đang tải chat…'));
    await loadMessages(conv);
  } catch (err) {
    console.error(err);
    if (location.hash.slice(1) === id) $('messages').replaceChildren(element('div', 'msg error', 'Không tải được chat này, thử mở lại.'));
    return;
  }
  if (location.hash.slice(1) !== id) return; // đã chuyển sang chat khác trong lúc tải
  if (Object.hasOwn(MARKETS, conv.symbol) && conv !== current) selectSymbol(conv.symbol);
  show(conv);
}

function show(conv) {
  current = conv;
  conv.unread = false;
  if (conv.id === SIGNALS_ID) $('toast').hidden = true;
  $('workspace').dataset.view = location.hash.length > 1 ? 'chat' : 'list';
  $('title').textContent = conv.title;
  $('messages').replaceChildren(...conv.messages.map((m) => messageNode(conv, m)));
  setInput(conv.draft ?? '');
  renderTail();
  scrollDown();
  renderList();
}

// ---------- tin nhắn ----------
const scrollDown = () => ($('messages').scrollTop = $('messages').scrollHeight);
const nearBottom = () => { const box = $('messages'); return box.scrollHeight - box.scrollTop - box.clientHeight < 80; };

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

function messageNode(conv, message) {
  const turn = element('div', `turn ${message.role}`), body = element('div', `msg ${message.role} ${message.kind ?? ''}`), actions = element('div', 'actions');
  if (message.role === 'user') body.textContent = message.content;
  else render(body, message.content);
  const copy = button('quiet', 'Sao chép', async () => {
    await navigator.clipboard.writeText(message.content);
    copy.textContent = 'Đã chép';
    setTimeout(() => (copy.textContent = 'Sao chép'), 1500);
  });
  if (message.steps?.length) turn.append(stepsNode(message.steps));
  actions.append(copy, button('quiet', message.role === 'user' ? 'Sửa ở nhánh mới' : 'Tách nhánh', () => fork(conv, message)));
  turn.append(body, actions);
  return turn;
}

/** Các bước bot đã làm, bấm để mở. */
function stepsNode(steps, open = false) {
  const box = element('details', 'steps');
  box.open = open;
  box.append(element('summary', '', `Bot đã làm ${steps.length} bước`), ...steps.map(({ title, lines }) => {
    const step = element('div', 'step');
    step.append(element('b', '', title), ...lines.map((line) => element('p', '', line)));
    return step;
  }));
  return box;
}

let tail = null; // câu đang trả lời, hoặc lỗi kèm nút thử lại
function renderTail() {
  tail?.remove();
  tail = null;
  const { pending, messages, error } = current;
  $('send').textContent = pending ? 'Dừng' : 'Gửi';
  if (pending) {
    tail = element('div', 'turn assistant live');
    tail.append(element('div'), element('div', 'msg assistant'));
    updateTail();
  } else if (messages.at(-1)?.role === 'user') {
    const conv = current;
    tail = element('div', 'msg error', error ?? 'Câu này chưa được trả lời.');
    tail.append(' ', button('quiet', 'Thử lại', () => answer(conv)));
  }
  if (tail) $('messages').append(tail);
}

function updateTail() {
  const { text, status: note, steps } = current.pending, [stepBox, body] = tail.children;
  if (steps.length !== stepBox.childElementCount) stepBox.replaceChildren(...steps.map((s) => element('div', 'steps', `✓ ${s.title}`)));
  body.classList.toggle('pending', !text || !!note);
  render(body, note || text);
}

/** Thêm tin, hiện lên nếu đang mở chat đó, rồi lưu. */
function append(conv, message) {
  const added = addMessage(conv, message);
  if (conv === current) {
    const stick = nearBottom();
    tail?.remove();
    tail = null;
    $('messages').append(messageNode(conv, added));
    if (stick || message.role === 'user') scrollDown();
  } else conv.unread = true;
  renderList();
  save(conv);
}

async function save(conv) {
  try {
    await store.save(conv);
    if (conversations.includes(conv)) $('list-note').textContent = '';
  } catch (err) {
    console.error(err);
    if (!conv.deleted) $('list-note').textContent = 'Chưa lưu được tin mới nhất, sẽ lưu lại ở lần nhắn sau.';
  }
}

/** Câu trả lời chạy theo từng chat, nên chuyển sang chat khác thì nó vẫn chạy tiếp và vẫn được lưu. */
async function answer(conv) {
  if (conv.pending) return;
  const mine = (conv.pending = { controller: new AbortController(), text: '', status: 'Đang trả lời…', steps: [] });
  const { signal } = mine.controller, asked = conv.symbol ?? symbol;
  const update = (change) => {
    if (signal.aborted) return;
    Object.assign(mine, change);
    if (conv !== current) return;
    const stick = nearBottom();
    updateTail();
    if (stick) scrollDown();
  };
  conv.error = null;
  if (conv === current) { renderTail(); scrollDown(); }
  renderList();

  let reply = '';
  try {
    const { claims } = await auth.currentUser.getIdTokenResult();
    const ai = pickAI(claims);
    if (!ai) throw new Error('Tài khoản này chưa được cấp quyền chat.');
    reply = await askAdvisor({
      ai, key: claims[ai.claim], symbol: asked, skills, messages: conv.messages, runTool: toolRunners[asked], signal,
      onText: (text) => update({ text, status: '' }),
      onStatus: (note) => update({ text: '', status: note }),
      onStep: (step) => update({ steps: [...mine.steps, step] }),
    });
    if (signal.aborted) reply = mine.text;
  } catch (err) {
    if (signal.aborted) reply = mine.text; // bấm Dừng thì giữ phần đã viết
    else console.error(err);
    conv.error = signal.aborted ? 'Đã dừng.' : err instanceof TypeError ? 'Lỗi mạng.' : err.message;
  }
  conv.pending = null;
  if (conv.deleted) return;
  if (reply) append(conv, { role: 'assistant', content: reply, ...(mine.steps.length && { steps: mine.steps }) });
  if (conv === current) renderTail();
  renderList();
}

/** Tạo chat mới từ một tin. Tin của bot: chép tới hết tin đó. Tin của mình: chép phần trước và đưa tin vào ô nhập để sửa. */
function fork(conv, message) {
  const mine = message.role === 'user', index = conv.messages.indexOf(message);
  const messages = conv.messages.slice(0, mine ? index : index + 1).map((m) => ({ ...m, id: crypto.randomUUID(), saved: false }));
  const branch = createConversation({ draft: mine ? message.content : '' });
  if (!messages.length) {
    fresh = branch;
    return go('new');
  }
  Object.assign(branch, { messages, title: `Nhánh: ${conv.title.replace(/^Nhánh: /, '')}`.slice(0, 100), symbol: conv.symbol, preview: conv.preview, forkedFrom: conv.id });
  conversations.push(branch);
  save(branch);
  go(branch.id);
}

function send(content) {
  const conv = current;
  const message = { role: 'user', content };
  const [, name, args] = content.match(/^\/([a-z0-9-]+)(?:\s+([\s\S]*))?$/) ?? [];
  if (name) {
    if (Object.hasOwn(RESERVED, name)) return runCommand(name);
    const skill = skills.find((s) => s.name === name);
    if (!skill) return showSlashNote(`Không có skill /${name}. Gõ /skills để thêm.`);
    message.prompt = expandSkill(skill, args?.trim() ?? '');
  }
  setInput('');
  conv.draft = '';
  conv.symbol = symbol;
  if (conv === fresh) {
    fresh = createConversation();
    conv.title = content.replace(/\s+/g, ' ').slice(0, 60);
    conversations.push(conv);
    history.replaceState(null, '', `#${conv.id}`);
    $('workspace').dataset.view = 'chat';
    $('title').textContent = conv.title;
  }
  append(conv, message);
  answer(conv);
}

$('chat-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (current.pending) return current.pending.controller.abort();
  const content = $('input').value.trim();
  if (content) send(content);
});

// ---------- ô nhập và menu / ----------
const skillEditor = createSkillEditor({ getSkills: () => skills, getStore: () => skillStore, onChange: setSkills, onUse(skill) {
  if ($('workspace').dataset.view === 'list') go('new'); // điện thoại đang ở danh sách
  pick(skill);
} });
$('open-skills').addEventListener('click', () => skillEditor.open());
const board = createStrategyBoard({ getSymbol: () => symbol, getMarket: (name) => markets[name] });
$('open-board').addEventListener('click', () => board.open());

function runCommand(name) {
  setInput('');
  current.draft = '';
  if (name === 'new') go('new');
  if (name === 'skills') skillEditor.open();
}

function setSkills(list) {
  skills = list;
  $('open-skills').textContent = list.length ? `Skill (${list.length})` : 'Skill';
}

let options = [];
let selected = 0;
function setInput(text) {
  const input = $('input');
  input.value = text;
  input.style.height = 'auto';
  input.style.height = text ? `${input.scrollHeight + 2}px` : '';
  updateSlash();
}

function updateSlash() {
  const word = $('input').value.match(/^\/([a-z0-9-]*)$/i)?.[1].toLowerCase();
  const all = [...skills, ...Object.entries(RESERVED).map(([name, description]) => ({ name, description }))];
  options = word === undefined ? [] : all.filter((o) => o.name.includes(word)).sort((a, b) => b.name.startsWith(word) - a.name.startsWith(word));
  selected = 0;
  renderSlash();
}

function renderSlash() {
  $('slash').hidden = !options.length;
  $('slash').replaceChildren(...options.map((o, i) => {
    const row = button('row', '', () => pick(o));
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', String(i === selected));
    row.append(element('b', '', `/${o.name}`), element('small', '', o.description));
    return row;
  }));
  $('slash').querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
}

function showSlashNote(text) {
  $('slash').hidden = false;
  $('slash').replaceChildren(element('p', 'note', text));
}

function pick(option) {
  if (Object.hasOwn(RESERVED, option.name)) return runCommand(option.name);
  setInput(`/${option.name} `);
  current.draft = $('input').value;
  $('input').focus();
}

$('input').addEventListener('input', () => {
  setInput($('input').value);
  current.draft = $('input').value;
});
$('input').addEventListener('keydown', (e) => {
  if (e.isComposing) return; // Enter khi đang gõ dấu tiếng Việt không gửi tin
  if (options.length) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      selected = (selected + step + options.length) % options.length;
      return renderSlash();
    }
    if (e.key === 'Escape') {
      options = [];
      return renderSlash();
    }
    // Đã gõ đủ tên skill thì Enter gửi luôn, chưa đủ thì điền nốt tên.
    if (e.key === 'Tab' || (e.key === 'Enter' && $('input').value !== `/${options[selected].name}`)) {
      e.preventDefault();
      return pick(options[selected]);
    }
  }
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (!current.pending) $('chat-form').requestSubmit();
  }
});
