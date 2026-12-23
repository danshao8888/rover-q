// The planner is an independent reference. The learner never consults it.
const Rover = (() => {
  const maps = [
    ['..#.....#..',
     '..#..#.....',
     '....###..#.',
     '.##...#..#.',
     '...#..##...',
     '.#.#.....#.',
     '.....#.....'],
    ['.#...#.....',
     '.#.#.#.###.',
     '...#...#...',
     '.#######.##',
     '.....#.....',
     '.###...###.',
     '...####....'],
    ['...#.......',
     '.#.#.###.#.',
     '.#...#...#.',
     '..##...##..',
     '.#..#.#..#.',
     '....#...#..',
     '..#....#...']
  ];
  function randomSource(seed) {
    return () => ((seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 2**32);
  }

  // State indices run left-to-right, top-to-bottom.
  function terrain(rows) {
    const width = rows[0].length;
    const size = width * rows.length;
    const start = size - width, goal = width - 1;
    const cells = rows.join('');
    const next = Array.from(cells, (tile,s) => {
      const candidates = [s-width, s+1, s+width, s-1];
      if (s%width===0) candidates[3] = -1;
      if (s%width===width-1) candidates[1] = -1;
      return candidates.map(t => tile==='#' || cells[t]!=='.' ? s : t);
    });
    return { width, size, start, goal, cells, next };
  }

  function shortest({next,start,goal}) {
    const queue = [start];
    const prev = new Map([[start,null]]);
    for (let i=0; i<queue.length; i++) {
      const s = queue[i];
      if (s===goal) {
        const route = [];
        for (let t=goal;t!==null;t=prev.get(t)) route.push(t);
        return route.reverse();
      }
      for (const t of next[s]) {
        if (prev.has(t)) continue;
        queue.push(t);
        prev.set(t,s);
      }
    }
    return [];
  }

  function update(current, reward, nextBest, done, alpha=.32, gamma=.96) {
    const target = done ? reward : reward + gamma * nextBest;
    return current + alpha * (target - current);
  }

  function trainable(world,seed=42) {
    const { start,goal,next,size } = world;
    const random = randomSource(seed);
    const q = Array.from({length:size},()=>[0,0,0,0]);
    const history = [];
    function greedy(s, randomTie=false) {
      const best = Math.max(...q[s]);
      if (!randomTie) return q[s].indexOf(best);
      const ties = [0,1,2,3].filter(a=>q[s][a]===best);
      return ties[Math.floor(random()*ties.length)];
    }
    function episode(epsilon=.22) {
      let s = start;
      let steps = 0;
      let total = 0;
      while (s!==goal && steps < size*4) {
        const a = random()<epsilon ? Math.floor(random()*4) : greedy(s,true);
        const t = next[s][a];
        const reward = t===goal ? 30 : t===s ? -3 : -1;
        q[s][a] = update(q[s][a], reward, Math.max(...q[t]), t===goal);
        steps++;
        total += reward;
        s = t;
      }
      const record = { steps, total, success:s===goal };
      history.push(record);
      return record;
    }
    // A fixed tie-break makes evaluation repeatable and leaves the RNG untouched.
    function evaluate() {
      const route = [start];
      const seen = new Set(route);
      let s = start;
      while (s!==goal) {
        if (q[s].every(v=>v===0)) return {route,status:'unseen'};
        s = next[s][greedy(s)];
        if (seen.has(s)) return {route,status:'loop'};
        seen.add(s);
        route.push(s);
      }
      return {route,status:'arrived'};
    }
    return { q, history, episode, evaluate, greedy };
  }
  return { maps, terrain, shortest, trainable, update };
})();
if (typeof module !== 'undefined') module.exports = Rover;
