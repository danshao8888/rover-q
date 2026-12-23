const { maps, terrain, shortest, trainable } = require('./model.js');

for (const [i, rows] of maps.entries()) {
  const world = terrain(rows);
  const baseline = shortest(world).length - 1;
  for (const rounds of [50, 250, 1000]) {
    let arrived = 0, optimal = 0, excess = 0;
    for (let seed=1;seed<=50;seed++) {
      const agent = trainable(world,seed);
      for (let j=0;j<rounds;j++) agent.episode();
      const result = agent.evaluate();
      if (result.status==='arrived') {
        arrived++;
        const gap = result.route.length - 1 - baseline;
        excess += gap;
        if (gap===0) optimal++;
      }
    }
    console.log('Map',i+1,'BFS',baseline,'episodes',rounds,'arrived',arrived,
      'optimal',optimal,'mean excess on arrivals',arrived ? (excess/arrived).toFixed(2) : 'n/a');
  }
}
