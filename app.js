const $ = selector => document.querySelector(selector);
const { maps, terrain, shortest, trainable } = Rover;
const flag = '<svg viewBox="0 0 32 32"><path stroke="#ffe4cb" stroke-width="2" d="M7 29V3"/><path fill="#ff995e" d="M8 4h19l-6 6 6 6H8z"/></svg>';
const rock = s => '<svg viewBox="0 0 48 48"><g transform="rotate(' + s*83 + ' 24 24)">' +
  '<path fill="#475268" d="M4 22L11 9 28 4 43 17 40 35 29 43 11 39z"/>' +
  '<path fill="#66748a" d="M4 22L11 9 28 4 18 20z"/><path fill="#343e54" d="M4 22l14-2 12 10-1 13-18-4z"/>' +
  '<path fill="#273347" d="M30 30l13-13-3 18-11 8z"/><path fill="#59647a" d="M18 20L28 4l15 13-13 13z"/></g></svg>';

let world, agent, reference, tiles;
let training, driving;
function stop() {
  clearInterval(training);
  clearInterval(driving);
  training = driving = null;
  $('#train').textContent = '▶ Train';
  $('#drive').textContent = '▷ Run policy';
}

function load(rows, warm=false) {
  stop();
  world = terrain(rows);
  reference = shortest(world);
  agent = trainable(world);
  const { cells,start,goal,width } = world;
  tiles = Array.from(cells,(cell,s)=>{
    const b = document.createElement('button');
    const kind = s===start ? 'home' : s===goal ? 'flag' : cell==='#' ? 'rock' : 'floor';
    b.dataset.type = kind;
    b.disabled = s===start || s===goal;
    b.setAttribute('aria-label',kind + ', row ' + (Math.floor(s/width)+1) + ', column ' + (s%width+1));
    b.innerHTML = kind==='rock' ? rock(s) : kind==='flag' ? flag : '<span></span>';
    b.onclick = () => {
      const updated = rows.slice();
      const r = Math.floor(s/width), c = s%width;
      updated[r] = rows[r].slice(0,c) + (cell==='#' ? '.' : '#') + rows[r].slice(c+1);
      load(updated);
      tiles[s].focus({preventScroll:true});
    };
    return b;
  });
  $('#tiles').replaceChildren(...tiles);
  $('#train').disabled = $('#batch').disabled = !reference.length;
  $('#best').textContent = reference.length ? reference.length-1 : '—';
  train(warm ? 250 : 0);
}

function chart(history) {
  const groups = [];
  const start = Math.max(0, Math.ceil(history.length/10)*10 - 300);
  for (let i=start;i<history.length;i+=10) {
    const slice = history.slice(i,i+10);
    groups.push(slice.reduce((sum,r)=>sum+r.total,0)/slice.length);
  }
  const top = Math.max(20,...groups);
  const bottom = Math.min(-20,...groups);
  const points = groups.map((g,i)=>[groups.length===1 ? 150 : 300*i/(groups.length-1), 68 - (g-bottom)*64/(top-bottom)]);
  const path = points.map(p=>p.join(',')).join(' ');
  $('#plot').innerHTML = '<defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#66e0ce" stop-opacity=".35"/><stop offset="1" stop-color="#66e0ce" stop-opacity="0"/></linearGradient></defs>' +
    '<path d="M0 10h300M0 36h300M0 62h300" stroke="#324458" stroke-dasharray="3 4"/>' +
    (points.length ? '<polygon points="0,72 ' + path + ' 300,72" fill="url(#fill)"/><polyline fill="none" stroke-width="2" stroke="#66e0ce" points="' + path + '"/><circle fill="#66e0ce" r="3" cx="' + points.at(-1)[0] + '" cy="' + points.at(-1)[1] + '"/>' : '');
  $('#first').textContent = groups.length ? 'EP ' + (start+1) : 'Waiting for training';
  $('#last').textContent = groups.length ? 'EP ' + history.length : '';
  $('#reward').textContent = groups.length ? 'AVG ' + groups.at(-1).toFixed(1) : '—';
}
function position(s) {
  $('#rover').style.left = 100*(s%world.width)/world.width + '%';
  $('#rover').style.top = 100*Math.floor(s/world.width)/7 + '%';
}
function render() {
  const { route, status } = agent.evaluate();
  const done = status==='arrived';
  const gap = route.length - reference.length;
  const count = agent.history.length;
  $('#episodes').textContent = count;
  $('#steps').textContent = done ? route.length-1 : '—';
  $('#state').textContent = !reference.length ? 'BLOCKED' : training ? 'TRAINING' :
    !count ? 'READY' : !done ? 'LEARNING' : gap===0 ? 'OPTIMAL' : 'ARRIVED';
  $('#message').textContent = !reference.length ? 'No path to the flag. Remove a rock.' :
    !count ? 'Empty Q-table. Start training to explore the terrain.' :
    !done ? 'Current policy stops at ' + (status==='loop' ? 'a loop.' : 'an unseen tile.') + ' Keep training.' :
    gap===0 ? 'The learned route matches the shortest path length.' :
    'The rover takes ' + gap + ' extra steps. Explore more to look for shortcuts.';
  $('#drive').disabled = route.length<2;
  const points = route.map(s=>[(s%world.width)*10+5, Math.floor(s/world.width)*10+5]);
  $('#route').innerHTML = '<polyline points="' + points.join(' ') + '" fill="none" stroke="#61e8cf" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round"/>' +
    points.slice(1,-1).map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r=".72" fill="#c8fff1"/>').join('');
  tiles.forEach((b,s)=>{
    const type = b.dataset.type;
    b.className = type==='floor' && route.includes(s) ? 'visited' : type;
    if (type==='floor') {
      b.firstChild.textContent = $('#arrows').checked && agent.q[s].some(v=>v!==0) ? '↑→↓←'[agent.greedy(s)] : '';
      b.title = ['↑','→','↓','←'].map((d,i)=>d+' '+agent.q[s][i].toFixed(2)).join('   ');
    }
  });
  if (!driving) position(world.start);
  chart(agent.history);
}

function train(n) {
  const e = Number($('#epsilon').value)/100;
  for (let i=0;i<n;i++) agent.episode(e);
  render();
}
$('#train').onclick = () => {
  if (training) { stop(); render(); return; }
  stop();
  training = setInterval(()=>train(2),100);
  $('#train').textContent = 'Ⅱ Pause';
  train(2);
};
$('#batch').onclick = () => { stop(); train(100); };
$('#drive').onclick = () => {
  if (driving) { stop(); render(); return; }
  stop();
  render();
  const {route, status} = agent.evaluate();
  let i=0;
  $('#drive').textContent = '■ Stop rover';
  $('#state').textContent = 'DRIVING';
  driving = setInterval(()=>{
    position(route[++i]);
    if (i===route.length-1) {
      stop();
      $('#state').textContent = status==='arrived' ? 'ARRIVED' : 'STALLED';
      $('#drive').textContent = '▷ Run again';
    }
  },220);
};
$('#reset').onclick = () => { stop(); agent=trainable(world); render(); };
$('#arrows').onchange = render;
$('#epsilon').oninput = () => $('#pct').textContent = $('#epsilon').value+'%';
$('#epsilon').oninput();
$('#map').onchange = $('#restore').onclick = () => load(maps[$('#map').selectedIndex]);
$('#help').onclick = () => { stop(); render(); $('dialog').showModal(); };
load(maps[0],true);
