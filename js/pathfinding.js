
// Strict Corridor-Based A* Pathfinding Logic
const corridorRoutes = {
  // We use strict coordinates in simulation-data.js now, so can directly connect.
  // We use directly established neighbors there to ensure corridor-only movement.
};

function runAStar(startNodeId, targetExits, nodesMap, fireLocation) {
  if (!startNodeId || !nodesMap || !nodesMap[startNodeId]) return null;

  const FIRE_HAZARD_RADIUS = 3.5; //Nodes radius threshold
  const EXTREME_HAZARD_PENALTY = 99999; // Penalty to completely avoid fire exit

  // 1. Reset Hazard Penalty and calculate fire distance
  Object.keys(nodesMap).forEach(id => {
    const node = nodesMap[id];
    node.hazardPenalty = 0;
    node.isBlockedByFire = false;

    if (fireLocation && nodesMap[fireLocation]) {
      const fireNode = nodesMap[fireLocation];
      const dist = Math.hypot(node.x - fireNode.x, node.y - fireNode.y);

      if (dist < 1.2) {
        node.isBlockedByFire = true; // Complete blockade at fire origin
      } else if (dist <= FIRE_HAZARD_RADIUS) {
        node.hazardPenalty = (FIRE_HAZARD_RADIUS - dist) * EXTREME_HAZARD_PENALTY;
      }
    }
  });

  // 2. Filter out exits that are near fire or blocked by fire
  let validExits = targetExits.filter(exitId => {
    const exitNode = nodesMap[exitId];
    return exitNode && !exitNode.isBlockedByFire && exitNode.hazardPenalty < EXTREME_HAZARD_PENALTY / 2;
  });

  // Fallback if all exits blocked, pick least dangerous
  if (validExits.length === 0) validExits = targetExits;

  // 3. Multi-destination A* search
  let bestPath = null;
  let minTotalCost = Infinity;

  for (let exitId of validExits) {
    const pathResult = computeSingleAStar(startNodeId, exitId, nodesMap);
    if (pathResult && pathResult.totalCost < minTotalCost) {
      minTotalCost = pathResult.totalCost;
      bestPath = pathResult;
    }
  }

  return bestPath;
}

function computeSingleAStar(startId, goalId, nodesMap) {
  let openSet = [startId];
  let cameFrom = {};
  let gScore = {};
  let fScore = {};

  Object.keys(nodesMap).forEach(id => {
    gScore[id] = Infinity;
    fScore[id] = Infinity;
  });

  gScore[startId] = 0;
  fScore[startId] = heuristic(nodesMap[startId], nodesMap[goalId]);

  while (openSet.length > 0) {
    // Get node with lowest fScore
    openSet.sort((a, b) => fScore[a] - fScore[b]);
    let currentId = openSet.shift();

    if (currentId === goalId) {
      // Reconstruct path
      let path = [currentId];
      while (cameFrom[path[0]]) {
        path.unshift(cameFrom[path[0]]);
      }
      return { path: path, totalCost: gScore[goalId], exitId: goalId };
    }

    let currentNode = nodesMap[currentId];
    if (currentNode.isBlockedByFire && currentId !== startId) continue;

    // Strict corridor neighbors established in simulation-data.js
    let neighbors = currentNode.neighbors || [];

    for (let neighborId of neighbors) {
      let neighborNode = nodesMap[neighborId];
      if (!neighborNode || neighborNode.isBlockedByFire) continue; // Prevent clipping through fire zone

      // Standard distance cost + fire hazard penalty + sensor risk cost
      let dist = Math.hypot(currentNode.x - neighborNode.x, currentNode.y - neighborNode.y);
      let tentativeG = gScore[currentId] + dist + (neighborNode.hazardPenalty || 0) + (neighborNode.risk || 0) * 50;

      if (tentativeG < gScore[neighborId]) {
        cameFrom[neighborId] = currentId;
        gScore[neighborId] = tentativeG;
        fScore[neighborId] = tentativeG + heuristic(neighborNode, nodesMap[goalId]);

        if (!openSet.includes(neighborId)) {
          openSet.push(neighborId);
        }
      }
    }
  }

  return null;
}

function heuristic(nodeA, nodeB) {
  if (!nodeA || !nodeB) return 0;
  return Math.hypot(nodeA.x - nodeB.x, nodeA.y - nodeB.y);
}
