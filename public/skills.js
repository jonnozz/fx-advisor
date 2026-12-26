// Skill là một file markdown: phần đầu ghi name và description, phần sau là hướng dẫn cho bot. Lưu ở users/{uid}/skills/{name}.
import { collection, deleteDoc, doc, getDocs, getFirestore, setDoc } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore-lite.js';

export const RESERVED = { new: 'Mở chat mới', skills: 'Quản lý skill' };
const MAX_LENGTH = 100_000;

export const TEMPLATE = `---
name: ke-hoach-ngay
description: Lập kế hoạch giao dịch trong ngày cho mã đang chọn. Dùng khi hỏi kế hoạch hôm nay hoặc nên chú ý gì.
---

Lập kế hoạch cho hôm nay theo thứ tự:

1. Xu hướng khung 4h và 1h.
2. Vùng hỗ trợ, kháng cự gần nhất.
3. Tin lớn sắp ra.
4. Điều kiện nào thì vào lệnh, điều kiện nào thì đứng ngoài.

Trả lời tối đa 10 dòng. Yêu cầu thêm: $ARGUMENTS
`;

/** Đọc file .md. Thiếu phần đầu thì lấy tên file làm name và dòng chữ đầu tiên làm description. */
export function parseSkill(source, fileName = '') {
  const text = source.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n').trim();
  const parts = text.match(/^---\n([\s\S]*?)\n---(?:\n([\s\S]*))?$/);
  const [head, body] = parts ? [parts[1], parts[2] ?? ''] : ['', text];
  const fields = {};
  let key;
  for (const line of head.split('\n')) {
    const pair = line.match(/^([\w-]+):\s*(.*)$/);
    if (pair) fields[(key = pair[1])] = pair[2].replace(/^[>|][+-]?$/, '');
    else if (key && line.trim()) fields[key] = `${fields[key]} ${line.trim()}`.trim();
  }
  const clean = (v = '') => v.trim().replace(/^(['"])(.*)\1$/, '$2');
  const name = (clean(fields.name) || fileName.replace(/\.(md|markdown|txt)$/i, '')).toLowerCase().replace(/[\s_]+/g, '-');
  const description = clean(fields.description) || (body.split('\n').find((l) => l.trim()) ?? '').replace(/^#+\s*/, '').slice(0, 200);
  if (!/^[a-z0-9][a-z0-9-]{0,49}$/.test(name)) throw new Error('name chỉ gồm chữ thường không dấu, số và dấu gạch ngang, tối đa 50 ký tự.');
  if (Object.hasOwn(RESERVED, name)) throw new Error(`/${name} là lệnh có sẵn, đặt tên khác.`);
  if (!body.trim()) throw new Error('Skill chưa có nội dung hướng dẫn.');
  if (text.length > MAX_LENGTH) throw new Error('Skill dài quá 100.000 ký tự.');
  const full = head ? text : `---\nname: ${name}\ndescription: ${description}\n---\n\n${text}`;
  return { name, description, body: body.trim(), text: full, auto: clean(fields['disable-model-invocation']) !== 'true' };
}

/** Nội dung gửi cho bot khi người dùng gõ /skill. $ARGUMENTS được thay bằng phần gõ sau tên. */
export function expandSkill(skill, args) {
  const body = skill.body.replaceAll('$ARGUMENTS', () => args || '(không có)');
  const extra = args && !skill.body.includes('$ARGUMENTS') ? `\n\nYêu cầu kèm theo: ${args}` : '';
  return `Tôi gọi skill /${skill.name}. Làm theo hướng dẫn sau:\n<skill>\n${body}\n</skill>${extra}`;
}

export function openSkills(app, uid) {
  const root = collection(getFirestore(app), 'users', uid, 'skills');
  return {
    async list() {
      return (await getDocs(root)).docs.flatMap((d) => {
        try {
          return [parseSkill(d.data().text)];
        } catch (err) {
          console.error(d.id, err);
          return [];
        }
      });
    },
    save: (skill) => setDoc(doc(root, skill.name), { text: skill.text, updatedAt: Date.now() }),
    remove: (name) => deleteDoc(doc(root, name)),
  };
}
