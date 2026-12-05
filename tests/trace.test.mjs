import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { layoutTrace, parseTrace, visibleAt } from '../trace.mjs';
import { stressFixture } from './fixture.mjs';

test('the two real exports have valid endpoints and recorded times', async () => {
  for (const [name, vertices, edges] of [['coin-collection', 3, 2], ['round-trace', 21, 20]]) {
    const trace = parseTrace(await readFile(new URL('../' + name + '.json', import.meta.url), 'utf8'));
    assert.equal(trace.vertices.length, vertices);
    assert.equal(trace.edges.length, edges);
    assert.equal(trace.timeline.length, vertices);
  }
});
test('timeline orders timestamps and preserves export order on ties', () => {
  const trace = parseTrace(JSON.stringify({
    vertices: [
      { id:'a', date:'1.2', type:'Agent' },
      { id:'b', date:'1.0', type:'Activity' },
      { id:'c', date:'1.0', type:'Activity' },
      { id:'untimed', type:'Entity' }
    ], edges:[]
  }));
  assert.deepEqual(trace.timeline.map(vertex => vertex.id), ['b','c','a']);
  assert.deepEqual(trace.vertices.filter(vertex => visibleAt(vertex, 1, trace)).map(vertex => vertex.id), ['b','untimed']);
  assert.equal(layoutTrace(trace).points.size, 4);
});
test('invalid uploads are rejected before they replace a graph', () => {
  assert.throws(() => parseTrace('invalid'), /valid JSON/);
  assert.throws(() => parseTrace('{"vertices":[{"id":"v","type":"Agent"},{"id":"v","type":"Activity"}],"edges":[]}'), /Duplicate vertex/);
  assert.throws(() => parseTrace('{"vertices":[],"edges":[{"id":"e","source":"a","target":"b","relation":"R"}]}'), /Unknown endpoint/);
  assert.throws(() => parseTrace(stressFixture(5001,0)), /up to 5,000/);
  assert.throws(() => parseTrace(stressFixture(50,20001)), /20,000/);
});
test('maximum-size synthetic graph has a finite layout and indexed relationships', () => {
  const trace = parseTrace(stressFixture(5000,20000));
  const layout = layoutTrace(trace);
  assert.equal(layout.points.size, 5000);
  assert.ok(layout.width > 0 && layout.height > 0);
  assert.ok([...layout.points.values()].every(point => Number.isFinite(point.x) && Number.isFinite(point.y)));
  assert.equal(trace.adjacent.get('v0').length, 8);
});
