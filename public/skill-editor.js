// Hộp quản lý skill, gồm hai màn: danh sách và form thêm/sửa.
import { TEMPLATE, formatSkill, parseSkill, toName } from './skills.js';

const $ = (id) => document.getElementById(id);

/** getSkills(): danh sách hiện có. getStore(): openSkills(). onChange(skills) khi danh sách đổi. onUse(skill) khi bấm Dùng. */
export function createSkillEditor({ getSkills, getStore, onChange, onUse }) {
  let editing = null; // skill đang sửa, null là thêm mới
  let original = '';

  const read = () => ({
    name: toName($('skill-name').value), description: $('skill-description').value, auto: $('skill-auto').checked,
    body: $('skill-body').value, extra: editing?.extra,
  });
  const snapshot = () => JSON.stringify([$('skill-name').value, read()]);
  const mayLeave = () => $('skill-form').hidden || snapshot() === original || confirm('Bỏ phần đang sửa chưa lưu?');

  function fill({ name, description, auto, body }) {
    $('skill-name').value = name;
    $('skill-description').value = description;
    $('skill-auto').checked = auto;
    $('skill-body').value = body;
    showSlug();
  }

  function showSlug() {
    const name = toName($('skill-name').value);
    $('skill-slug').textContent = name && `Gọi bằng /${name}`;
  }

  function showList(note = '') {
    const skills = getSkills();
    $('skill-form').hidden = true;
    $('skill-browse').hidden = false;
    $('skill-count').textContent = `Skill của bạn (${skills.length})`;
    $('skill-note').textContent = note || (skills.length ? '' : 'Chưa có skill nào. Bấm Thêm skill để tạo cái đầu tiên.');
    $('skill-list').replaceChildren(...skills.map(card));
  }

  function showForm(skill) {
    editing = skill;
    fill(skill ?? { name: '', description: '', auto: true, body: '' });
    original = snapshot();
    $('skill-heading').textContent = skill ? `Sửa /${skill.name}` : 'Thêm skill';
    $('skill-error').textContent = '';
    $('skill-sample').hidden = !!skill;
    $('skill-delete').hidden = $('skill-export').hidden = !skill;
    $('skill-browse').hidden = true;
    $('skill-form').hidden = false;
    $('skill-name').focus();
  }

  function card(skill) {
    const box = document.createElement('div'), name = document.createElement('b'), description = document.createElement('p'), actions = document.createElement('div');
    box.className = 'card';
    name.textContent = `/${skill.name}`;
    description.textContent = skill.description;
    const action = (label, className, run) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `quiet ${className}`;
      button.textContent = label;
      button.setAttribute('aria-label', `${label} ${skill.name}`);
      button.addEventListener('click', run);
      return button;
    };
    actions.append(
      action('Dùng', '', () => { $('skills').close(); onUse(skill); }),
      action('Sửa', '', () => showForm(skill)),
      action('Xóa', 'danger', () => remove(skill, 'skill-note')),
    );
    box.append(name, description, actions);
    return box;
  }

  async function attempt(errorId, run) {
    $(errorId).textContent = '';
    try {
      await run();
    } catch (err) {
      console.error(err);
      $(errorId).textContent = err.code ? 'Chưa lưu được, kiểm tra mạng rồi thử lại.' : err.message;
    }
  }

  const remove = (skill, errorId) => attempt(errorId, async () => {
    if (!confirm(`Xóa /${skill.name}?`)) return;
    await getStore().remove(skill.name);
    onChange(getSkills().filter((s) => s.name !== skill.name));
    showList(`Đã xóa /${skill.name}.`);
  });

  async function save(skill, replaces) {
    const others = getSkills().filter((s) => s.name !== replaces);
    if (others.some((s) => s.name === skill.name) && !confirm(`Đã có /${skill.name}, ghi đè?`)) return false;
    await getStore().save(skill);
    if (replaces && replaces !== skill.name) await getStore().remove(replaces);
    onChange([...others.filter((s) => s.name !== skill.name), skill].sort((a, b) => a.name.localeCompare(b.name)));
    return true;
  }

  $('skill-name').addEventListener('input', showSlug);
  $('skill-new').addEventListener('click', () => showForm(null));
  $('skill-sample').addEventListener('click', () => mayLeave() && fill(TEMPLATE));
  $('skill-cancel').addEventListener('click', () => mayLeave() && showList());
  $('skill-delete').addEventListener('click', () => remove(editing, 'skill-error'));
  $('skill-form').addEventListener('submit', (e) => {
    e.preventDefault();
    attempt('skill-error', async () => {
      const values = read();
      if (!values.name) throw new Error('Nhập tên cho skill.');
      if (!values.description.trim()) throw new Error('Nhập ô Dùng khi nào, để bot biết lúc nào cần skill này.');
      const skill = parseSkill(formatSkill(values));
      if (await save(skill, editing?.name)) showList(`Đã lưu /${skill.name}.`);
    });
  });
  $('skill-export').addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([editing.text], { type: 'text/markdown' }));
    link.download = `${editing.name}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  $('skill-import').addEventListener('change', (e) => attempt('skill-note', async () => {
    const files = [...e.target.files], done = [];
    e.target.value = '';
    for (const file of files) {
      const skill = parseSkill(await file.text(), file.name);
      if (await save(skill)) done.push(`/${skill.name}`);
      showList(done.length ? `Đã nhập ${done.join(', ')}.` : '');
    }
  }));
  $('skill-close').addEventListener('click', () => $('skills').close());
  // Esc ở form thì về danh sách, ở danh sách thì đóng.
  $('skills').addEventListener('cancel', (e) => {
    if (e.target !== $('skills') || $('skill-form').hidden) return;
    e.preventDefault();
    if (mayLeave()) showList();
  });

  return { open() { showList(); $('skills').showModal(); } };
}
