// Lưu hội thoại của từng tài khoản: users/{uid}/conversations/{id} và subcollection messages.
// DeepSeek không giữ hội thoại, mỗi lần hỏi app phải gửi lại các tin trước.
import { collection, doc, getDocs, getFirestore, orderBy, query, updateDoc, writeBatch } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore-lite.js';

export const SIGNALS_ID = 'signals'; // cuộc chat riêng chứa mọi tín hiệu app đã báo
const KEEP_RECENT = 30;
const IDLE_MS = 14 * 86_400_000;
const BATCH = 400; // Firestore cho tối đa 500 thao tác mỗi lần ghi

export function createConversation(fields = {}) {
  const now = Date.now();
  return { id: crypto.randomUUID(), title: '', preview: '', archived: null, createdAt: now, updatedAt: now, messages: [], stored: false, ...fields };
}

export function addMessage(conv, { id = crypto.randomUUID(), ...message }) {
  const at = Math.max(Date.now(), (conv.messages.at(-1)?.at ?? 0) + 1);
  const added = { id, at, ...message };
  conv.messages.push(added);
  conv.updatedAt = at;
  conv.archived = null; // có tin mới thì ra khỏi mục lưu trữ
  conv.preview = message.content.replaceAll('**', '').replace(/\s+/g, ' ').slice(0, 90);
  return added;
}

/**
 * Chia danh sách thành gần đây và lưu trữ. archived: true/false là người dùng tự chọn,
 * null là tự động: quá 14 ngày không dùng hoặc ngoài 30 cuộc mới nhất thì vào lưu trữ. Không xóa gì.
 */
export function splitArchive(list, now = Date.now()) {
  const recent = [], archived = [];
  let kept = 0;
  for (const c of [...list].sort((a, b) => (b.id === SIGNALS_ID) - (a.id === SIGNALS_ID) || b.updatedAt - a.updatedAt)) {
    const auto = c.archived === null && c.id !== SIGNALS_ID;
    if (auto ? kept >= KEEP_RECENT || now - c.updatedAt > IDLE_MS : c.archived) archived.push(c);
    else recent.push(c);
    if (auto) kept++;
  }
  return { recent, archived };
}

export function openConversations(app, uid) {
  const db = getFirestore(app);
  const root = collection(db, 'users', uid, 'conversations');
  const messagesOf = (id) => collection(root, id, 'messages');

  async function write(conv) {
    const fresh = conv.messages.filter((m) => !m.saved);
    const { symbol = null, updatedAt, archived, preview, title, createdAt, forkedFrom = null } = conv;
    // Tên chỉ ghi lúc tạo, để không đè lên tên vừa đổi ở máy khác.
    const meta = { symbol, updatedAt, archived, preview, ...(!conv.stored && { title, createdAt, forkedFrom }) };
    for (let i = 0; i < fresh.length; i += BATCH) {
      if (conv.deleted) return;
      const part = fresh.slice(i, i + BATCH), batch = writeBatch(db);
      batch.set(doc(root, conv.id), meta, { merge: true });
      for (const { id, saved, ...data } of part) batch.set(doc(messagesOf(conv.id), id), data);
      await batch.commit();
      conv.stored = true;
      for (const m of part) m.saved = true;
    }
    conv.loadedAt = updatedAt;
  }

  return {
    async list() {
      return (await getDocs(root)).docs.map((d) => ({ title: '', preview: '', archived: null, updatedAt: 0, ...d.data(), id: d.id, stored: true }));
    },
    async messages(id) {
      return (await getDocs(query(messagesOf(id), orderBy('at')))).docs.map((d) => ({ ...d.data(), id: d.id, saved: true }));
    },
    /** Ghi các tin chưa lưu, lần lượt từng lần; lần trước lỗi thì lần này ghi bù. */
    save: (conv) => (conv.saving = (conv.saving ?? Promise.resolve()).catch(() => {}).then(() => write(conv))),
    update: (id, fields) => updateDoc(doc(root, id), fields),
    async remove(conv) {
      conv.deleted = true;
      await conv.saving?.catch(() => {});
      const { docs } = await getDocs(messagesOf(conv.id));
      for (let i = 0; i < docs.length; i += BATCH) {
        const batch = writeBatch(db);
        for (const d of docs.slice(i, i + BATCH)) batch.delete(d.ref);
        await batch.commit();
      }
      await writeBatch(db).delete(doc(root, conv.id)).commit();
    },
  };
}
