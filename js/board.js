// ===== BÀN CỜ 3D (Three.js) =====
const HEX_R = 1.0, HEX_W = HEX_R * Math.sqrt(3), COLS = 7, ROWS = 4;
let scene, camera, renderer, raycaster, mouse;
let playerTiles = [], enemyTiles = [], unitMeshes = {}, hpBars = {}, animId = null;
function initScene(canvas) {
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0e1a);
  scene.fog = new THREE.Fog(0x0a0e1a, 18, 40);
  camera = new THREE.PerspectiveCamera(50, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
  camera.position.set(0, 13, 12); camera.lookAt(0, 0, 0);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); resizeRenderer();
  scene.add(new THREE.AmbientLight(0x8899ff, 0.6));
  const dir = new THREE.DirectionalLight(0xffffff, 1.1); dir.position.set(6, 12, 4); scene.add(dir);
  const rim = new THREE.PointLight(0x66ccff, 0.8, 30); rim.position.set(-6, 6, -6); scene.add(rim);
  buildBoard(); raycaster = new THREE.Raycaster(); mouse = new THREE.Vector2();
  window.addEventListener("resize", resizeRenderer);
  window.addEventListener("orientationchange", () => { setTimeout(resizeRenderer, 50); setTimeout(resizeRenderer, 300); });
  canvas.addEventListener("click", onBoardClick); animate();
}
function resizeRenderer() {
  if (!renderer) return;
  const canvas = renderer.domElement, w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
function hexPosition(row, col, side) {
  const xOff = row % 2 === 0 ? 0 : HEX_W / 2;
  const x = col * HEX_W + xOff - (COLS * HEX_W) / 2, zBase = row * (HEX_R * 1.5);
  return { x, z: side === "player" ? 2 + zBase : -(2 + zBase) };
}
function hexGeometry() { return new THREE.CylinderGeometry(HEX_R * 0.92, HEX_R * 0.92, 0.3, 6); }
function buildBoard() {
  const geo = hexGeometry();
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const p = hexPosition(r, c, "player");
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.6, metalness: 0.2 }));
    mesh.position.set(p.x, 0, p.z); mesh.userData = { kind: "tile", side: "player", row: r, col: c }; scene.add(mesh);
    playerTiles.push({ mesh, row: r, col: c, unit: null });
    const pe = hexPosition(r, c, "enemy");
    const meshE = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x5f1e2a, roughness: 0.6, metalness: 0.2 }));
    meshE.position.set(pe.x, 0, pe.z); meshE.visible = false; scene.add(meshE);
    enemyTiles.push({ mesh: meshE, row: r, col: c, unit: null });
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x05070d, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.5; scene.add(floor);
}
function starColor(star) { return star >= 3 ? 0xffd700 : star === 2 ? 0xc0c0ff : 0xffffff; }
function makeUnitMesh(unit) {
  const champ = champById(unit.champId), group = new THREE.Group();
  const bodyH = 0.9 + champ.cost * 0.12 + (unit.star - 1) * 0.15;
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.45, bodyH, 6),
    new THREE.MeshStandardMaterial({ color: champ.color, roughness: 0.4, metalness: 0.3 }));
  body.position.y = bodyH / 2 + 0.15; group.add(body);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 24),
    new THREE.MeshStandardMaterial({ color: starColor(unit.star), emissive: starColor(unit.star), emissiveIntensity: 0.6 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; group.add(ring);
  const barBg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.1), new THREE.MeshBasicMaterial({ color: 0x222222 }));
  barBg.position.y = bodyH + 0.5; group.add(barBg);
  const barFg = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.08), new THREE.MeshBasicMaterial({ color: 0x33ff66 }));
  barFg.position.y = bodyH + 0.5; barFg.position.z = 0.001; group.add(barFg);
  hpBars[unit.uid] = { bg: barBg, fg: barFg, fullWidth: 0.88 };
  group.userData = { kind: "unit", uid: unit.uid }; return group;
}
function placeUnitMesh(unit, tile, side) {
  removeUnitMesh(unit.uid); const mesh = makeUnitMesh(unit), pos = hexPosition(tile.row, tile.col, side);
  mesh.position.set(pos.x, 0.15, pos.z); if (side === "enemy") mesh.rotation.y = Math.PI;
  scene.add(mesh); unitMeshes[unit.uid] = mesh; return mesh;
}
function removeUnitMesh(uid) {
  const m = unitMeshes[uid]; if (m) { scene.remove(m); delete unitMeshes[uid]; }
  delete hpBars[uid];
}
function setHpBar(uid, ratio) {
  const bar = hpBars[uid]; if (!bar) return;
  const r = Math.max(0, Math.min(1, ratio));
  bar.fg.scale.x = r; bar.fg.position.x = -(bar.fullWidth * (1 - r)) / 2;
  bar.fg.material.color.setHex(r > 0.5 ? 0x33ff66 : r > 0.2 ? 0xffcc33 : 0xff3333);
}
function showEnemyTiles(show) { enemyTiles.forEach(t => { t.mesh.visible = show; }); }
function onBoardClick(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(playerTiles.map(t => t.mesh));
  if (hits.length) {
    const tile = playerTiles.find(t => t.mesh === hits[0].object);
    if (tile && window.onTileClicked) window.onTileClicked(tile);
  }
}
function highlightTile(tile, on) {
  tile.mesh.material.emissive = new THREE.Color(on ? 0x3366ff : 0x000000);
  tile.mesh.material.emissiveIntensity = on ? 0.6 : 0;
}
function animate() {
  animId = requestAnimationFrame(animate); const t = performance.now() * 0.001;
  Object.values(unitMeshes).forEach((m, i) => { m.position.y = 0.15 + Math.sin(t * 2 + i) * 0.03; m.rotation.y += 0.004; });
  renderer.render(scene, camera);
}