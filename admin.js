'use strict';
const $ = (id) => document.getElementById(id);
const say = (t) => { $('msg').textContent = t; };
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const check = (r) => { if (r.error) throw r.error; return r.data; };
const fail = (e) => say(e.code === '23503' ? 'Delete what is inside it first.' : e.code === '23505' ? 'That name or code already exists.' : 'Error: ' + e.message);
const form = $('form');
const KINDS = [['video', 'YouTube video'], ['doc', 'Document'], ['questions', 'Practice questions'], ['memo', 'Practice memo'], ['paper', 'Past paper'], ['exam', 'Exam practice']];
let data = {}, tab = 'Materials', editing = null;
const subj = (slug) => data.courses.find((c) => c.slug === slug);
const where = () => data.courses.flatMap((c) => [[c.slug + '|', `${c.code}: whole subject`],
  ...data.topics.filter((t) => t.course === c.slug).map((t) => [`${c.slug}|${t.id}`, `${c.code}: ${t.name}`])]);

// field: [name, label, type, options]
const TABS = {
  Materials: {table: 'items', rows: () => data.items.filter((i) => i.kind !== 'banner'),
    label: (i) => `${subj(i.course)?.code || ''} ${i.kind}: ${i.title}`,
    fields: () => [['kind', 'Type', 'select', KINDS], ['where', 'Subject and topic', 'select', where()], ['title', 'Title'], ['link', 'YouTube link (videos only)'], ['file', 'PDF file (all other types)', 'file']]},
  Posters: {table: 'items', rows: () => data.items.filter((i) => i.kind === 'banner'), label: (i) => i.title,
    fields: () => [['title', 'Title'], ['file', 'Image (JPG, PNG or WebP)', 'file']]},
  Topics: {table: 'topics', rows: () => data.topics, label: (t) => `${subj(t.course)?.code}: ${t.name}`,
    fields: () => [['course', 'Subject', 'select', data.courses.map((c) => [c.slug, c.name + ' ' + c.code])], ['name', 'Topic name']]},
  Subjects: {table: 'courses', key: 'slug', rows: () => data.courses, label: (c) => `${c.code} ${c.name}`,
    fields: () => [['name', 'Subject name'], ['code', 'Code, for example PS12'], ['category_id', 'Category', 'select', data.categories.map((c) => [c.id, c.name])], ['outcomes', 'Learning outcomes (one per line)', 'area']]},
  Categories: {table: 'categories', rows: () => data.categories, label: (c) => c.name, fields: () => [['name', 'Category name']]}
};

function draw() {
  const t = TABS[tab], key = t.key || 'id';
  $('nav').replaceChildren(...Object.keys(TABS).map((n) => {
    const b = el('button', {type: 'button', textContent: n, onclick: () => { tab = n; editing = null; say(''); draw(); }});
    b.setAttribute('aria-pressed', String(n === tab));
    return b;
  }));
  form.replaceChildren(el('h2', {textContent: (editing ? 'Edit ' : 'Add to ') + tab}), ...t.fields().map(([name, label, type, options]) => {
    const input = type === 'select' ? el('select', {name}, ...options.map(([v, text]) => new Option(text, v)))
      : type === 'area' ? el('textarea', {name, rows: 6, maxLength: 3000})
      : el('input', {name, type: type || 'text'});
    if (editing && type !== 'file') {
      const v = name === 'where' ? `${editing.course}|${editing.topic_id || ''}`
        : name === 'link' ? (editing.kind === 'video' ? 'https://youtu.be/' + editing.value : '') : editing[name];
      input.value = v ?? '';
    }
    return el('label', {}, label, input);
  }), el('button', {className: 'btn', textContent: 'Save'}),
  el('button', {type: 'button', textContent: 'Cancel', onclick: () => { editing = null; draw(); }}));
  const rows = t.rows();
  $('list').replaceChildren(...(rows.length ? rows.map((r) => el('div', {className: 'row'}, el('span', {textContent: t.label(r)}),
    el('span', {},
      el('button', {textContent: 'Edit', onclick: () => { editing = r; draw(); form.scrollIntoView(); }}),
      el('button', {textContent: 'Delete', onclick: () => remove(t, key, r)})))) : [el('p', {textContent: 'Nothing here yet.'})]));
}
async function refresh() {
  const names = ['categories', 'courses', 'topics', 'items'];
  const res = await Promise.all(names.map((n) => db.from(n).select('*').order(n === 'courses' ? 'name' : 'id')));
  res.forEach((r, i) => { data[names[i]] = check(r); });
  draw();
}
async function remove(t, key, r) {
  if (!confirm('Delete ' + t.label(r) + '?')) return;
  try {
    if (!check(await db.from(t.table).delete().eq(key, r[key]).select()).length) throw new Error('Not allowed.');
    if (t.table === 'items' && r.kind !== 'video') await db.storage.from('files').remove([r.value]);
    editing = null; await refresh(); say('Deleted.');
  } catch (e) { fail(e); }
}
async function upload(file, image) {
  const types = image ? {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp'} : {'application/pdf': 'pdf'};
  if (!file || !types[file.type] || file.size > 20 * 1024 * 1024) throw new Error(`Choose ${image ? 'an image' : 'a PDF'} up to 20 MB.`);
  const name = `${crypto.randomUUID()}.${types[file.type]}`;
  say('Uploading');
  check(await db.storage.from('files').upload(name, file));
  return name;
}
form.onsubmit = async (e) => {
  e.preventDefault();
  const t = TABS[tab], key = t.key || 'id', f = form.elements, row = {};
  const button = form.querySelector('.btn');
  button.disabled = true;
  let uploaded = null;
  try {
    for (const [name] of t.fields()) {
      if (['file', 'link', 'where'].includes(name)) continue;
      row[name] = f.namedItem(name).value.trim();
      if (!row[name] && name !== 'outcomes') throw new Error('Fill in all the fields.');
    }
    if (tab === 'Subjects') {
      row.code = row.code.toUpperCase();
      row.category_id = Number(row.category_id);
      if (!editing) row.slug = `${row.name}-${row.code}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }
    if (t.table === 'items') {
      if (tab === 'Posters' && !editing && TABS.Posters.rows().length >= 15) throw new Error('You already have 15 posters. Delete one first.');
      if (tab === 'Posters') row.kind = 'banner';
      else {
        const [course, topic] = f.where.value.split('|');
        if (!course) throw new Error('Add a subject first.');
        const whole = ['paper', 'exam'].includes(row.kind);
        if (!whole && !topic) throw new Error('Choose a topic for this type.');
        Object.assign(row, {course, topic_id: whole ? null : Number(topic)});
      }
      const wasVideo = editing?.kind === 'video';
      if (row.kind === 'video') {
        row.value = (f.link.value.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || [])[1];
        if (!row.value) throw new Error('Paste a valid YouTube link.');
      } else if (f.file.files[0] || !editing || wasVideo) {
        row.value = uploaded = await upload(f.file.files[0], row.kind === 'banner');
      }
    }
    const q = editing ? db.from(t.table).update(row).eq(key, editing[key]) : db.from(t.table).insert(row);
    check(await q.select().single());
    if (editing && t.table === 'items' && editing.kind !== 'video' && row.value && row.value !== editing.value) await db.storage.from('files').remove([editing.value]);
    uploaded = null; editing = null;
    await refresh(); say('Saved.');
  } catch (err) {
    if (uploaded) await db.storage.from('files').remove([uploaded]);
    button.disabled = false;
    fail(err);
  }
};
async function start() {
  const {data: {session}} = await db.auth.getSession();
  const admin = session ? check(await db.rpc('is_admin')) === true : false;
  $('login').hidden = admin;
  $('dash').hidden = !admin;
  if (session && !admin) { await db.auth.signOut(); say('This account is not an admin.'); }
  if (admin) await refresh();
}
$('login').onsubmit = async (e) => {
  e.preventDefault();
  const f = e.target;
  const {error} = await db.auth.signInWithPassword({email: f.email.value, password: f.password.value});
  f.password.value = '';
  if (error) say('Sign-in failed. Check your details.'); else { say(''); start().catch(fail); }
};
$('out').onclick = async () => { await db.auth.signOut(); location.reload(); };
if (db) start().catch(fail); else say('Add your Supabase URL and key in config.js.');
