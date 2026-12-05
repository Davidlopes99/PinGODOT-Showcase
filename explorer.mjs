import { layoutTrace, limits, parseTrace, shortLabel, visibleAt } from './trace.mjs';
import { mountGraph } from './graph.mjs';

const $ = id => document.getElementById(id);
const sources = new Map([
  ['coin-collection.json', 'One invocation of the official coin-collection handler.'],
  ['round-trace.json', 'Controlled Godot run with seven coin collections, one damage event, one power-up and a win.']
]);
const traceSelect = $('trace');
const search = $('vertex-search');
const slider = $('time-slider');
const vertices = $('vertices');
const details = $('details');
const notice = $('notice');
const download = $('download');
const gameStatus = $('game-status');
const inspectLive = $('inspect-live');
const prefix = 'pingodot-export:';
const initialPageSize = 60;
let trace, layout, selected, selectedEdge, cursor, objectUrl, fileData, liveData, currentSource;
let game, request = 0, pageSize = initialPageSize;
const graph = mountGraph($('graph'), $('zoom-level'), id => selectVertex(id), edge => selectRelation(edge));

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

function activate(data, source, description, filename, decoded = parseTrace(data)) {
  layout = layoutTrace(decoded);
  trace = decoded;
  currentSource = source;
  selected = null;
  selectedEdge = null;
  cursor = trace.timeline.length;
  pageSize = initialPageSize;
  traceSelect.value = source;
  search.value = '';
  $('scenario').textContent = description;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = sources.has(source) ? null : URL.createObjectURL(new Blob([data], { type:'application/json' }));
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
      activate(fileData.text, source, 'Imported file: ' + fileData.name + '. Processed locally.', fileData.name);
    } else if (source === 'live' && liveData) {
      activate(liveData, source, 'Real PinGODOT JSON from the running Godot sample. Use Inspect live trace to refresh.', 'live-pingodot.json');
    } else if (sources.has(source)) {
      const response = await fetch(source);
      if (!response.ok) throw new Error('The requested trace could not be loaded.');
      const text = await response.text();
      if (token !== request) return;
      activate(text, source, sources.get(source), source);
    }
  } catch (error) {
    if (token !== request) return;
    announceError(error.message);
    if (currentSource) traceSelect.value = currentSource;
    else $('status').textContent = 'Trace unavailable';
  }
}

function render() {
  if (!trace) return;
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
  $('status').textContent = trace.vertices.length + ' vertices · ' + trace.edges.length + ' relationships';
  $('matches').textContent = hits.length + (hits.length === 1 ? ' matching vertex' : ' matching vertices');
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
  const count = trace.timeline.length;
  slider.value = cursor;
  $('previous').disabled = cursor === 0;
  $('next').disabled = cursor >= count;
  const latest = trace.timeline[cursor-1];
  const clock = !count ? 'No elapsed timestamps in this export.'
    : latest ? 'Event ' + cursor + ' of ' + count + ' · ' + latest.time.toFixed(3) + ' s · ' + shortLabel(latest.label)
    : 'Start · no timed events visible';
  $('time-summary').textContent = clock;
  slider.setAttribute('aria-valuetext', clock);
  $('time-caption').textContent = 'Elapsed seconds from the engine. Vertices without valid timestamps stay visible.';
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
  details.replaceChildren();
  const vertex = trace.byId.get(selected);
  if (!vertex) {
    add(details, 'p', 'Select a vertex or relationship to inspect its exported data.', 'muted');
    return;
  }
  const heading = add(details, 'h4', shortLabel(vertex.label));
  heading.tabIndex = -1;
  fields(details, [['ID', vertex.id], ['Type', vertex.type], ['Label', vertex.label], ['Elapsed time',
    vertex.time === null ? vertex.date : vertex.time.toFixed(3) + ' s']]);
  if (selectedEdge) {
    const edge = selectedEdge;
    add(details, 'h4', 'Relationship details');
    fields(details, [
      ['ID', edge.id], ['Type', edge.relation], ['Label', edge.label], ['Value', edge.value],
      ['Source', trace.byId.get(edge.source).label + ' · ' + edge.source],
      ['Target', trace.byId.get(edge.target).label + ' · ' + edge.target]
    ]);
    const neighbor = edge.source === selected ? edge.target : edge.source;
    const jump = button(details, 'Inspect ' + shortLabel(trace.byId.get(neighbor).label), () => {
      selectVertex(neighbor, true);
      details.querySelector('h4')?.focus();
    });
    jump.className = 'neighbor';
  }
  if (vertex.attributes.length) {
    add(details, 'h4', 'Attributes');
    fields(details, vertex.attributes);
  }
  add(details, 'h4', 'Relationships');
  const edges = trace.adjacent.get(selected).filter(edge => visible.has(edge.source) && visible.has(edge.target));
  if (!edges.length) {
    add(details, 'p', 'No relationships visible at this point.', 'muted');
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
    if (edges.length > pageSize) button(details, 'Show more relationships', () => {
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

traceSelect.addEventListener('change', () => void loadSource(traceSelect.value));
$('import-file').addEventListener('change', async event => {
  const input = event.currentTarget;
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  const token = ++request;
  try {
    if (file.size > limits.bytes) throw new Error('Select a JSON file smaller than 8 MiB.');
    const text = await file.text();
    if (token !== request) return;
    const decoded = parseTrace(text);
    fileData = { text, name:file.name };
    showSourceOption('file', file.name);
    activate(text, 'file', 'Imported file: ' + file.name + '. Processed locally.', file.name, decoded);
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
$('start-game').addEventListener('click', event => {
  const trigger = event.currentTarget;
  if (game) {
    game.remove();
    game = null;
    gameStatus.textContent = liveData ? 'Game stopped. The last captured trace is still available.' : 'Game stopped.';
    trigger.textContent = 'Load game';
    return;
  }
  game = document.createElement('iframe');
  game.title = 'Godot coin collector';
  game.src = 'play/index.html';
  $('game-frame').append(game);
  trigger.textContent = 'Close game';
  gameStatus.textContent = 'Starting Godot. Click the game to focus it. If startup fails, try a browser with WebGL 2 enabled.';
});
window.addEventListener('message', event => {
  if (!game || event.source !== game.contentWindow || event.origin !== location.origin ||
      typeof event.data !== 'string' || !event.data.startsWith(prefix)) return;
  const captured = event.data.slice(prefix.length);
  if (captured.length > limits.bytes) return;
  liveData = captured;
  inspectLive.disabled = false;
  if (!gameStatus.textContent.startsWith('Godot is running')) {
    gameStatus.textContent = 'Godot is running and has exported a trace. Play the sample, then inspect the latest capture.';
  }
});
inspectLive.addEventListener('click', () => {
  showSourceOption('live', 'Live Godot session');
  void loadSource('live');
  $('explorer').scrollIntoView({ block:'start' });
  traceSelect.focus({ preventScroll:true });
});

download.hidden = true;
void loadSource(traceSelect.value);
