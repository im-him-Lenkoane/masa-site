'use strict';
const $ = (id) => document.getElementById(id);
const app = $('app'), menu = $('menu'), menuBtn = $('menuBtn'), searchBar = $('searchBar'), search = $('search');
let cats = [], subjects = [], topics = [], items = [];

// Only textContent is used, never innerHTML, to block script injection.
function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
}
const url = (v) => db.storage.from('files').getPublicUrl(v).data.publicUrl;
const note = (t) => el('p', {textContent: t});
const link = (s) => el('a', {href: '#' + s.slug}, el('span', {className: 'code', textContent: s.code}), s.name);

function materials(list, kind) {
  const found = list.filter((i) => i.kind === kind);
  if (!found.length) return [note('Coming soon.')];
  return found.flatMap((i) => kind === 'video'
    ? [note(i.title), el('iframe', {src: 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(i.value), title: i.title, loading: 'lazy', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin'})]
    : [el('p', {}, el('a', {href: url(i.value), textContent: i.title, target: '_blank', rel: 'noopener'}))]);
}
function tabbed(defs) {
  const panel = el('div', {className: 'panel'}), bar = el('div', {className: 'tabs'});
  const show = (n) => {
    [...bar.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
    panel.replaceChildren(...defs[n][1]());
  };
  bar.append(...defs.map(([label], i) => el('button', {type: 'button', textContent: label, onclick: () => show(i)})));
  show(0);
  return el('div', {className: 'card'}, bar, panel);
}
function subjectPage(s) {
  const mine = items.filter((i) => i.course === s.slug);
  const list = topics.filter((t) => t.course === s.slug).map((t) => {
    const m = mine.filter((i) => i.topic_id === t.id);
    return el('details', {}, el('summary', {textContent: t.name}), tabbed(
      [['Videos', 'video'], ['Documents', 'doc'], ['Practice questions', 'questions'], ['Practice memo', 'memo']]
        .map(([label, kind]) => [label, () => materials(m, kind)])));
  });
  const start = () => { if (list[0]) { list[0].open = true; list[0].scrollIntoView({behavior: 'smooth'}); } };
  app.replaceChildren(
    el('div', {className: 'crumb'}, el('a', {href: '#home', textContent: 'Catalog'}), ' › ' + s.name),
    el('div', {className: 'hero', textContent: s.code}),
    el('div', {className: 'pad'}, el('h1', {textContent: s.name}),
      tabbed([['Learning outcomes', () => [el('p', {className: 'lines', textContent: s.outcomes || 'Coming soon.'})]],
        ['Exam practice', () => materials(mine, 'exam')]]),
      el('button', {className: 'btn', textContent: 'Get started', onclick: start}),
      el('h2', {textContent: 'Topics'}), ...(list.length ? list : [note('Topics coming soon.')])));
}
function banner() {
  const posters = items.filter((i) => i.kind === 'banner').slice(0, 15);
  const track = el('div', {className: 'track'}, ...(posters.length
    ? posters.map((p) => el('img', {src: url(p.value), alt: p.title, loading: 'lazy'}))
    : [el('div', {className: 'empty', textContent: 'New posters coming soon'})]));
  const move = (d) => track.scrollBy({left: d * track.clientWidth, behavior: 'smooth'});
  return el('section', {className: 'banner'}, track, ...(posters.length > 1
    ? [el('button', {textContent: 'Previous', onclick: () => move(-1)}), el('button', {textContent: 'Next', onclick: () => move(1)})] : []));
}
function catalog(term = '') {
  const found = subjects.filter((s) => `${s.code} ${s.name}`.toLowerCase().includes(term.trim().toLowerCase()));
  app.replaceChildren(el('div', {className: 'pad'}, ...(term ? [] : [banner()]),
    el('h1', {textContent: 'Free study materials'}),
    ...cats.flatMap((c) => {
      const inCat = found.filter((s) => s.category_id === c.id);
      return inCat.length ? [el('h2', {textContent: c.name}), el('div', {className: 'grid'}, ...inCat.map(link))] : [];
    }), ...(found.length ? [] : [note('No subjects found.')])));
}
function setMenu(open) { menu.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); }
function route() {
  setMenu(false);
  const s = subjects.find((x) => '#' + x.slug === location.hash);
  if (s) subjectPage(s); else catalog();
  window.scrollTo(0, 0);
}
async function load() {
  app.replaceChildren(note('Loading'));
  try {
    const get = async (t) => { const r = await db.from(t).select('*').order(t === 'courses' ? 'name' : 'id'); if (r.error) throw r.error; return r.data; };
    [cats, subjects, topics, items] = await Promise.all(['categories', 'courses', 'topics', 'items'].map(get));
    menu.replaceChildren(...subjects.map(link));
    route();
  } catch (e) {
    console.error(e);
    app.replaceChildren(note('Materials could not load. Check your connection and refresh.'));
  }
}
menuBtn.onclick = () => setMenu(menu.hidden);
$('searchBtn').onclick = () => { searchBar.hidden = !searchBar.hidden; if (!searchBar.hidden) search.focus(); };
search.oninput = () => catalog(search.value);
window.addEventListener('hashchange', route);
load();
