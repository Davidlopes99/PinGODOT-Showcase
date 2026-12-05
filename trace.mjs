export const limits = { bytes: 8 * 1024 * 1024, vertices: 5000, edges: 20000 };
const types = new Set(['Agent', 'Activity', 'Entity']);
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const string = (value, fallback = '') => typeof value === 'string' ? value : fallback;
const required = (value, label) => {
  if (!string(value).trim()) throw new Error(label + ' must be a non-empty string.');
  return value;
};

export function parseTrace(text) {
  let raw;
  try { raw = JSON.parse(text); }
  catch { throw new Error('The file does not contain valid JSON.'); }
  if (!record(raw) || !Array.isArray(raw.vertices) || !Array.isArray(raw.edges)) {
    throw new Error('A PinGODOT export needs vertices and edges arrays.');
  }
  if (raw.vertices.length > limits.vertices || raw.edges.length > limits.edges) {
    throw new Error('This viewer supports up to 5,000 vertices and 20,000 relationships per file.');
  }
  const byId = new Map();
  const adjacent = new Map();
  const vertices = raw.vertices.map((entry, index) => {
    if (!record(entry)) throw new Error('Every vertex must be an object.');
    const id = required(entry.id, 'Vertex ID');
    if (byId.has(id)) throw new Error('Duplicate vertex ID: ' + id);
    if (!types.has(entry.type)) throw new Error('Unsupported vertex type for ' + id + '.');
    const rawTime = typeof entry.date === 'number' ? entry.date : string(entry.date).trim();
    const number = rawTime === '' ? NaN : Number(rawTime);
    const vertex = {
      id, type: entry.type, label: string(entry.label) || id, date: String(rawTime),
      time: Number.isFinite(number) && number >= 0 ? number : null, index,
      attributes: Array.isArray(entry.attributes) ? entry.attributes.filter(record).map(
        attribute => [string(attribute.name, '(unnamed)'), typeof attribute.value === 'string'
          ? attribute.value : JSON.stringify(attribute.value) ?? '']) : []
    };
    byId.set(id, vertex);
    adjacent.set(id, []);
    return vertex;
  });
  const seen = new Set();
  const edges = raw.edges.map(entry => {
    if (!record(entry)) throw new Error('Every relationship must be an object.');
    const id = required(entry.id, 'Relationship ID');
    if (seen.has(id)) throw new Error('Duplicate relationship ID: ' + id);
    seen.add(id);
    const { source, target } = entry;
    if (!byId.has(source) || !byId.has(target)) throw new Error('Unknown endpoint on relationship ' + id + '.');
    const edge = {
      id, source, target, label: string(entry.label), relation: required(entry.relation, 'Relationship type'),
      value: typeof entry.value === 'string' ? entry.value : JSON.stringify(entry.value) ?? ''
    };
    adjacent.get(source).push(edge);
    if (source !== target) adjacent.get(target).push(edge);
    return edge;
  });
  const timeline = vertices.filter(vertex => vertex.time !== null).sort(
    (left, right) => left.time - right.time || left.index - right.index);
  return { vertices, edges, byId, adjacent, timeline };
}

export function layoutTrace(trace) {
  // Lay out each connected component in breadth-first levels around its most connected vertex.
  // Split broad levels into rows so large fan-outs remain navigable.
  const points = new Map();
  let offset = 0;
  let width = 1;
  const roots = [...trace.vertices].sort((a, b) =>
    trace.adjacent.get(b.id).length - trace.adjacent.get(a.id).length || a.index - b.index);
  const visited = new Set();
  for (const { id } of roots) {
    if (visited.has(id)) continue;
    const levels = [[id]];
    visited.add(id);
    for (let depth = 0; depth < levels.length; depth++) {
      const next = [];
      for (const vertex of levels[depth]) {
        for (const edge of trace.adjacent.get(vertex)) {
          const neighbor = vertex === edge.source ? edge.target : edge.source;
          if (visited.has(neighbor)) continue;
          visited.add(neighbor);
          next.push(neighbor);
        }
      }
      if (next.length) levels.push(next);
    }
    if (levels.length === 2 && levels[1].length >= 5 && levels[1].length <= 32) {
      const radius = Math.max(130, levels[1].length * 11);
      points.set(id, { x:radius, y:offset+radius });
      levels[1].forEach((vertex, index, ring) => {
        const angle = -Math.PI / 2 + index * 2 * Math.PI / ring.length;
        points.set(vertex, { x:radius+Math.cos(angle)*radius, y:offset+radius+Math.sin(angle)*radius });
      });
      width = Math.max(width, radius*2);
      offset += radius*2 + 150;
      continue;
    }
    const cols = Math.min(12, Math.max(...levels.map(level => level.length)));
    const componentWidth = (cols - 1) * 112;
    let row = 0;
    for (const level of levels) {
      for (let start = 0; start < level.length; start += cols) {
        const items = level.slice(start, start + cols);
        items.forEach((vertex, index) => points.set(vertex, {
          x: componentWidth / 2 + (index - (items.length - 1) / 2) * 112,
          y: offset + row * 100
        }));
        row++;
      }
    }
    width = Math.max(width, componentWidth);
    offset += row * 100 + 50;
  }
  return { points, width, height: Math.max(1, offset - 150) };
}

export function visibleAt(vertex, cursor, trace) {
  if (cursor === trace.timeline.length || vertex.time === null) return true;
  if (cursor === 0) return false;
  const last = trace.timeline[cursor - 1];
  return vertex.time < last.time || (vertex.time === last.time && vertex.index <= last.index);
}

export function shortLabel(label) {
  return label.replace(/^Main_/, '').replace(/_/g, ' ');
}
