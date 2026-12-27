'use strict';
const $ = (id) => document.getElementById(id);
const say = (t) => { $('msg').textContent = t; };
const add = $('add'), addCourse = $('addCourse'), addCat = $('addCat');
const check = (res) => { if (res.error) throw res.error; return res.data; };

let editing = null;
function rows(box, list, label, remove, edit) {
  $(box).replaceChildren(...list.map((r) => {
    const row = document.createElement('div'), name = document.createElement('span'), del = document.createElement('button');
    row.className = 'row';
    name.textContent = label(r);
    del.textContent = 'Delete';
    del.disabled = !db;
    del.onclick = async () => {
      if (!confirm('Delete ' + label(r) + '?')) return;
      try { await remove(r); say('Deleted.'); await refresh(); }
      catch (e) { say(e.code === '23503' ? 'Delete what is inside it first.' : e.message); }
    };
    row.append(name, del);
    if (edit) {
      const b = document.createElement('button');
      b.textContent = 'Edit';
      b.onclick = () => edit(r);
      del.before(b);
    }
    return row;
  }));
}

async function refresh() {
  const get = async (t, col) => check(await db.from(t).select('*').order(col));
  const [cats, courses, items] = await Promise.all([get('categories', 'id'), get('courses', 'name'), get('items', 'id')]);
  add.course.replaceChildren(...courses.map((c) => new Option(c.name, c.slug)));
  addCourse.category.replaceChildren(...cats.map((c) => new Option(c.name, c.id)));
  rows('list', items, (r) => `${r.kind}: ${r.title}`, async (r) => {
    if (r.kind !== 'video') check(await db.storage.from('files').remove([r.value]));
    check(await db.from('items').delete().eq('id', r.id));
  });
  rows('courses', courses, (c) => `${c.code} ${c.name}`, async (c) => check(await db.from('courses').delete().eq('slug', c.slug)), (c) => {
    editing = c.slug;
    const f = addCourse.elements;
    f.title.value = c.name; f.code.value = c.code; f.category.value = c.category_id; f.units.value = c.units;
    addCourse.scrollIntoView();
    say('Editing ' + c.name + '. Change the fields, then save.');
  });
  rows('cats', cats, (c) => c.name, async (c) => check(await db.from('categories').delete().eq('id', c.id)));
}

async function save(form, table, row) {
  try { check(await db.from(table).insert(row)); form.reset(); say('Added.'); await refresh(); }
  catch (e) { say(e.code === '23505' ? 'That name or code already exists.' : e.message); }
}
addCat.onsubmit = (e) => { e.preventDefault(); save(addCat, 'categories', {name: addCat.title.value.trim()}); };
addCourse.onsubmit = (e) => {
  e.preventDefault();
  const name = addCourse.elements.title.value.trim();
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const f = addCourse.elements;
  const row = {name, code: f.code.value.trim().toUpperCase(), category_id: Number(f.category.value), units: f.units.value.trim()};
  if (editing) update(editing, row); else save(addCourse, 'courses', {slug, ...row});
};
addCourse.onreset = () => { editing = null; };
async function update(slug, row) {
  try {
    check(await db.from('courses').update(row).eq('slug', slug).select().single());
    addCourse.reset(); say('Saved.'); await refresh();
  } catch (e) { say(e.code === '23505' ? 'That code is already used.' : e.message); }
}

async function start() {
  const {data: {session}} = await db.auth.getSession();
  let admin = false;
  if (session) admin = (await db.rpc('is_admin')).data === true;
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
  if (error) say('Sign-in failed. Check your details.'); else { say(''); start(); }
};
$('out').onclick = async () => { await db.auth.signOut(); start(); };

add.onsubmit = async (e) => {
  e.preventDefault();
  const kind = add.kind.value;
  let value, uploaded = false;
  try {
    if (kind !== 'banner' && !add.course.value) throw new Error('Add a subject first.');
    if (kind === 'video') {
      value = (add.link.value.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/) || [])[1];
      if (!value) throw new Error('Paste a valid YouTube link.');
    } else {
      const file = add.file.files[0];
      const types = kind === 'doc' ? {'application/pdf': 'pdf'} : {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp'};
      if (!file || !types[file.type] || file.size > 20 * 1024 * 1024) throw new Error('Choose the right file type, up to 20 MB.');
      value = `${crypto.randomUUID()}.${types[file.type]}`;
      say('Uploading');
      check(await db.storage.from('files').upload(value, file));
      uploaded = true;
    }
    check(await db.from('items').insert({kind, value, title: add.elements.title.value.trim(), course: kind === 'banner' ? null : add.course.value}));
    add.reset(); say('Added.'); await refresh();
  } catch (err) {
    if (uploaded) await db.storage.from('files').remove([value]);
    say(err.message);
  }
};

if (db) start().catch((e) => say(e.message));
else {
  say('Preview only: connect Supabase in config.js. Nothing is saved.');
  $('dash').hidden = false;
  document.querySelectorAll('#dash button').forEach((b) => { b.disabled = true; });
  add.course.append(...COURSES.map((c) => new Option(c.name)));
  rows('courses', COURSES, (c) => `${c.code} ${c.name}`);
  rows('cats', [...new Set(COURSES.map((c) => c.group))], (g) => g);
}
