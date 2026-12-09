// ===== TRẠNG THÁI & ĐIỀU PHỐI GAME =====

let uidCounter = 1;
function nextUid() { return "u" + (uidCounter++); }

const state = {
  gold: 10, level: 1, xp: 0, hp: 100, round: 1, streak: 0,
  lastResult: null, shop: [null, null, null, null, null],
  bench: [], board: [], selectedUid: null, phase: "prep",
};
let selectedTile = null;

function rollShop() {
  const odds = SHOP_ODDS[Math.min(state.level - 1, SHOP_ODDS.length - 1)];
  const byCost = {};
  CHAMPIONS.forEach(c => { (byCost[c.cost] = byCost[c.cost] || []).push(c); });
  state.shop = state.shop.map(() => {
    const r = Math.random(); let acc = 0, chosenCost = 1;
    for (let i = 0; i < odds.length; i++) { acc += odds[i]; if (r <= acc) { chosenCost = i + 1; break; } }
    const pool = byCost[chosenCost] || byCost[1];
    return pool[Math.floor(Math.random() * pool.length)].id;
  });
  renderShop();
}
function buyChamp(slotIdx) {
  const champId = state.shop[slotIdx]; if (!champId) return;
  const champ = champById(champId);
  if (state.gold < champ.cost) return flashMsg("Không đủ vàng!");
  const totalSlots = maxBoardSlots(state.level);
  if (state.bench.length + state.board.length >= 9 + totalSlots) return flashMsg("Đầy quân!");
  state.gold -= champ.cost; state.shop[slotIdx] = null;
  state.bench.push({ uid: nextUid(), champId, star: 1 });
  tryCombine(champId); renderAll();
}
function tryCombine(champId) {
  for (let star = 1; star <= 2; star++) {
    const pool = [...state.bench, ...state.board].filter(u => u.champId === champId && u.star === star);
    if (pool.length >= 3) {
      pool.slice(0, 3).forEach(u => removeUnitEverywhere(u.uid));
      const upgraded = { uid: nextUid(), champId, star: star + 1 };
      state.bench.push(upgraded);
      flashMsg(champById(champId).name + " lên " + upgraded.star + " sao!");
      tryCombine(champId); return;
    }
  }
}
function removeUnitEverywhere(uid) {
  const bi = state.bench.findIndex(u => u.uid === uid); if (bi >= 0) state.bench.splice(bi, 1);
  const boi = state.board.findIndex(u => u.uid === uid); if (boi >= 0) state.board.splice(boi, 1);
  removeUnitMesh(uid);
}
function sellUnit(uid) {
  const unit = findUnit(uid); if (!unit) return;
  const champ = champById(unit.champId);
  state.gold += Math.max(1, Math.round(champ.cost * unit.star * 0.7));
  removeUnitEverywhere(uid);
  if (state.selectedUid === uid) state.selectedUid = null;
  renderAll();
}
function findUnit(uid) { return state.bench.find(u => u.uid === uid) || state.board.find(u => u.uid === uid); }
function onBenchUnitClicked(uid) { state.selectedUid = state.selectedUid === uid ? null : uid; renderAll(); }
function onBoardUnitClicked(uid) {
  const idx = state.board.findIndex(u => u.uid === uid); if (idx < 0) return;
  const [unit] = state.board.splice(idx, 1); delete unit.row; delete unit.col;
  state.bench.push(unit); state.selectedUid = null; renderAll();
}
window.onTileClicked = function(tile) {
  if (tile.unit) { onBoardUnitClicked(tile.unit.uid); return; }
  if (!state.selectedUid) return;
  const idx = state.bench.findIndex(u => u.uid === state.selectedUid); if (idx < 0) return;
  if (state.board.length >= maxBoardSlots(state.level)) return flashMsg("Chưa đủ cấp độ!");
  const [unit] = state.bench.splice(idx, 1);
  unit.row = tile.row; unit.col = tile.col; state.board.push(unit);
  state.selectedUid = null; renderAll();
};
function buyXp() {
  if (state.gold < XP_BUY_COST) return flashMsg("Không đủ vàng!");
  state.gold -= XP_BUY_COST; addXp(state, XP_BUY_AMOUNT); renderAll();
}
function doReroll() {
  if (state.gold < REROLL_COST) return flashMsg("Không đủ vàng!");
  state.gold -= REROLL_COST; rollShop(); renderAll();
}
function startCombat() {
  if (state.board.length === 0) return flashMsg("Cần xếp ít nhất 1 tướng!");
  state.phase = "combat"; renderAll(); showEnemyTiles(true);
  const result = simulateRound(state.board, state.round);
  const botMeshes = [];
  result.botUnits.forEach((u, i) => {
    const tile = enemyTiles[i % enemyTiles.length];
    placeUnitMesh(u, tile, "enemy"); botMeshes.push(u.uid); setHpBar(u.uid, 1);
  });
  state.board.forEach(u => setHpBar(u.uid, 1));
  const duration = 2200, start = performance.now();
  function tick(now) {
    const frac = Math.min(1, (now - start) / duration);
    const loserUnits = result.win ? result.botUnits : state.board;
    loserUnits.forEach(u => setHpBar(u.uid, 1 - frac));
    if (frac < 1) requestAnimationFrame(tick); else finishCombat(result, botMeshes);
  }
  requestAnimationFrame(tick);
}
function finishCombat(result, botMeshes) {
  botMeshes.forEach(removeUnitMesh); showEnemyTiles(false);
  state.lastResult = result.win ? "win" : "lose";
  state.streak = result.win ? Math.max(1, state.streak + 1) : Math.min(-1, state.streak - 1);
  if (!result.win) state.hp -= result.damage;
  const income = roundIncome(state); state.gold = Math.min(70, state.gold + income);
  state.round += 1; state.phase = "prep"; showResultBanner(result, income);
  if (state.hp <= 0) { showGameOver(); return; }
  rollShop(); renderAll();
}
function showResultBanner(result, income) {
  const el = document.getElementById("resultBanner");
  el.textContent = (result.win ? "THẮNG! " : "THUA! -" + result.damage + " HP  ") + "+" + income + " vàng";
  el.className = "banner " + (result.win ? "win" : "lose");
  el.style.opacity = "1"; setTimeout(() => { el.style.opacity = "0"; }, 1800);
}
function showGameOver() {
  const el = document.getElementById("gameOver");
  el.querySelector(".goRound").textContent = state.round; el.style.display = "flex";
}
function restartGame() {
  state.gold = 10; state.level = 1; state.xp = 0; state.hp = 100;
  state.round = 1; state.streak = 0; state.lastResult = null;
  state.bench = []; state.board = []; state.selectedUid = null; state.phase = "prep";
  Object.keys(unitMeshes).forEach(removeUnitMesh);
  document.getElementById("gameOver").style.display = "none"; rollShop(); renderAll();
}
function flashMsg(msg) {
  const el = document.getElementById("msgFlash"); el.textContent = msg; el.style.opacity = "1";
  clearTimeout(el._t); el._t = setTimeout(() => (el.style.opacity = "0"), 1400);
}
function renderAll() {
  document.getElementById("goldVal").textContent = state.gold;
  document.getElementById("levelVal").textContent = state.level;
  document.getElementById("hpVal").textContent = state.hp;
  document.getElementById("roundVal").textContent = state.round;
  document.getElementById("slotsVal").textContent = state.board.length + "/" + maxBoardSlots(state.level);
  const need = xpNeededForNext(state.level);
  document.getElementById("xpVal").textContent = need === Infinity ? "MAX" : state.xp + "/" + need;
  document.getElementById("startBtn").disabled = state.phase !== "prep";
  renderShop(); renderBench(); renderBoardMeshes(); renderTraits();
}
function renderShop() {
  const box = document.getElementById("shopSlots"); box.innerHTML = "";
  state.shop.forEach((champId, idx) => {
    const div = document.createElement("div"); div.className = "card";
    if (!champId) { div.classList.add("empty"); box.appendChild(div); return; }
    const champ = champById(champId);
    div.style.borderColor = "#" + champ.color.toString(16).padStart(6, "0");
    div.innerHTML = '<div class="cost">' + champ.cost + 'g</div><div class="cname">' + champ.name + '</div><div class="ctraits">' + champ.traits.join(" · ") + '</div>';
    div.onclick = () => buyChamp(idx); box.appendChild(div);
  });
}
function renderBench() {
  const box = document.getElementById("benchSlots"); box.innerHTML = "";
  state.bench.forEach(u => {
    const champ = champById(u.champId), div = document.createElement("div");
    div.className = "card unit" + (state.selectedUid === u.uid ? " selected" : "");
    div.style.borderColor = "#" + champ.color.toString(16).padStart(6, "0");
    div.innerHTML = '<div class="stars">' + "★".repeat(u.star) + '</div><div class="cname">' + champ.name + '</div><button class="sellBtn">Bán</button>';
    div.onclick = e => { if (e.target.classList.contains("sellBtn")) sellUnit(u.uid); else onBenchUnitClicked(u.uid); };
    box.appendChild(div);
  });
}
function renderBoardMeshes() {
  playerTiles.forEach(t => { t.unit = null; highlightTile(t, false); });
  state.board.forEach(u => {
    const tile = playerTiles.find(t => t.row === u.row && t.col === u.col); if (!tile) return;
    tile.unit = u; placeUnitMesh(u, tile, "player"); setHpBar(u.uid, 1);
  });
  Object.keys(unitMeshes).forEach(uid => { if (!state.board.find(u => u.uid === uid)) removeUnitMesh(uid); });
}
function renderTraits() {
  const box = document.getElementById("traitPanel"), active = computeActiveTraits(state.board);
  box.innerHTML = "";
  if (!active.length) { box.innerHTML = '<div class="traitEmpty">Chưa kích hoạt tộc/hệ nào</div>'; return; }
  active.sort((a,b) => b.tierIndex - a.tierIndex || a.name.localeCompare(b.name));
  active.forEach(a => {
    const def = TRAITS[a.name], div = document.createElement("div"); div.className = "trait";
    div.innerHTML = '<span class="tname">' + a.name + '</span><span class="tcount">' + a.count + '/' + def.tiers.join("/") + '</span>';
    box.appendChild(div);
  });
}
window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("board3d"); initScene(canvas);
  document.getElementById("rerollBtn").onclick = doReroll;
  document.getElementById("xpBtn").onclick = buyXp;
  document.getElementById("startBtn").onclick = startCombat;
  document.getElementById("restartBtn").onclick = restartGame;
  rollShop(); renderAll();
});
