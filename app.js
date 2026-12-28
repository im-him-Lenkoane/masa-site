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
    el('div', {className: 'crumb'}, el('a', {href: '#subjects', textContent: 'Catalog'}), ' › ' + s.name),
    el('div', {className: 'hero', textContent: s.code}),
    el('div', {className: 'pad'}, el('h1', {textContent: s.name}),
      tabbed([['Past papers', () => materials(mine, 'paper')], ['Exam practice', () => materials(mine, 'exam')]]),
      el('h2', {textContent: 'Learning outcomes'}), el('p', {className: 'lines', textContent: s.outcomes || 'Coming soon.'}),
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
function catalog(term = '', cat = '') {
  const shown = cats.filter((c) => !cat || c.name.toLowerCase().includes(cat));
  const found = subjects.filter((s) => `${s.code} ${s.name}`.toLowerCase().includes(term.trim().toLowerCase()));
  app.replaceChildren(el('div', {className: 'pad'}, ...(term || cat ? [] : [banner()]),
    el('h1', {textContent: 'Free study materials'}),
    ...shown.flatMap((c) => {
      const inCat = found.filter((s) => s.category_id === c.id);
      return inCat.length ? [el('h2', {textContent: c.name}), el('div', {className: 'grid'}, ...inCat.map(link))] : [];
    }), ...(found.some((s) => shown.some((c) => c.id === s.category_id)) ? [] : [note('No subjects here yet. Coming soon.')])));
}
function setMenu(open) { menu.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); }
const CONTACT = ''; // public contact email for Teach, Partner and Support
const PAGES = {
  teach: ['Teach', 'Share your knowledge by contributing notes, videos or practice questions to MASA.'],
  partner: ['Partner', 'Work with Morgan26 (Pty) Ltd to widen access to free study material.'],
  support: ['Support', 'Report a broken link, ask for a subject or request removal of material.']
};
const LABELS = {video: 'Video', doc: 'Document', questions: 'Practice questions', memo: 'Practice memo', paper: 'Past paper', exam: 'Exam practice'};

function group(title, ...kids) {
  return el('details', {}, el('summary', {textContent: title}), ...kids);
}
function buildMenu() {
  const a = (href, textContent) => el('a', {href, textContent});
  menu.replaceChildren(
    el('div', {className: 'menuhead'}, el('button', {className: 'close', textContent: '×', ariaLabel: 'Close menu', onclick: () => setMenu(false)}), el('b', {textContent: 'Explore'})),
    group('Learning catalogue', a('#home', 'Home'), a('#subjects', 'All subjects'), ...cats.flatMap((c) => {
      const inCat = subjects.filter((s) => s.category_id === c.id);
      return inCat.length ? [el('h3', {textContent: c.name}), ...inCat.map((s) => a('#' + s.slug, s.name))] : [];
    })),
    group('Learner resources', a('#library', 'Master library'), a('#library-paper', 'Past papers'), a('#library-exam', 'Exam practice'), a('#library-video', 'Videos')),
    el('div', {className: 'more'}, el('h3', {textContent: 'More from M26'}), el('p', {textContent: 'Morgan26 (Pty) Ltd'}),
      a('#teach', 'Teach'), a('#partner', 'Partner'), a('#support', 'Support'),
      el('a', {href: 'https://morgan26.co.za', textContent: 'Visit M26', target: '_blank', rel: 'noopener'})),
    el('div', {className: 'menufoot'}, el('a', {href: '#library', className: 'btn', textContent: 'Open the library'})));
}
function library(type) {
  const list = items.filter((i) => i.kind !== 'banner' && (!type || i.kind === type));
  const blocks = subjects.flatMap((s) => {
    const mine = list.filter((i) => i.course === s.slug);
    if (!mine.length) return [];
    return [el('h2', {textContent: `${s.code} ${s.name}`}), el('div', {className: 'list'}, ...mine.map((i) => {
      const topic = topics.find((t) => t.id === i.topic_id);
      const href = i.kind === 'video' ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(i.value) : url(i.value);
      return el('a', {href, target: '_blank', rel: 'noopener'}, el('b', {textContent: i.title}),
        el('div', {textContent: [LABELS[i.kind], topic?.name].filter(Boolean).join(', ')}));
    }))];
  });
  app.replaceChildren(el('div', {className: 'pad'}, el('h1', {textContent: type ? LABELS[type] + ' library' : 'Master library'}),
    ...(blocks.length ? blocks : [note('Nothing has been posted here yet.')])));
}
function infoPage([title, text]) {
  app.replaceChildren(el('div', {className: 'pad'}, el('h1', {textContent: title}), note(text),
    CONTACT ? el('a', {className: 'btn', href: 'mailto:' + CONTACT, textContent: 'Email us'}) : note('Contact details coming soon.')));
}
const PASS_RATE = ''; // only enter a real, verifiable figure, e.g. '82%'
let ready = false;
const isHome = () => ['', '#', '#home'].includes(location.hash);

function landing() {
  app.replaceChildren();
  if (PASS_RATE) $('s-pass').textContent = PASS_RATE;
  if (!ready) return;
  $('s-modules').textContent = subjects.length;
  $('s-topics').textContent = topics.length;
  $('s-files').textContent = items.filter((i) => i.kind !== 'banner').length;
  $('posters').replaceChildren(...(items.some((i) => i.kind === 'banner') ? [banner()] : []));
}
function route() {
  setMenu(false);
  $('landing').hidden = !isHome();
  if (isHome()) return landing();
  const key = location.hash.slice(1);
  if (Object.hasOwn(PAGES, key)) return infoPage(PAGES[key]);
  if (!ready) return app.replaceChildren(note('Loading'));
  const s = subjects.find((x) => x.slug === key);
  const lib = key.match(/^library(?:-(paper|exam|video))?$/);
  const cat = key.match(/^cat-(matric|university|tvet)$/);
  if (s) subjectPage(s);
  else if (lib) library(lib[1]);
  else catalog('', cat ? cat[1] : '');
}
async function load() {
  route();
  try {
    const get = async (t) => { const r = await db.from(t).select('*').order(t === 'courses' ? 'name' : 'id'); if (r.error) throw r.error; return r.data; };
    [cats, subjects, topics, items] = await Promise.all(['categories', 'courses', 'topics', 'items'].map(get));
    ready = true;
    buildMenu();
    route();
  } catch (e) {
    console.error(e);
    if (!isHome()) app.replaceChildren(note('Materials could not load. Check your connection and refresh.'));
  }
}
menuBtn.onclick = () => setMenu(menu.hidden);
$('searchBtn').onclick = () => { searchBar.hidden = !searchBar.hidden; if (!searchBar.hidden) search.focus(); };
search.oninput = () => {
  if (!ready) return;
  history.replaceState(null, '', '#subjects');
  $('landing').hidden = true;
  catalog(search.value);
};
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
menu.onclick = (e) => { if (e.target.closest('a')) setMenu(false); };
buildMenu();
load();
