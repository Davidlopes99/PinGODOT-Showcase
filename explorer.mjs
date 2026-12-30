import { layoutTrace, limits, parseTrace, shortLabel, visibleAt } from './trace.mjs';
import { mountGraph } from './graph.mjs';
import { DICT, resolveInitialLocale } from './i18n.mjs';

const $ = id => document.getElementById(id);
const traceSelect = $('trace');
const search = $('vertex-search');
const slider = $('time-slider');
const vertices = $('vertices');
const details = $('details');
const notice = $('notice');
const download = $('download');
const gameStatus = $('game-status');
const inspectLive = $('inspect-live');
const startGameBtn = $('start-game');
const langToggle = $('lang-toggle');
const prefix = 'pingodot-export:';
const initialPageSize = 60;

let locale = resolveInitialLocale();
let trace, layout, selected, selectedEdge, cursor, objectUrl, fileData, liveData, currentSource;
let game, gameLiveState = 'initial', request = 0, pageSize = initialPageSize;
const graph = mountGraph($('graph'), $('zoom-level'), id => selectVertex(id), edge => selectRelation(edge));

const t = () => DICT[locale];

function hasWebgl2Support() {
  const hasWasm = typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function';
  if (!hasWasm) return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    const ok = Boolean(gl);
    gl?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
    return ok;
  } catch {
    return false;
  }
}

function sourceDescription(source) {
  if (source === 'coin-collection.json') return t().descSingleCoin;
  if (source === 'round-trace.json') return t().descSevenCoins;
  if (source === 'file' && fileData) return t().descImported(fileData.name);
  if (source === 'live') return t().descLive;
  return '';
}

function updateGameStatusCopy() {
  const copy = t();
  if (gameLiveState === 'no-webgl') gameStatus.textContent = copy.gameStatusNoWebgl;
  else if (gameLiveState === 'starting') gameStatus.textContent = copy.gameStatusStarting;
  else if (gameLiveState === 'running') gameStatus.textContent = copy.gameStatusRunning;
  else if (gameLiveState === 'stopped') gameStatus.textContent = liveData ? copy.gameStatusStoppedLive : copy.gameStatusStopped;
  else gameStatus.textContent = copy.gameStatusInitial;
  startGameBtn.textContent = game ? copy.closeGame : copy.loadGame;
}

function applyLocale(nextLocale, persist = false) {
  locale = nextLocale;
  const copy = t();
  document.documentElement.lang = copy.htmlLang;
  document.title = copy.pageTitle;
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const val = copy[el.dataset.i18n];
    if (typeof val === 'string') el.textContent = val;
  }
  for (const el of document.querySelectorAll('[data-i18n-aria]')) {
    const val = copy[el.dataset.i18nAria];
    if (typeof val === 'string') el.setAttribute('aria-label', val);
  }
  for (const el of document.querySelectorAll('[data-i18n-placeholder]')) {
    const val = copy[el.dataset.i18nPlaceholder];
    if (typeof val === 'string') el.setAttribute('placeholder', val);
  }
  for (const el of document.querySelectorAll('[data-i18n-alt]')) {
    const val = copy[el.dataset.i18nAlt];
    if (typeof val === 'string') el.setAttribute('alt', val);
  }
  if (langToggle) {
    langToggle.textContent = copy.langSwitch;
    langToggle.setAttribute('lang', copy.langSwitchLang);
  }
  const coinRushHref = locale === 'pt' ? 'coin-rush/?lang=pt' : 'coin-rush/';
  for (const link of document.querySelectorAll('[data-coin-rush-link]')) {
    link.setAttribute('href', coinRushHref);
  }
  const liveOpt = [...traceSelect.options].find(o => o.value === 'live');
  if (liveOpt) liveOpt.textContent = copy.liveOption;
  if (currentSource) $('scenario').textContent = sourceDescription(currentSource);
  updateGameStatusCopy();
  if (persist) {
    try { localStorage.setItem('pingodot-lang', locale); } catch {}
    const url = new URL(location.href);
    url.searchParams.set('lang', locale);
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
  if (trace) render();
}

function add(parent, tag, text, css) {
  const element = document.createElement(tag);
  if (css) element.className = css;
  element.textContent = text;
  parent.append(element);
  return element;
}

function button(parent, text, action, pressed) {
  const element = add(parent, 'button', text);
  element.type = 'button';
  if (pressed !== undefined) element.setAttribute('aria-pressed', String(pressed));
  element.addEventListener('click', action);
  return element;
}

function announceError(message) {
  notice.textContent = message;
  notice.hidden = !message;
}

function activate(data, source, filename, decoded = parseTrace(data)) {
  layout = layoutTrace(decoded);
  trace = decoded;
  currentSource = source;
  selected = null;
  selectedEdge = null;
  cursor = trace.timeline.length;
  pageSize = initialPageSize;
  traceSelect.value = source;
  search.value = '';
  $('scenario').textContent = sourceDescription(source);
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  const bundled = source === 'coin-collection.json' || source === 'round-trace.json';
  objectUrl = bundled ? null : URL.createObjectURL(new Blob([data], { type:'application/json' }));
  download.href = objectUrl || source;
  download.download = filename;
  download.hidden = false;
  slider.max = cursor;
  slider.disabled = !cursor;
  announceError('');
  graph.load(trace, layout);
  render();
}

function showSourceOption(value, title) {
  let option = [...traceSelect.options].find(item => item.value === value);
  if (!option) {
    option = add(traceSelect, 'option', title);
    option.value = value;
  }
  option.textContent = title;
}

async function loadSource(source) {
  const token = ++request;
  announceError('');
  try {
    if (source === 'file' && fileData) {
      activate(fileData.text, source, fileData.name);
    } else if (source === 'live' && liveData) {
      activate(liveData, source, 'live-pingodot.json');
    } else if (source === 'coin-collection.json' || source === 'round-trace.json') {
      const response = await fetch(source);
      if (!response.ok) throw new Error(t().errFetch);
      const text = await response.text();
      if (token !== request) return;
      activate(text, source, source);
    }
  } catch (error) {
    if (token !== request) return;
    announceError(error.message);
    if (currentSource) traceSelect.value = currentSource;
    else $('status').textContent = t().statusUnavailable;
  }
}

function render() {
  if (!trace) return;
  const copy = t();
  const focusKey = document.activeElement?.dataset?.key;
  const visible = new Set(trace.vertices.filter(vertex => visibleAt(vertex, cursor, trace)).map(vertex => vertex.id));
  const query = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hits = trace.vertices.filter(vertex => visible.has(vertex.id) && query.every(token =>
    (vertex.id + ' ' + vertex.type + ' ' + vertex.label + ' ' + shortLabel(vertex.label)).toLowerCase().includes(token)));
  const matched = new Set(hits.map(vertex => vertex.id));
  const focus = new Set();
  const selectionEdges = new Set();
  if (selected && visible.has(selected)) {
    for (const edge of trace.adjacent.get(selected)) {
      if (visible.has(edge.source) && visible.has(edge.target)) {
        selectionEdges.add(edge.id);
        focus.add(edge.source);
        focus.add(edge.target);
      }
    }
  }
  if (selectedEdge) {
    selectionEdges.add(selectedEdge.id);
    focus.add(selectedEdge.source);
    focus.add(selectedEdge.target);
  }
  graph.update({ visible, matched, focused:focus, selectionEdges, selected, selectedRelation:selectedEdge?.id });
  $('status').textContent = copy.statusCounts(trace.vertices.length, trace.edges.length);
  $('matches').textContent = copy.matchCount(hits.length);
  vertices.replaceChildren();
  for (const vertex of hits.slice(0, pageSize)) {
    const item = add(vertices, 'li', '');
    const key = button(item, shortLabel(vertex.label) + ' · ' + vertex.type,
      () => selectVertex(vertex.id, true), vertex.id === selected);
    key.dataset.key = 'vertex:' + vertex.id;
  }
  $('more').hidden = hits.length <= pageSize;
  updateTimeline();
  showDetails(visible);
  if (focusKey) {
    for (const candidate of document.querySelectorAll('[data-key]')) {
      if (candidate.dataset.key === focusKey && candidate !== document.activeElement) {
        candidate.focus({ preventScroll:true });
        break;
      }
    }
  }
}

function updateTimeline() {
  const copy = t();
  const count = trace.timeline.length;
  slider.value = cursor;
  $('previous').disabled = cursor === 0;
  $('next').disabled = cursor >= count;
  const latest = trace.timeline[cursor-1];
  const clock = !count ? copy.timeNoStamps
    : latest ? copy.timeEvent(cursor, count, latest.time.toFixed(3), shortLabel(latest.label))
    : copy.timeStart;
  $('time-summary').textContent = clock;
  slider.setAttribute('aria-valuetext', clock);
  $('time-caption').textContent = copy.timeCaption;
}

function selectVertex(id, recenter = false) {
  selected = id;
  selectedEdge = null;
  if (recenter) graph.focus(id);
  render();
}

function selectRelation(edge) {
  if (selected !== edge.source && selected !== edge.target) selected = edge.source;
  selectedEdge = edge;
  render();
}

function fields(parent, pairs) {
  const list = add(parent, 'dl', '');
  for (const [name, value] of pairs) {
    add(list, 'dt', name);
    add(list, 'dd', value || '—');
  }
}

function showDetails(visible) {
  const copy = t();
  details.replaceChildren();
  const vertex = trace.byId.get(selected);
  if (!vertex) {
    add(details, 'p', copy.selectPrompt, 'muted');
    return;
  }
  const heading = add(details, 'h4', shortLabel(vertex.label));
  heading.tabIndex = -1;
  fields(details, [
    [copy.fieldId, vertex.id],
    [copy.fieldType, vertex.type],
    [copy.fieldLabel, vertex.label],
    [copy.fieldElapsed, vertex.time === null ? vertex.date : vertex.time.toFixed(3) + ' s']
  ]);
  if (selectedEdge) {
    const edge = selectedEdge;
    add(details, 'h4', copy.relDetails);
    fields(details, [
      [copy.fieldId, edge.id],
      [copy.fieldType, edge.relation],
      [copy.fieldLabel, edge.label],
      [copy.fieldValue, edge.value],
      [copy.fieldSource, trace.byId.get(edge.source).label + ' · ' + edge.source],
      [copy.fieldTarget, trace.byId.get(edge.target).label + ' · ' + edge.target]
    ]);
    const neighbor = edge.source === selected ? edge.target : edge.source;
    const jump = button(details, copy.inspectNeighbor(shortLabel(trace.byId.get(neighbor).label)), () => {
      selectVertex(neighbor, true);
      details.querySelector('h4')?.focus();
    });
    jump.className = 'neighbor';
  }
  if (vertex.attributes.length) {
    add(details, 'h4', copy.attributes);
    fields(details, vertex.attributes);
  }
  add(details, 'h4', copy.relationships);
  const edges = trace.adjacent.get(selected).filter(edge => visible.has(edge.source) && visible.has(edge.target));
  if (!edges.length) {
    add(details, 'p', copy.noRelations, 'muted');
  } else {
    const list = add(details, 'ul', '', 'relation-list');
    for (const edge of edges.slice(0, pageSize)) {
      const item = add(list, 'li', '');
      const other = edge.source === selected ? edge.target : edge.source;
      const label = edge.source === selected ? '→ ' + edge.relation + ' → ' : '← ' + edge.relation + ' ← ';
      const pick = button(item, label + shortLabel(trace.byId.get(other).label), () => selectRelation(edge),
        edge.id === selectedEdge?.id);
      pick.dataset.key = 'edge:' + edge.id;
    }
    if (edges.length > pageSize) button(details, copy.showMoreRelations, () => {
      pageSize += initialPageSize;
      render();
    });
  }
}

function seek(next) {
  if (!trace) return;
  cursor = Math.max(0, Math.min(trace.timeline.length, next));
  selected = trace.timeline[cursor-1]?.id || null;
  selectedEdge = null;
  render();
}

langToggle?.addEventListener('click', () => {
  applyLocale(locale === 'pt' ? 'en' : 'pt', true);
});

traceSelect.addEventListener('change', () => void loadSource(traceSelect.value));
$('import-file').addEventListener('change', async event => {
  const input = event.currentTarget;
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  const token = ++request;
  try {
    if (file.size > limits.bytes) throw new Error(t().errFileTooLarge);
    const text = await file.text();
    if (token !== request) return;
    const decoded = parseTrace(text);
    fileData = { text, name:file.name };
    showSourceOption('file', file.name);
    activate(text, 'file', file.name, decoded);
  } catch (error) {
    if (token === request) announceError(error.message);
  }
});
search.addEventListener('input', () => { pageSize = initialPageSize; render(); });
$('more').addEventListener('click', () => {
  const oldSize = pageSize;
  pageSize += initialPageSize;
  render();
  vertices.children[oldSize]?.querySelector('button').focus();
});
slider.addEventListener('input', () => seek(Number(slider.value)));
$('previous').addEventListener('click', () => seek(cursor-1));
$('next').addEventListener('click', () => seek(cursor+1));
$('plus').addEventListener('click', () => graph.zoom(1.25));
$('minus').addEventListener('click', () => graph.zoom(.8));
$('fit').addEventListener('click', () => graph.fit());

startGameBtn.addEventListener('click', () => {
  if (game) {
    game.remove();
    game = null;
    gameLiveState = 'stopped';
    updateGameStatusCopy();
    return;
  }
  if (!hasWebgl2Support()) {
    gameLiveState = 'no-webgl';
    updateGameStatusCopy();
    return;
  }
  game = document.createElement('iframe');
  game.title = 'Godot coin collector';
  game.src = 'play/index.html';
  $('game-frame').append(game);
  gameLiveState = 'starting';
  updateGameStatusCopy();
});

window.addEventListener('message', event => {
  if (!game || event.source !== game.contentWindow || event.origin !== location.origin ||
      typeof event.data !== 'string' || !event.data.startsWith(prefix)) return;
  const captured = event.data.slice(prefix.length);
  if (captured.length > limits.bytes) return;
  liveData = captured;
  inspectLive.disabled = false;
  if (gameLiveState !== 'running') {
    gameLiveState = 'running';
    updateGameStatusCopy();
  }
});

inspectLive.addEventListener('click', () => {
  showSourceOption('live', t().liveOption);
  void loadSource('live');
  $('explorer').scrollIntoView({ block:'start' });
  traceSelect.focus({ preventScroll:true });
});

applyLocale(locale, false);
download.hidden = true;
void loadSource(traceSelect.value);
