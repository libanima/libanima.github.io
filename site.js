// SPDX-License-Identifier: MPL-2.0
const menu = document.querySelector('.menu');
const navigation = document.getElementById('navigation');
const main = document.getElementById('content');
const mobile = window.matchMedia('(max-width: 720px)');

function showCurrentNavLink() {
  if (!navigation.clientHeight) return;
  const selected = navigation.querySelector('nav a[aria-current]');
  if (!selected) return;
  const branch = selected.closest('[data-nav-group]');
  const panel = branch?.querySelector('.nav-children');
  const parent = branch?.querySelector(':scope > a');
  const item = panel?.hidden && panel.contains(selected) ? parent : selected;
  const bounds = item.getBoundingClientRect();
  const viewport = navigation.getBoundingClientRect();
  const first = parent === item && !panel.hidden && panel.firstElementChild;
  const bottom = first ? first.getBoundingClientRect().bottom : bounds.bottom;
  if (bounds.top < viewport.top || bottom > viewport.bottom) {
    navigation.scrollTop += bounds.top - viewport.top - navigation.clientHeight / 3;
  }
}

function setDrawer(open) {
  document.body.classList.toggle('nav-open', open);
  menu.setAttribute('aria-expanded', String(open));
  main.inert = open;
  if (open) showCurrentNavLink();
}
menu.addEventListener('click', () => setDrawer(menu.getAttribute('aria-expanded') === 'false'));
mobile.addEventListener('change', () => setDrawer(false));
window.addEventListener('pageshow', () => setDrawer(false));

const navigating = performance.getEntriesByType('navigation')[0]?.type ?? 'navigate';
const sections = new Map();
for (const branch of navigation.querySelectorAll('[data-nav-group]')) {
  const toggle = branch.querySelector('.nav-toggle');
  const panel = document.getElementById(toggle.getAttribute('aria-controls'));
  const inSection = !panel.hidden;
  const key = 'libanima.sidebar.' + branch.dataset.navGroup;

  function setExpanded(open, remember = true) {
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    if (remember) {
      try { sessionStorage.setItem(key, String(open)); } catch { /* Tab storage is optional. */ }
    }
  }
  function restore(entering) {
    let saved = null;
    try { saved = sessionStorage.getItem(key); } catch { /* Use the page default. */ }
    if (entering && inSection) setExpanded(true);
    else setExpanded(saved === null ? inSection : saved === 'true', false);
  }
  toggle.hidden = false;
  sections.set(branch.dataset.navGroup, setExpanded);
  restore(navigating === 'navigate');
  toggle.addEventListener('click', () => setExpanded(panel.hidden));
  branch.querySelector(':scope > a').addEventListener('click', () => setExpanded(true));
  window.addEventListener('pageshow', event => { if (event.persisted) restore(false); });
}

const sectionIndex = main.dataset.sectionIndex;
if (sectionIndex) {
  const branch = navigation.querySelector(`[data-nav-group="${sectionIndex}"]`);
  const overview = branch.querySelector(':scope > a');
  const links = [...branch.querySelectorAll('.nav-children a')].filter(link => link.hash);
  const topics = main.querySelector('[aria-label="Tutorial topics"]');
  const topicLinks = topics ? [...topics.querySelectorAll('a')] : [];
  const crumbs = document.querySelector('.breadcrumb');
  const overviewCrumb = crumbs.lastElementChild;
  const topicParent = overview.cloneNode(false);
  topicParent.removeAttribute('class');
  topicParent.removeAttribute('aria-current');
  topicParent.textContent = overview.textContent;
  const separator = crumbs.querySelector('[aria-hidden]').cloneNode(true);
  const topicCrumb = document.createElement('span');
  topicCrumb.setAttribute('aria-current', 'location');

  function selectSection() {
    const section = document.querySelector('main :target')?.closest('section[id]');
    const current = links.find(link => section && link.hash === '#' + section.id) || overview;
    for (const link of [overview, ...links, ...topicLinks]) {
      const selected = link === current || (link.hash && link.hash === current.hash);
      link.classList.toggle('active', Boolean(selected));
      if (selected) link.setAttribute('aria-current', link === overview ? 'page' : 'location');
      else link.removeAttribute('aria-current');
    }
    if (current === overview) {
      if (topicParent.isConnected) topicParent.replaceWith(overviewCrumb);
      separator.remove();
      topicCrumb.remove();
    } else {
      if (overviewCrumb.isConnected) overviewCrumb.replaceWith(topicParent);
      topicCrumb.textContent = current.textContent;
      crumbs.append(separator, topicCrumb);
    }
  }
  topics?.addEventListener('click', event => {
    if (event.target.closest('a')) sections.get(sectionIndex)(true);
  });
  selectSection();
  window.addEventListener('hashchange', selectSection);
  window.addEventListener('pageshow', selectSection);
}
showCurrentNavLink();
window.addEventListener('pageshow', showCurrentNavLink);
window.addEventListener('hashchange', showCurrentNavLink);
const searchField = document.getElementById('search');
const results = document.getElementById('search-results');
const normalize = text => text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ').trim();
const catalog = document.querySelector('.catalog-filter');
if (catalog) {
  const field = catalog.querySelector('input');
  const count = catalog.querySelector('[role="status"]');
  const groups = [...document.querySelectorAll('[data-catalog-list]')].map(list => ({
    list,
    heading: list.previousElementSibling?.matches('h2') ? list.previousElementSibling : null,
    items: [...list.children].map(item => {
      const name = item.querySelector('code, a') || item;
      return {item, name: normalize(name.textContent).replaceAll(' ', '')};
    })
  }));
  const total = groups.reduce((n, group) => n + group.items.length, 0);
  function filterCatalog() {
    const words = normalize(field.value).split(' ').filter(Boolean);
    let matches = 0;
    for (const {list, heading, items} of groups) {
      let visible = 0;
      for (const {item, name} of items) {
        item.hidden = !words.every(word => name.includes(word));
        if (!item.hidden) visible++;
      }
      list.hidden = visible === 0;
      if (heading) heading.hidden = list.hidden;
      matches += visible;
    }
    count.textContent = !matches ? 'No matches. Try a shorter name.'
      : words.length ? matches.toLocaleString('en') + ' of ' + total.toLocaleString('en') + ' entries'
      : total.toLocaleString('en') + ' entries';
  }
  catalog.hidden = false;
  field.addEventListener('input', filterCatalog);
  main.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    const group = link && groups.find(({heading}) => heading && '#' + heading.id === link.hash);
    if (group?.heading.hidden) {
      field.value = '';
      filterCatalog();
    }
  });
  field.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      field.value = '';
      filterCatalog();
    } else if (event.key === 'ArrowDown' || (event.key === 'Enter' && !event.isComposing)) {
      const first = main.querySelector('[data-catalog-list]:not([hidden]) > :not([hidden])');
      const link = first?.matches('a') ? first : first?.querySelector('a');
      if (link) {
        event.preventDefault();
        if (event.key === 'ArrowDown') link.focus();
        else link.click();
      }
    }
  });
  filterCatalog();
  window.addEventListener('pageshow', filterCatalog);
}
const stopWords = new Set('a an the my own how do does i to in on for with of and can use using'.split(' '));
let searchEntries;
function searchDocumentation(value) {
  const query = normalize(value);
  const terms = query.split(' ').filter(word => word && !stopWords.has(word));
  if (query.length < 2 || !terms.length) return [];
  if (!searchEntries) {
    searchEntries = documentationIndex.map(entry => ({
      ...entry,
      titleWords: normalize(entry.title),
      summaryWords: normalize(entry.summary || ''),
      aliases: (entry.aliases || []).map(normalize),
      words: [...new Set(normalize([entry.title, entry.kind || '', entry.summary || '', ...(entry.aliases || []), entry.text].join(' ')).split(' '))]
    }));
  }
  const includesTerms = text => terms.every(term => text.split(' ').some(word => word.startsWith(term)));
  return searchEntries.filter(entry => terms.every(term => entry.words.some(word => word.startsWith(term))))
    .map(entry => ({...entry, score: (entry.titleWords === query ? 1000 : 0)
      + (entry.aliases.includes(query) ? 800 : 0)
      + (entry.aliases.some(alias => includesTerms(alias)) ? 110 : 0)
      + (includesTerms(entry.titleWords) ? 50 : 0)
      + terms.filter(term => entry.titleWords.split(' ').some(word => word.startsWith(term))).length * 15
      + (entry.url.startsWith('tutorial-') ? 70 : 0)
      + (includesTerms(entry.summaryWords) ? 40 : 0)
      + (entry.url.startsWith('api-') || entry.url.startsWith('example-') ? -20 : 0)}))
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, 12);
}
searchField.addEventListener('input', () => {
  results.replaceChildren();
  if (searchField.value.trim().length < 2) return;
  const hits = searchDocumentation(searchField.value);
  for (const hit of hits) {
    const link = document.createElement('a');
    link.href = hit.url;
    link.textContent = hit.title;
    if (hit.kind) {
      const kind = document.createElement('small');
      kind.className = 'search-kind';
      kind.textContent = hit.kind;
      link.append(kind);
    }
    if (hit.summary) {
      const summary = document.createElement('span');
      summary.className = 'search-summary';
      summary.textContent = hit.summary;
      link.append(summary);
    }
    results.append(link);
  }
  if (!hits.length) {
    results.append(document.createTextNode('No matching page or API entry. Try fewer words or '));
    const link = document.createElement('a');
    link.href = 'tutorials.html';
    link.textContent = 'browse tutorials';
    results.append(link, '.');
  }
});
searchField.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.isComposing) {
    const first = results.querySelector('a');
    if (first) { event.preventDefault(); first.click(); }
  } else if (event.key === 'ArrowDown') {
    const first = results.querySelector('a');
    if (first) { event.preventDefault(); first.focus(); }
  } else if (event.key === 'Escape' && searchField.value) {
    event.preventDefault();
    event.stopPropagation();
    searchField.value = '';
    results.replaceChildren();
  }
});
results.addEventListener('keydown', event => {
  const links = [...results.querySelectorAll('a')];
  const at = links.indexOf(document.activeElement);
  if (event.key === 'ArrowDown' && at + 1 < links.length) {
    event.preventDefault(); links[at + 1].focus();
  } else if (event.key === 'ArrowUp') {
    event.preventDefault(); (at > 0 ? links[at - 1] : searchField).focus();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    searchField.value = '';
    results.replaceChildren();
    searchField.focus();
  }
});
navigation.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (document.body.classList.contains('nav-open')) {
    setDrawer(false);
    if (link.pathname === location.pathname) main.focus({preventScroll: true});
  }
});
document.querySelector('.skip').addEventListener('click', () => setDrawer(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('nav-open')) {
    setDrawer(false);
    menu.focus();
  }
});
for (const pre of document.querySelectorAll('pre:not(.source)')) {
  const code = pre.querySelector('code');
  if (!code) continue;
  const block = document.createElement('div');
  block.className = 'code-block';
  const button = document.createElement('button');
  button.className = 'copy';
  button.type = 'button';
  button.textContent = 'Copy';
  button.setAttribute('aria-label', 'Copy code example');
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  const toolbar = document.createElement('div');
  toolbar.className = 'code-toolbar';
  toolbar.append(status, button);
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Code selected. Use your copy command.';
    }
  });
  pre.before(block);
  block.append(toolbar, pre);
}

function mediaMetadata(video) {
  if (video.error) return Promise.reject(video.error);
  if (video.readyState >= 1) return Promise.resolve();
  return new Promise((resolve, reject) => {
    function settled() {
      video.removeEventListener('loadedmetadata', settled);
      video.removeEventListener('error', settled);
      if (video.error) reject(video.error);
      else resolve();
    }
    video.addEventListener('loadedmetadata', settled);
    video.addEventListener('error', settled);
  });
}

for (const video of document.querySelectorAll('video.motion-video')) {
  const source = video.querySelector('source').src;
  let preparation;
  function prepareSeeking() {
    if (preparation) return preparation;
    if (!/^https?:/.test(source) || (video.seekable.length
        && video.seekable.end(video.seekable.length - 1) >= video.duration - 0.01)) return Promise.resolve();
    preparation = (async () => {
      // A static server may ignore Range and return the entire MP4. That response
      // can serve the native seek bar and chapter buttons as a local blob.
      const response = await fetch(source, {headers: {Range: 'bytes=0-0'}});
      if (response.status !== 200) return;
      const url = URL.createObjectURL(await response.blob());
      const time = video.currentTime;
      const playing = !video.paused;
      video.src = url;
      video.load();
      try {
        await mediaMetadata(video);
        if (time) video.currentTime = time;
        if (playing) await video.play().catch(() => {});
      } catch (error) {
        URL.revokeObjectURL(url);
        video.src = source;
        throw error;
      }
    })().catch(() => { preparation = undefined; });
    return preparation;
  }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      prepareSeeking();
    }
  });
  observer.observe(video);
  video.addEventListener('play', prepareSeeking);
  let selection = 0;
  for (const button of document.querySelectorAll(`.video-chapters button[data-video="${video.id}"]`)) {
    button.addEventListener('click', async () => {
      const time = Number(button.dataset.time);
      if (!Number.isFinite(time) || time < 0) return;
      const selected = ++selection;
      await prepareSeeking();
      try {
        await mediaMetadata(video);
        if (selection !== selected) return;
        video.currentTime = Math.min(time, video.duration);
        video.scrollIntoView({block: 'center'});
        await video.play();
      } catch { /* Keep the native playback controls available. */ }
    });
  }
}
