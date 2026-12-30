import { shortLabel } from './trace.mjs';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const length = (first, second) => Math.hypot(first.x - second.x, first.y - second.y);
const center = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function mountGraph(canvas, zoomOutput, select, selectEdge) {
  const ctx = canvas.getContext('2d');
  const theme = matchMedia('(prefers-color-scheme:dark)');
  const pointers = new Map();
  let colors, graph, layout, state;
  let width = 1, height = 1, dpr = 1, scale = 1, left = 0, top = 0;
  let pending = false, dragging = false, userTransformed = false;

  function palette() {
    const source = getComputedStyle(canvas);
    colors = Object.fromEntries(['ink','muted','border','line','agent','activity','entity','surface','selected']
      .map(name => [name, source.getPropertyValue('--' + name).trim()]));
    refresh();
  }
  function resize() {
    const box = canvas.getBoundingClientRect();
    const nextWidth = Math.max(1, Math.round(box.width));
    const nextHeight = Math.max(1, Math.round(box.height));
    const changed = width !== nextWidth || height !== nextHeight;
    const prevWidth = width;
    const prevHeight = height;
    width = nextWidth;
    height = nextHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    if (changed && layout) {
      if (userTransformed) {
        // Preserve the user's chosen zoom level and world-space center across viewport/orientation resizes.
        left += (width - prevWidth) / 2;
        top += (height - prevHeight) / 2;
        refresh();
      } else {
        fit();
      }
    } else {
      refresh();
    }
  }
  function refresh() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      paint();
    });
  }
  function projected(point) {
    return { x: point.x * scale + left, y: point.y * scale + top };
  }
  function fit() {
    if (layout) {
      scale = clamp(Math.min((width - 96) / Math.max(1, layout.width),
        (height - 90) / Math.max(1, layout.height)), .018, 1.65);
      left = (width - layout.width * scale) / 2;
      top = (height - layout.height * scale) / 2;
      userTransformed = false;
      zoomOutput.textContent = Math.round(scale * 100) + '%';
      refresh();
    }
  }
  function zoom(multiplier, local = { x: width / 2, y: height / 2 }) {
    const next = clamp(scale * multiplier, .018, 5);
    const ratio = next / scale;
    left = local.x - (local.x - left) * ratio;
    top = local.y - (local.y - top) * ratio;
    scale = next;
    userTransformed = true;
    zoomOutput.textContent = Math.round(scale * 100) + '%';
    refresh();
  }
  function focus(id) {
    const point = layout?.points.get(id);
    if (!point) return;
    scale = Math.max(.8, scale);
    top = height / 2 - point.y * scale;
    left = width / 2 - point.x * scale;
    userTransformed = true;
    zoomOutput.textContent = Math.round(scale * 100) + '%';
    refresh();
  }

  function paint() {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!graph || !state || !colors) return;
    ctx.fillStyle = colors.border;
    const gap = 24;
    for (let x = ((left % gap) + gap) % gap; x < width; x += gap) {
      for (let y = ((top % gap) + gap) % gap; y < height; y += gap) ctx.fillRect(x, y, 1, 1);
    }
    const dot = clamp(8 * scale, 2, 13);
    const selected = state.selected;
    const edges = state.selectionEdges;
    const visible = state.visible;
    const selectedRelation = state.selectedRelation;
    const hasSelection = Boolean(selected || selectedRelation);
    const screen = new Map();
    for (const id of visible) screen.set(id, projected(layout.points.get(id)));

    function strokeRelations(match, color, lineWidth, opacity) {
      ctx.strokeStyle = ctx.fillStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      const tips = [];
      for (const edge of graph.edges) {
        if (!match(edge)) continue;
        const a = screen.get(edge.source);
        const b = screen.get(edge.target);
        if (!a || !b || Math.min(a.x, b.x) > width + 25 || Math.max(a.x, b.x) < -25 ||
            Math.min(a.y, b.y) > height + 25 || Math.max(a.y, b.y) < -25) continue;
        if (edge.source === edge.target) {
          ctx.moveTo(a.x + dot * 2.1, a.y - dot);
          ctx.arc(a.x + dot, a.y - dot, dot * 1.1, 0, Math.PI * 2);
          continue;
        }
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const end = { x:b.x - Math.cos(angle)*(dot+2), y:b.y - Math.sin(angle)*(dot+2) };
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(end.x, end.y);
        if (scale > .18) tips.push([end, angle]);
      }
      ctx.stroke();
      ctx.beginPath();
      for (const [point, angle] of tips) {
        const size = clamp(7 * scale, 4, 9);
        ctx.moveTo(point.x, point.y);
        ctx.lineTo(point.x - size * Math.cos(angle - .48), point.y - size * Math.sin(angle - .48));
        ctx.lineTo(point.x - size * Math.cos(angle + .48), point.y - size * Math.sin(angle + .48));
        ctx.closePath();
      }
      ctx.fill();
    }
    strokeRelations(edge => !edges.has(edge.id), colors.line, 1, hasSelection ? .25 : .72);
    if (edges.size) strokeRelations(edge => edges.has(edge.id) && edge.id !== selectedRelation,
      colors.agent, 1.75, .86);
    if (selectedRelation) strokeRelations(edge => edge.id === selectedRelation, colors.selected, 3, 1);

    const labels = [];
    const colored = state.focused;
    for (const vertex of graph.vertices) {
      const point = screen.get(vertex.id);
      if (!point || point.x < -25 || point.x > width + 25 || point.y < -30 || point.y > height + 30) continue;
      const active = selected === vertex.id || colored.has(vertex.id);
      const matched = state.matched.has(vertex.id);
      ctx.globalAlpha = active ? 1 : hasSelection || !matched ? .54 : 1;
      ctx.fillStyle = colors[vertex.type.toLowerCase()];
      const {x, y} = point;
      if (selected === vertex.id) {
        ctx.strokeStyle = colors.selected;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, dot + 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      if (vertex.type === 'Activity') ctx.rect(x-dot*.82, y-dot*.82, dot*1.64, dot*1.64);
      else if (vertex.type === 'Entity') {
        ctx.moveTo(x, y-dot);
        ctx.lineTo(x+dot,y); ctx.lineTo(x,y+dot); ctx.lineTo(x-dot,y);
        ctx.closePath();
      } else ctx.arc(x, y, dot, 0, Math.PI * 2);
      ctx.fill();
      if (active || (scale >= .8 && matched && labels.length < 36)) {
        labels.push({ x, y: y + dot + 16, text: shortLabel(vertex.label), priority: selected === vertex.id ? 2 : active ? 1 : 0 });
      }
    }
    labels.sort((a, b) => b.priority - a.priority);
    ctx.textAlign = 'center';
    const occupied = [];
    for (const label of labels) {
      ctx.font = (label.priority ? '700 ' : '550 ') + '12px system-ui';
      ctx.globalAlpha = label.priority ? 1 : .88;
      const text = label.text.length > 23 ? label.text.slice(0, 21) + '…' : label.text;
      const half = ctx.measureText(text).width / 2 + 5;
      const x = clamp(label.x, half, width-half);
      const y = clamp(label.y, 14, height-5);
      const box = { left:x-half, right:x+half, top:y-13, bottom:y+4 };
      if (occupied.some(other => box.left < other.right && box.right > other.left &&
          box.top < other.bottom && box.bottom > other.top)) continue;
      occupied.push(box);
      ctx.strokeStyle = colors.surface;
      ctx.lineWidth = 3;
      ctx.strokeText(text, x, y);
      ctx.fillStyle = colors.ink;
      ctx.fillText(text, x, y);
    }
    ctx.globalAlpha = 1;
  }

  function local(event) {
    const box = canvas.getBoundingClientRect();
    return { x:event.clientX-box.left, y:event.clientY-box.top };
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    if (pointers.size === 0) dragging = false;
    const point = local(event);
    pointers.set(event.pointerId, { ...point, start:point });
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    const current = pointers.get(event.pointerId);
    if (!current) return;
    const point = local(event);
    const partner = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
    if (partner) {
      const from = center(current, partner);
      const to = center(point, partner);
      zoom(length(point, partner) / Math.max(1, length(current, partner)), from);
      left += to.x - from.x;
      top += to.y - from.y;
      dragging = true;
      userTransformed = true;
    } else {
      if (length(current.start, point) > 5) dragging = true;
      if (dragging) {
        left += point.x-current.x;
        top += point.y-current.y;
        userTransformed = true;
      }
    }
    pointers.set(event.pointerId, { ...point, start:current.start });
    refresh();
  });
  canvas.addEventListener('pointerup', event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (!dragging && pointers.size === 0) pick(local(event));
  });
  const forgetPointer = event => pointers.delete(event.pointerId);
  canvas.addEventListener('pointercancel', forgetPointer);
  canvas.addEventListener('lostpointercapture', forgetPointer);
  canvas.addEventListener('wheel', event => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoom(event.deltaY < 0 ? 1.15 : 1/1.15, local(event));
  }, { passive:false });
  canvas.addEventListener('keydown', event => {
    const step = 48;
    switch (event.key) {
      case '+': case '=': zoom(1.25); break;
      case '-': zoom(.8); break;
      case '0': case 'Home': fit(); break;
      case 'ArrowLeft': left += step; userTransformed = true; break;
      case 'ArrowRight': left -= step; userTransformed = true; break;
      case 'ArrowUp': top += step; userTransformed = true; break;
      case 'ArrowDown': top -= step; userTransformed = true; break;
      default: return;
    }
    event.preventDefault();
    refresh();
  });
  function pick(point) {
    if (!graph || !state) return;
    let distance = clamp(scale * 8, 9, 16);
    let hit;
    for (const id of state.visible) {
      const found = length(point, projected(layout.points.get(id)));
      if (found < distance) { distance = found; hit = id; }
    }
    if (hit) { select(hit); return; }
    let edgeHit;
    distance = 7;
    for (const edge of graph.edges) {
      if (!state.visible.has(edge.source) || !state.visible.has(edge.target)) continue;
      const a = projected(layout.points.get(edge.source));
      const b = projected(layout.points.get(edge.target));
      const dx = b.x-a.x, dy = b.y-a.y;
      const fraction = clamp(((point.x-a.x)*dx + (point.y-a.y)*dy) / (dx*dx+dy*dy || 1), 0, 1);
      const found = length(point, { x:a.x+fraction*dx, y:a.y+fraction*dy });
      if (found < distance) { distance = found; edgeHit = edge; }
    }
    if (edgeHit) selectEdge(edgeHit);
  }
  const getView = () => ({ scale, left, top, width, height, userTransformed });
  canvas.__pingodotView = getView;
  new ResizeObserver(resize).observe(canvas);
  theme.addEventListener('change', palette);
  palette();
  return {
    fit, focus, zoom, getView,
    load(next, positions) { graph = next; layout = positions; fit(); },
    update(next) { state = next; refresh(); }
  };
}
