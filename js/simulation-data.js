
// Strict Corridor-Only Nodes and Connectivity Graph (S01 to S30)
// No S-node connects through a room; neighbors are only up/down/left/right in corridors.

window.SENSOR_NODES = {};
const exits = ["S01", "S15", "S21", "S30"]; // Example corridor-edge exits

for (let i = 1; i <= 30; i++) {
  let id = "S" + (i < 10 ? "0" + i : i);
  // Example placement for demonstration: Grid S01 (left-top) to S30 (right-bottom)
  // Assumes a schematic 3-row, 10-column corridor structure:
  let row = Math.floor((i - 1) / 10);
  let col = (i - 1) % 10;
  
  window.SENSOR_NODES[id] = {
    id: id,
    // Approximate positioning to look like standard corridor lines on a schematic plan
    x: 10 + col * 8.8,
    y: 20 + row * 28,
    neighbors: []
  };
}

// Strictly establish up/down/left/right connections within corridors only
Object.keys(window.SENSOR_NODES).forEach((id) => {
  let num = parseInt(id.replace("S", ""));
  let neighbors = [];
  
  // Left/Right neighbors in the same corridor row
  if (num % 10 !== 1) neighbors.push("S" + String(num - 1).padStart(2, '0'));
  if (num % 10 !== 0) neighbors.push("S" + String(num + 1).padStart(2, '0'));
  
  // Up/Down neighbors - corridor connections (e.g., left end, center hall, right end)
  // Example vertical corridor halls at S01, S05, S10 connect across rows
  if (num === 1 || num === 5 || num === 10) neighbors.push("S" + String(num + 10).padStart(2, '0'));
  if (num === 11 || num === 15 || num === 20) {
    neighbors.push("S" + String(num - 10).padStart(2, '0'));
    neighbors.push("S" + String(num + 10).padStart(2, '0'));
  }
  if (num === 21 || num === 25 || num === 30) neighbors.push("S" + String(num - 10).padStart(2, '0'));

  window.SENSOR_NODES[id].neighbors = neighbors;
});

window.EXITS = exits;
