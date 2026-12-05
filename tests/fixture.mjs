// Synthetic stress fixture for tests only. It does not represent gameplay capture.
export function stressFixture(size, edges) {
  return JSON.stringify({
    vertices: Array.from({ length:size }, (_, index) => ({
      id:'v' + index, label:'Test event ' + index, type:index ? 'Activity' : 'Agent',
      date:String(Math.floor(index / 3) * .01), attributes:[{ name:'value', value:String(index) }]
    })),
    edges: Array.from({ length:edges }, (_, index) => ({
      id:'e' + index, source:'v' + index % size,
      target:'v' + (index + Math.floor(index / size) + 1) % size,
      relation:'WasAssociatedWith', label:'Test', value:''
    }))
  });
}
