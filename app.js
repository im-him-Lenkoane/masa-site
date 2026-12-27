'use strict';
const app = document.getElementById('app');
const menu = document.getElementById('menu');
const menuBtn = document.getElementById('menuBtn');
const searchBar = document.getElementById('searchBar');
const search = document.getElementById('search');

// Text is only ever set with textContent, never innerHTML, to block script injection.
function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}
const link = (c) => el('a', {href: '#' + c.slug}, badge(c), c.name);
function badge(c) {
  return el('span', {className: 'code', textContent: c.code});
}
let banners = [];

function banner() {
  const track = el('div', {className: 'track'}, ...(banners.length
    ? banners.map((b) => el('img', {src: b.url, alt: b.title, loading: 'lazy'}))
    : [el('div', {className: 'empty', textContent: 'Your posters appear here (up to 15)'})]));
  const move = (d) => track.scrollBy({left: d * track.clientWidth, behavior: 'smooth'});
  return el('section', {className: 'banner', ariaLabel: 'Announcements'}, track, ...(banners.length > 1 ? [
    el('button', {textContent: 'Previous', onclick: () => move(-1)}),
    el('button', {textContent: 'Next', onclick: () => move(1)})] : []));
}

async function load() {
  if (!db) return;
  const cats = await db.from('categories').select('*').order('id');
  const subs = await db.from('courses').select('*').order('name');
  if (cats.error || subs.error) return console.error('Could not load subjects');
  COURSES.splice(0, COURSES.length, ...cats.data.flatMap((g) => subs.data
    .filter((s) => s.category_id === g.id)
    .map((s) => ({slug: s.slug, name: s.name, code: s.code, group: g.name, units: s.units ? s.units.split(';').map((u) => u.trim()).filter(Boolean) : [], videos: [], docs: []}))));
  menu.replaceChildren(...COURSES.map(link));
  const {data, error} = await db.from('items').select('*').order('created_at', {ascending: false});
  if (error) return console.error(error.message);
  for (const r of data) {
    const url = r.kind === 'video' ? '' : db.storage.from('files').getPublicUrl(r.value).data.publicUrl;
    if (r.kind === 'banner') { if (banners.length < 15) banners.push({title: r.title, url}); continue; }
    const c = COURSES.find((x) => x.slug === r.course);
    if (c) (r.kind === 'video' ? c.videos : c.docs).push({title: r.title, id: r.value, url});
  }
  route();
}

function videoNodes(c) {
  const ok = c.videos.filter((v) => /^[\w-]{11}$/.test(v.id));
  if (!ok.length) return [el('p', {textContent: 'Videos coming soon.'})];
  return ok.flatMap((v) => [el('p', {textContent: v.title}), el('iframe', {
    src: 'https://www.youtube-nocookie.com/embed/' + v.id, title: v.title,
    loading: 'lazy', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin'})]);
}
function docNodes(c) {
  const ok = c.docs.filter((d) => d.url);
  if (!ok.length) return [el('p', {textContent: 'Documents coming soon.'})];
  return ok.map((d) => el('p', {}, el('a', {href: d.url, textContent: d.title, target: '_blank', rel: 'noopener'})));
}

function coursePage(c) {
  const panel = el('div', {className: 'panel'});
  const tabs = el('div', {className: 'tabs'});
  [['Videos', videoNodes], ['Documents', docNodes]].forEach(([label, build], i) => {
    const b = el('button', {textContent: label});
    b.setAttribute('aria-pressed', String(i === 0));
    b.onclick = () => {
      tabs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      panel.replaceChildren(...build(c));
    };
    tabs.append(b);
  });
  panel.append(...videoNodes(c));
  const start = () => document.getElementById('units').scrollIntoView();
  app.replaceChildren(
    el('div', {className: 'crumb'}, el('a', {href: '#home', textContent: 'Catalog'}), ' › ' + c.name),
    el('div', {className: 'hero', textContent: c.code}),
    el('div', {className: 'pad'},
      el('p', {}, el('b', {textContent: 'MASA Academy'}), el('span', {className: 'tag', textContent: 'Course'})),
      el('h1', {textContent: c.name}),
      el('p', {textContent: 'Free ' + c.group + ' study materials. Learn at your own pace.'}),
      el('div', {className: 'card'}, tabs, panel,
        el('div', {className: 'panel'}, el('div', {className: 'pill', textContent: 'English'}),
          el('button', {className: 'btn', textContent: 'Get started', onclick: start}))),
      el('ul', {className: 'facts'}, ...[['free','Free'], ['units',c.units.length + ' units'], ['level',c.group], ['pace','Self-paced']]
        .map(([i, t]) => el('li', {}, el('span', {className: 'ic ic-' + i}), t))),
      el('h2', {textContent: 'What’s included'}),
      el('div', {className: 'badges'}, ...['Notes', 'Videos', 'Examples', 'Practice'].map((t) => el('span', {textContent: t}))),
      el('h2', {textContent: 'Here’s what you will learn', id: 'units'}),
      ...c.units.map((u) => el('details', {}, el('summary', {textContent: u}), el('p', {textContent: 'New material appears in the Videos and Documents tabs.'})))),
    el('div', {className: 'sticky'}, el('button', {className: 'btn', textContent: 'Get started', onclick: start})));
}

function catalog(term = '') {
  const found = COURSES.filter((c) => c.name.toLowerCase().includes(term.trim().toLowerCase()));
  const groups = [...new Set(found.map((c) => c.group))];
  app.replaceChildren(el('div', {className: 'crumb', textContent: 'Catalog'}),
    el('div', {className: 'pad'}, ...(term ? [] : [banner()]),
      el('h1', {textContent: 'Free study materials'}),
      ...(found.length ? groups.flatMap((g) => [el('h2', {textContent: g}),
        el('div', {className: 'grid'}, ...found.filter((c) => c.group === g).map(link))])
        : [el('p', {textContent: 'No courses match. Try another word.'})])));
}

function setMenu(open) {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
}
function route() {
  setMenu(false);
  if (location.hash === '#units') return;
  const c = COURSES.find((x) => '#' + x.slug === location.hash);
  if (c) coursePage(c); else catalog();
  window.scrollTo(0, 0);
}
menu.append(...COURSES.map(link));
menuBtn.onclick = () => setMenu(menu.hidden);
document.getElementById('searchBtn').onclick = () => { searchBar.hidden = !searchBar.hidden; if (!searchBar.hidden) search.focus(); };
search.oninput = () => catalog(search.value);
window.addEventListener('hashchange', route);
route();
load();
