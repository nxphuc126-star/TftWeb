// ===== TỘC/HỆ & MÔ PHỎNG GIAO TRANH =====

function computeActiveTraits(units) {
  const counts = {};
  units.forEach(u => {
    const champ = champById(u.champId);
    champ.traits.forEach(tr => { counts[tr] = (counts[tr] || 0) + 1; });
  });
  const active = [];
  Object.keys(counts).forEach(tr => {
    const def = TRAITS[tr], count = counts[tr];
    let tierHit = 0;
    def.tiers.forEach(t => { if (count >= t) tierHit = t; });
    if (tierHit > 0) active.push({ name: tr, count, tierHit, tierIndex: def.tiers.indexOf(tierHit) + 1, maxTier: def.tiers.length });
  });
  return active;
}
function teamPower(units) {
  const active = computeActiveTraits(units);
  let traitMult = 1;
  active.forEach(a => { traitMult += a.tierIndex * TRAIT_BONUS_PER_TIER; });
  let basePower = 0;
  units.forEach(u => {
    const champ = champById(u.champId);
    const starMult = u.star === 3 ? 2.6 : u.star === 2 ? 1.6 : 1;
    basePower += (champ.hp * 0.5 + champ.atk * 3) * starMult;
  });
  return { power: basePower * traitMult, active, basePower, traitMult };
}
function totalHp(units) {
  let hp = 0;
  units.forEach(u => {
    const champ = champById(u.champId), starMult = u.star === 3 ? 2.6 : u.star === 2 ? 1.6 : 1;
    hp += champ.hp * starMult;
  });
  return hp;
}
function generateBotTeam(round) {
  const n = Math.min(9, 2 + Math.floor(round / 2));
  const maxCost = Math.min(5, 1 + Math.floor(round / 3)), team = [];
  for (let i = 0; i < n; i++) {
    const pool = CHAMPIONS.filter(c => c.cost <= maxCost);
    const champ = pool[Math.floor(Math.random() * pool.length)];
    team.push({ uid: "bot_" + i, champId: champ.id, star: Math.random() < 0.15 ? 2 : 1 });
  }
  return team;
}
function simulateRound(playerUnits, round) {
  const botUnits = generateBotTeam(round), pStats = teamPower(playerUnits), bStats = teamPower(botUnits);
  const variance = () => 0.85 + Math.random() * 0.3;
  const pFinal = pStats.power * variance(), bFinal = bStats.power * variance();
  const win = pFinal >= bFinal;
  const ratio = win ? bFinal / Math.max(1, pFinal) : pFinal / Math.max(1, bFinal);
  const survivorsFrac = Math.max(0.1, ratio);
  const loserUnitsCount = win ? botUnits.length : playerUnits.length;
  const damage = Math.round(2 + loserUnitsCount * 1.5 * (1 - survivorsFrac * 0.4));
  return { win, botUnits, playerPower: pStats, botPower: bStats, damage: win ? 0 : damage, botDamageTaken: win ? damage : 0 };
}
