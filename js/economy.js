// ===== KINH TẾ: VÀNG, CẤP ĐỘ, XP =====
const XP_TO_LEVEL = [0,2,2,6,10,20,36,56,80,100];
const BOARD_SLOTS_BY_LEVEL = [0,1,2,3,4,5,6,7,8,9];
const REROLL_COST = 2, XP_BUY_COST = 4, XP_BUY_AMOUNT = 4;
function interestFor(gold) { return Math.min(5, Math.floor(gold / 10)); }
function streakBonus(streak) {
  const s = Math.abs(streak); let bonus = 0;
  if (s >= 2) bonus = 1; if (s >= 3) bonus = 2; if (s >= 5) bonus = 3;
  return bonus;
}
function roundIncome(state) {
  const base = 5, win = state.lastResult === "win" ? 1 : 0;
  return base + interestFor(state.gold) + streakBonus(state.streak) + win;
}
function xpNeededForNext(level) {
  if (level >= XP_TO_LEVEL.length - 1) return Infinity;
  return XP_TO_LEVEL[level];
}
function addXp(state, amount) {
  state.xp += amount;
  while (state.level < XP_TO_LEVEL.length - 1 && state.xp >= xpNeededForNext(state.level)) {
    state.xp -= xpNeededForNext(state.level); state.level++;
  }
}
function maxBoardSlots(level) {
  return BOARD_SLOTS_BY_LEVEL[Math.min(level, BOARD_SLOTS_BY_LEVEL.length - 1)];
}