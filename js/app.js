
let myLocation = "S03";
let fireLocation = null;
let selectionMode = "none"; // 'myLocation' or 'fireLocation'
let horizon = "0";

document.addEventListener("DOMContentLoaded", () => {
  initUI();
  renderSensors();
  updatePathAndDisplay();
});

function initUI() {
  const startSelect = document.getElementById("start");
  if (startSelect && window.SENSOR_NODES) {
    startSelect.innerHTML = "";
    Object.keys(window.SENSOR_NODES).forEach(id => {
      let opt = document.createElement("option");
      opt.value = id;
      opt.textContent = id + " 복도";
      if (id === myLocation) opt.selected = true;
      startSelect.appendChild(opt);
    });
    
    startSelect.addEventListener("change", (e) => {
      myLocation = e.target.value;
      updatePathAndDisplay();
    });
  }

  const horizonSelect = document.getElementById("horizon");
  if (horizonSelect) {
    horizonSelect.addEventListener("change", (e) => {
      horizon = e.target.value;
      document.getElementById("shown").textContent = horizon === "0" ? "현재" : horizon + "초 뒤";
      document.getElementById("mapHorizon").textContent = horizon === "0" ? "현재" : horizon + "초 뒤";
      updatePathAndDisplay();
    });
  }

  // Location selection buttons
  const selectMyBtn = document.getElementById("selectMyLocation");
  const selectFireBtn = document.getElementById("selectFireLocation");
  const clearFireBtn = document.getElementById("clearFireLocation");
  const modeLabel = document.getElementById("selectionModeLabel");

  if (selectMyBtn) {
    selectMyBtn.addEventListener("click", () => {
      selectionMode = "myLocation";
      if (modeLabel) modeLabel.textContent = "📍 내 위치 선택";
    });
  }

  if (selectFireBtn) {
    selectFireBtn.addEventListener("click", () => {
      selectionMode = "fireLocation";
      if (modeLabel) modeLabel.textContent = "🔥 발화 위치 선택";
    });
  }

  if (clearFireBtn) {
    clearFireBtn.addEventListener("click", () => {
      fireLocation = null;
      selectionMode = "none";
      if (modeLabel) modeLabel.textContent = "일반";
      document.getElementById("fireSummary").textContent = "선택 안 함";
      
      // Reset risks (hack for testing without backend)
      Object.keys(window.SENSOR_NODES).forEach(id => {
        window.SENSOR_NODES[id].risk = 0;
      });
      
      updatePathAndDisplay();
    });
  }
}

function renderSensors() {
  const sensorLayer = document.getElementById("sensorLayer");
  if (!sensorLayer || !window.SENSOR_NODES) return;

  sensorLayer.innerHTML = "";

  Object.keys(window.SENSOR_NODES).forEach(id => {
    let node = window.SENSOR_NODES[id];
    let el = document.createElement("div");
    el.className = "sensor";
    // Sensor positioning fixed in CSS (transform: translate(-50%, -50%))
    el.style.left = node.x + "%";
    el.style.top = node.y + "%";
    el.textContent = id.replace("S", "");

    // Sensor click handler for location setting
    el.addEventListener("click", (e) => {
      e.stopPropagation(); // Don't trigger mapArea click
      if (selectionMode === "myLocation") {
        myLocation = id;
        document.getElementById("start").value = id;
        selectionMode = "none";
        document.getElementById("selectionModeLabel").textContent = "일반";
      } else if (selectionMode === "fireLocation") {
        fireLocation = id;
        selectionMode = "none";
        document.getElementById("selectionModeLabel").textContent = "일반";
        document.getElementById("fireSummary").textContent = fireLocation + " 복도";

        // Calculate surrounding risk (hack for test)
        const fireNode = window.SENSOR_NODES[fireId];
        if (fireNode) {
          Object.keys(window.SENSOR_NODES).forEach(id => {
            let n = window.SENSOR_NODES[id];
            let dist = Math.hypot(n.x - fireNode.x, n.y - fireNode.y);
            // S-nodes within strict corridor range
            if (dist < 10) n.risk = 1.0;
            else if (dist < 20) n.risk = 0.6;
            else if (dist < 30) n.risk = 0.3;
          });
        }
      }
      updatePathAndDisplay();
    });

    sensorLayer.appendChild(el);
  });
}

function updatePathAndDisplay() {
  // Update myLocation 📍 on mapArea
  const mapArea = document.getElementById("mapArea");
  if (mapArea && window.SENSOR_NODES[myLocation]) {
    // Check for existing pin
    let oldPin = document.getElementById("myLocationPin");
    if (oldPin) oldPin.remove();
    
    let node = window.SENSOR_NODES[myLocation];
    let myEl = document.createElement("div");
    myEl.id = "myLocationPin";
    myEl.style.position = "absolute";
    myEl.style.left = (node.x) + "%";
    myEl.style.top = (node.y - 3.5) + "%"; // Standard pin offset
    myEl.style.transform = "translate(-50%, -100%)"; // Bottom-center standard alignment
    myEl.style.fontSize = "24px";
    myEl.style.zIndex = "10";
    myEl.style.pointerEvents = "none";
    myEl.innerHTML = "📍";
    mapArea.appendChild(myEl);
  }

  // Update fireLocation 🔥 on mapArea
  if (mapArea && fireLocation && window.SENSOR_NODES[fireLocation]) {
    // Check for existing fire
    let oldFire = document.getElementById("fireLocationMark");
    if (oldFire) oldFire.remove();
    
    let fireNode = window.SENSOR_NODES[fireLocation];
    let fireEl = document.createElement("div");
    fireEl.id = "fireLocationMark";
    fireEl.style.position = "absolute";
    fireEl.style.left = fireNode.x + "%";
    fireEl.style.top = (fireNode.y - 3.5) + "%"; // Offset from center
    fireEl.style.transform = "translate(-50%, -100%)"; // Standard alignment
    fireEl.style.fontSize = "28px";
    fireEl.style.zIndex = "10";
    fireEl.style.pointerEvents = "none";
    fireEl.innerHTML = "🔥";
    mapArea.appendChild(fireEl);
  } else if (!fireLocation) {
    let oldFire = document.getElementById("fireLocationMark");
    if (oldFire) oldFire.remove();
  }
  
  if (!window.SENSOR_NODES || !window.EXITS) return;

  const result = runAStar(myLocation, window.EXITS, window.SENSOR_NODES, fireLocation);
  
  const exitSummary = document.getElementById("exit");
  const routeSummary = document.getElementById("route");
  const pathSvg = document.getElementById("pathLayer");

  if (result && result.path && pathSvg) {
    if (exitSummary) exitSummary.textContent = result.exitId + " 복도 출구";
    if (routeSummary) routeSummary.textContent = result.path.join(" ➔ ");

    // Draw SVG Path Line
    let points = result.path.map(id => {
      let n = window.SENSOR_NODES[id];
      return `${n.x},${n.y}`;
    }).join(" ");

    // Use a strong, continuous polyline, no dashes or gaps. Use clear contrast color.
    pathSvg.innerHTML = `<polyline points="${points}" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="4" stroke-linecap="round"/>`;
  } else {
    if (exitSummary) exitSummary.textContent = "대피 불가";
    if (routeSummary) routeSummary.textContent = "안전 경로 없음";
    if (pathSvg) pathSvg.innerHTML = "";
  }
}
