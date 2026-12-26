// Hộp quản lý skill: danh sách, sửa, nhập và tải file .md.
import { TEMPLATE, parseSkill } from './skills.js';

const $ = (id) => document.getElementById(id);

/** getSkills(): danh sách hiện có. store: openSkills(). onChange(skills) khi danh sách đổi. */
export function createSkillEditor({ getSkills, getStore, onChange }) {
  let editing = null; // tên skill đang sửa, null là skill mới
  let original = '';

  const dirty = () => $('skill-text').value !== original;
  const mayLeave = () => !dirty() || confirm('Bỏ phần đang sửa chưa lưu?');

  function edit(skill) {
    editing = skill?.name ?? null;
    original = $('skill-text').value = skill?.text ?? TEMPLATE;
    $('skill-error').textContent = '';
    $('skill-delete').hidden = $('skill-export').hidden = !skill;
    renderList();
  }

  function renderList() {
    $('skill-list').replaceChildren(...getSkills().map((skill) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'row';
      button.setAttribute('aria-current', String(skill.name === editing));
      const name = document.createElement('b'), description = document.createElement('small');
      name.textContent = `/${skill.name}`;
      description.textContent = skill.description;
      button.append(name, description);
      button.addEventListener('click', () => mayLeave() && edit(skill));
      return button;
    }));
  }

  async function attempt(run) {
    $('skill-error').textContent = '';
    try {
      await run();
    } catch (err) {
      console.error(err);
      $('skill-error').textContent = err.message;
    }
  }

  async function save(skill, replaces = null) {
    const others = getSkills().filter((s) => s.name !== replaces);
    if (others.some((s) => s.name === skill.name) && !confirm(`Đã có /${skill.name}, ghi đè?`)) return false;
    await getStore().save(skill);
    if (replaces && replaces !== skill.name) await getStore().remove(replaces);
    onChange([...others.filter((s) => s.name !== skill.name), skill].sort((a, b) => a.name.localeCompare(b.name)));
    return true;
  }

  $('skill-new').addEventListener('click', () => mayLeave() && edit(null));
  $('skill-save').addEventListener('click', () => attempt(async () => {
    const skill = parseSkill($('skill-text').value);
    if (await save(skill, editing)) edit(skill);
  }));
  $('skill-delete').addEventListener('click', () => attempt(async () => {
    if (!confirm(`Xóa /${editing}?`)) return;
    await getStore().remove(editing);
    onChange(getSkills().filter((s) => s.name !== editing));
    edit(null);
  }));
  $('skill-export').addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([original], { type: 'text/markdown' }));
    link.download = `${editing}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  $('skill-import').addEventListener('change', (e) => attempt(async () => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!mayLeave()) return;
    for (const file of files) {
      const skill = parseSkill(await file.text(), file.name);
      if (await save(skill)) edit(skill);
    }
  }));
  $('skill-close').addEventListener('click', () => mayLeave() && $('skills').close());
  $('skills').addEventListener('cancel', (e) => { if (!mayLeave()) e.preventDefault(); });

  return { open() { edit(getSkills()[0]); $('skills').showModal(); } };
}
