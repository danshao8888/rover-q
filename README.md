# Rover Q · 月球车强化学习沙盒

**[Launch the simulator ↗](https://danshao8888.github.io/rover-q/)** · Tabular Q-learning · Editable terrain · No dependencies

A rover, a flag and 77 patches of lunar ground. Watch a policy emerge from trial and error, then change the terrain to see where it breaks.

[![Rover Q with a learned route across Ember Ridge and a live reward chart](preview.png)](https://danshao8888.github.io/rover-q/)

## Run an experiment

1. Click **Run policy** to replay the greedy route. The first view trains 250 episodes locally with seed 42.
2. Put a rock on the glowing path. Edits invalidate the old Q-table. **BFS best** immediately shows whether a route still exists.
3. Press **Train** or add 100 episodes at a time. Hover over a tile to inspect its four action values.
4. Compare training at 0% and 100% exploration using **Reset learning** between trials. Try to explain why the reward curve can be low even with an optimal greedy path.

## Two algorithms, separate jobs

The agent in [model.js](model.js) chooses among up, right, down and left using ε-greedy exploration. It learns only from observed transitions. A separate breadth-first search checks reachability and computes a reference distance on the unweighted grid. It never supplies rewards or training actions.

```text
target = reward                            if the flag is reached
         reward + 0.96 × max Q(next, ·)    otherwise
Q(state, action) += 0.32 × (target − Q(state, action))
```

A move costs 1 point, a collision costs 3, and reaching the goal pays 30. A 308-step limit truncates wandering episodes. Training breaks ties randomly. Evaluation uses a fixed tie order, stops on a cycle or unseen tile, and consumes no random numbers.

The chart shows mean **training** returns in groups of ten episodes (the last group can be partial). Policy steps use a separate rollout with exploration off. An optimal badge means the learned route from the start matches the BFS distance. It says nothing about unvisited states.

## Reproduce the results

Open `index.html` directly. For tests and a deterministic sweep with Node.js 22+ run

```sh
node --test
node benchmark.js
```

Each cell shows how many of 50 seeds (1–50) reached the flag with a greedy path of exactly the BFS length. Exploration stays at 22%.

| Map | BFS steps | 50 episodes | 250 episodes | 1,000 episodes |
|---|---:|---:|---:|---:|
| Ember Ridge | 16 | 25/50 | 50/50 | 50/50 |
| Rift Valley | 18 | 32/50 | 50/50 | 50/50 |
| Twin Craters | 18 | 32/50 | 50/50 | 50/50 |

These small, deterministic layouts favor tabular learning. Different terrain or exploration settings can take much longer. If the full map is already available and the sole objective is the shortest path, BFS is the simpler solution.

## 中文玩法

点 **Reset learning** 清空经验，再点 **Train** 观察路线变化。橙旗是终点，青色线是当前策略走出的路径。点击格子增减岩石，滑杆控制随机探索比例。训练时会随机试错，**Run policy** 只按当前最高分动作行驶，所以训练回报和最短路长度可能同时呈现不同趋势。
