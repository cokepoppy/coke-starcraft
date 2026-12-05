(() => {
  'use strict';

  /* ============================================================
     1. CONSTANTS, CLIFF TOPOLOGY & UNIT/BUILDING DEFINITIONS
     ============================================================ */
  const MAP_W = 2400;
  const MAP_H = 1800;
  const FOG_TILE = 40;
  const FOG_COLS = Math.ceil(MAP_W / FOG_TILE);
  const FOG_ROWS = Math.ceil(MAP_H / FOG_TILE);
  const TEAM_PLAYER = 0;
  const TEAM_ENEMY = 1;

  function getElevation(x, y) {
    if (x < 740 && y < 600) return 1;
    if (x > MAP_W - 740 && y > MAP_H - 600) return 1;
    return 0;
  }
  function isOnRamp(x, y) {
    if (x >= 560 && x <= 790 && y >= 470 && y <= 650 && Math.abs((x - 675) + (y - 560)) < 115) return true;
    const rx = MAP_W - 675, ry = MAP_H - 560;
    if (x >= rx - 115 && x <= rx + 115 && y >= ry - 90 && y <= ry + 90 && Math.abs((x - rx) + (y - ry)) < 115) return true;
    return false;
  }
  function isCliffBlocked(x, y) {
    if (isOnRamp(x, y)) return false;
    if (y <= 622 && Math.abs(x - 740) < 22) return true;
    if (x <= 762 && Math.abs(y - 600) < 22) return true;
    if (y >= MAP_H - 622 && Math.abs(x - (MAP_W - 740)) < 22) return true;
    if (x >= MAP_W - 762 && Math.abs(y - (MAP_H - 600)) < 22) return true;
    return false;
  }

  const DEFS = {
    cc: { id: 'cc', name: 'Terran Command Center', cn: '指挥中心', team: 0, isBuilding: true, w: 124, h: 100, r: 52, maxHp: 1500, armor: 1, sight: 350, minCost: 400, gasCost: 0, buildTime: 22, supplyAdd: 10, portrait: 'adjutant' },
    depot: { id: 'depot', name: 'Terran Supply Depot', cn: '补给站', team: 0, isBuilding: true, w: 80, h: 64, r: 34, maxHp: 500, armor: 1, sight: 240, minCost: 100, gasCost: 0, buildTime: 10, supplyAdd: 8, portrait: 'adjutant' },
    refinery: { id: 'refinery', name: 'Terran Refinery', cn: '精炼厂', team: 0, isBuilding: true, w: 92, h: 72, r: 40, maxHp: 750, armor: 1, sight: 240, minCost: 100, gasCost: 0, buildTime: 10, onGeyser: true, portrait: 'adjutant' },
    barracks: { id: 'barracks', name: 'Terran Barracks', cn: '兵营', team: 0, isBuilding: true, w: 108, h: 88, r: 46, maxHp: 1000, armor: 1, sight: 280, minCost: 150, gasCost: 0, buildTime: 14, portrait: 'adjutant' },
    factory: { id: 'factory', name: 'Terran Factory', cn: '重工厂', team: 0, isBuilding: true, w: 112, h: 90, r: 48, maxHp: 1250, armor: 1, sight: 280, minCost: 200, gasCost: 100, buildTime: 16, req: 'barracks', portrait: 'adjutant' },
    starport: { id: 'starport', name: 'Terran Starport', cn: '星港', team: 0, isBuilding: true, w: 112, h: 90, r: 48, maxHp: 1300, armor: 1, sight: 290, minCost: 150, gasCost: 100, buildTime: 16, req: 'factory', portrait: 'adjutant' },
    turret: { id: 'turret', name: 'Terran Missile Turret', cn: '防空导弹塔', team: 0, isBuilding: true, w: 68, h: 64, r: 30, maxHp: 250, armor: 1, sight: 310, minCost: 75, gasCost: 0, buildTime: 8, dmg: 22, range: 265, cooldown: 0.72, proj: 'missile', antiAirOnly: true, detector: true, portrait: 'adjutant' },
    bunker: { id: 'bunker', name: 'Terran Bunker', cn: '防御地堡', team: 0, isBuilding: true, w: 74, h: 60, r: 33, maxHp: 450, armor: 2, sight: 290, minCost: 100, gasCost: 0, buildTime: 10, req: 'barracks', transportCap: 4, dmg: 7, range: 240, cooldown: 0.54, proj: 'bullet', portrait: 'marine' },

    scv: { id: 'scv', name: 'Terran SCV', cn: 'SCV 工程车', team: 0, isBuilding: false, r: 14, maxHp: 60, armor: 0, speed: 96, sight: 225, dmg: 5, range: 24, cooldown: 0.9, proj: 'melee', minCost: 50, gasCost: 0, supply: 1, buildTime: 5.5, worker: true, mech: true, rank: 'Private', portrait: 'scv', groundOnly: true },
    marine: { id: 'marine', name: 'Terran Marine', cn: '机枪兵', team: 0, isBuilding: false, r: 12, maxHp: 45, armor: 0, speed: 92, sight: 245, dmg: 7, range: 175, cooldown: 0.54, proj: 'bullet', minCost: 50, gasCost: 0, supply: 1, buildTime: 5.5, bio: true, rank: 'Corporal', portrait: 'marine' },
    firebat: { id: 'firebat', name: 'Terran Firebat', cn: '火蝠', team: 0, isBuilding: false, r: 14, maxHp: 65, armor: 1, speed: 88, sight: 235, dmg: 16, range: 78, cooldown: 0.8, proj: 'flame', splash: 42, minCost: 50, gasCost: 25, supply: 1, buildTime: 6.5, bio: true, rank: 'Sergeant', portrait: 'firebat', groundOnly: true },
    medic: { id: 'medic', name: 'Terran Medic', cn: '医疗兵', team: 0, isBuilding: false, r: 12, maxHp: 60, maxMp: 150, armor: 1, speed: 92, sight: 245, dmg: 0, range: 115, cooldown: 0.4, heal: 9, minCost: 50, gasCost: 25, supply: 1, buildTime: 6, bio: true, healer: true, rank: '1st Lt', portrait: 'marine' },
    dropship: { id: 'dropship', name: 'Terran Dropship', cn: '运输机', team: 0, isBuilding: false, r: 20, maxHp: 150, armor: 1, speed: 122, sight: 290, dmg: 0, range: 0, cooldown: 1, flying: true, transportCap: 6, minCost: 100, gasCost: 100, supply: 2, buildTime: 8, mech: true, rank: 'Pilot', portrait: 'adjutant' },
    vessel: { id: 'vessel', name: 'Science Vessel', cn: '科学球', team: 0, isBuilding: false, r: 21, maxHp: 200, armor: 1, speed: 108, sight: 330, dmg: 0, range: 0, cooldown: 1, flying: true, detector: true, maxMp: 200, minCost: 100, gasCost: 225, supply: 2, buildTime: 10, mech: true, rank: 'Explorer', portrait: 'adjutant' },
    battlecruiser: { id: 'battlecruiser', name: 'Terran Battlecruiser', cn: '战列巡洋舰', team: 0, isBuilding: false, r: 28, maxHp: 500, armor: 3, speed: 64, sight: 350, dmg: 25, range: 235, cooldown: 1.05, proj: 'laser', flying: true, yamatoCdMax: 16, minCost: 350, gasCost: 250, supply: 6, buildTime: 18, mech: true, rank: 'Admiral', portrait: 'tank' },
    wraith: { id: 'wraith', name: 'Terran Wraith', cn: '幽灵战机', team: 0, isBuilding: false, r: 15, maxHp: 120, armor: 0, speed: 142, sight: 300, dmg: 8, range: 155, airDmg: 20, airRange: 175, cooldown: 0.9, proj: 'laser', airProj: 'missile', flying: true, maxMp: 200, minCost: 150, gasCost: 100, supply: 2, buildTime: 9, mech: true, rank: 'Wingman', portrait: 'marine' },
    valkyrie: { id: 'valkyrie', name: 'Terran Valkyrie', cn: '瓦尔基里', team: 0, isBuilding: false, r: 22, maxHp: 200, armor: 2, speed: 120, sight: 300, dmg: 24, airDmg: 24, range: 195, airRange: 195, cooldown: 1.4, proj: 'missile', airProj: 'missile', splash: 42, antiAirOnly: true, flying: true, minCost: 250, gasCost: 125, supply: 3, buildTime: 11, mech: true, rank: 'Captain', portrait: 'marine' },
    ghost: { id: 'ghost', name: 'Terran Ghost', cn: '幽灵特工', team: 0, isBuilding: false, r: 12, maxHp: 55, armor: 0, speed: 96, sight: 270, dmg: 12, range: 205, cooldown: 0.85, proj: 'bullet', minCost: 75, gasCost: 50, supply: 1, buildTime: 7.5, bio: true, rank: 'Spec Ops', portrait: 'marine' },
    vulture: { id: 'vulture', name: 'Terran Vulture', cn: '秃鹫战车', team: 0, isBuilding: false, r: 15, maxHp: 85, armor: 0, speed: 148, sight: 270, dmg: 18, range: 165, cooldown: 0.92, proj: 'shell', minCost: 75, gasCost: 0, supply: 2, buildTime: 6.5, mech: true, minesMax: 3, rank: 'Raider', portrait: 'marine', groundOnly: true },
    tank: { id: 'tank', name: 'Arclite Siege Tank', cn: '攻城坦克', team: 0, isBuilding: false, r: 20, maxHp: 150, armor: 1, speed: 70, sight: 315, dmg: 30, range: 220, cooldown: 1.48, proj: 'shell', siegeDmg: 70, siegeRange: 385, siegeMinRange: 80, siegeCooldown: 2.3, siegeSplash: 68, groundOnly: true, minCost: 150, gasCost: 100, supply: 2, buildTime: 10, mech: true, rank: 'Master Sgt', portrait: 'tank' },
    goliath: { id: 'goliath', name: 'Terran Goliath', cn: '歌利亚巨人', team: 0, isBuilding: false, r: 15, maxHp: 125, armor: 1, speed: 92, sight: 270, dmg: 12, range: 145, airDmg: 20, airRange: 215, cooldown: 0.9, proj: 'rifle', airProj: 'missile', minCost: 100, gasCost: 50, supply: 2, buildTime: 8, mech: true, rank: 'Pilot', portrait: 'marine' },

    nexus: { id: 'nexus', name: 'Protoss Nexus', cn: '星灵枢纽', team: 0, protoss: true, isBuilding: true, w: 124, h: 100, r: 52, maxHp: 750, maxShield: 750, armor: 1, sight: 350, minCost: 400, gasCost: 0, buildTime: 20, supplyAdd: 10, portrait: 'zealot' },
    pylon: { id: 'pylon', name: 'Protoss Pylon', cn: '水晶塔', team: 0, protoss: true, isBuilding: true, w: 64, h: 64, r: 28, maxHp: 300, maxShield: 300, armor: 0, sight: 240, minCost: 100, gasCost: 0, buildTime: 8, supplyAdd: 8, portrait: 'adjutant' },
    gateway: { id: 'gateway', name: 'Protoss Gateway', cn: '传送门', team: 0, protoss: true, isBuilding: true, w: 110, h: 90, r: 46, maxHp: 500, maxShield: 500, armor: 1, sight: 280, minCost: 150, gasCost: 0, buildTime: 12, portrait: 'adjutant' },
    cannon: { id: 'cannon', name: 'Photon Cannon', cn: '光子炮台', team: 0, protoss: true, isBuilding: true, w: 72, h: 66, r: 30, maxHp: 150, maxShield: 150, armor: 1, sight: 295, minCost: 150, gasCost: 0, buildTime: 9, dmg: 22, range: 245, cooldown: 0.85, proj: 'photon', detector: true, portrait: 'adjutant' },
    battery: { id: 'battery', name: 'Shield Battery', cn: '护盾电池', team: 0, protoss: true, isBuilding: true, w: 70, h: 58, r: 30, maxHp: 200, maxShield: 200, maxMp: 200, armor: 1, sight: 250, minCost: 100, gasCost: 0, buildTime: 9, req: 'gateway', portrait: 'zealot' },
    probe: { id: 'probe', name: 'Protoss Probe', cn: '星灵探机', team: 0, protoss: true, isBuilding: false, r: 13, maxHp: 25, maxShield: 25, armor: 0, speed: 102, sight: 230, dmg: 5, range: 26, cooldown: 0.85, proj: 'melee', minCost: 50, gasCost: 0, supply: 1, buildTime: 5, worker: true, rank: 'Executor', portrait: 'zealot', groundOnly: true },
    zealot: { id: 'zealot', name: 'Protoss Zealot', cn: '狂热者', team: 0, protoss: true, isBuilding: false, r: 13, maxHp: 100, maxShield: 60, armor: 1, speed: 98, sight: 240, dmg: 16, range: 26, cooldown: 0.72, proj: 'melee', minCost: 100, gasCost: 0, supply: 2, buildTime: 6.5, rank: 'Templar', portrait: 'zealot', groundOnly: true },
    dragoon: { id: 'dragoon', name: 'Protoss Dragoon', cn: '龙骑士', team: 0, protoss: true, isBuilding: false, r: 16, maxHp: 100, maxShield: 80, armor: 1, speed: 88, sight: 270, dmg: 20, range: 205, cooldown: 1.05, proj: 'photon', minCost: 125, gasCost: 50, supply: 2, buildTime: 8, rank: 'Judicator', portrait: 'zealot' },
    templar: { id: 'templar', name: 'High Templar', cn: '高阶圣堂', team: 0, protoss: true, isBuilding: false, r: 13, maxHp: 40, maxShield: 40, maxMp: 200, armor: 0, speed: 84, sight: 260, dmg: 0, range: 0, cooldown: 1, minCost: 50, gasCost: 150, supply: 2, buildTime: 9, rank: 'High Templar', portrait: 'zealot' },
    darktemplar: { id: 'darktemplar', name: 'Dark Templar', cn: '黑暗圣堂', team: 0, protoss: true, isBuilding: false, r: 13, maxHp: 80, maxShield: 40, armor: 1, speed: 106, sight: 245, dmg: 42, range: 28, cooldown: 1.1, proj: 'melee', permCloak: true, minCost: 125, gasCost: 100, supply: 2, buildTime: 9, rank: 'Shadow', portrait: 'zealot', groundOnly: true },
    archon: { id: 'archon', name: 'Protoss Archon', cn: '执政官', team: 0, protoss: true, isBuilding: false, r: 21, maxHp: 10, maxShield: 360, armor: 1, speed: 94, sight: 265, dmg: 32, range: 120, cooldown: 0.9, proj: 'archonBolt', splash: 48, minCost: 0, gasCost: 0, supply: 4, buildTime: 1, rank: 'Archon', portrait: 'zealot' },
    darkarchon: { id: 'darkarchon', name: 'Protoss Dark Archon', cn: '黑暗执政官', team: 0, protoss: true, isBuilding: false, r: 21, maxHp: 25, maxShield: 200, armor: 1, speed: 96, sight: 270, dmg: 0, range: 0, cooldown: 1, maxMp: 200, minCost: 0, gasCost: 0, supply: 4, buildTime: 1, rank: 'Dark Archon', portrait: 'zealot' },
    observer: { id: 'observer', name: 'Protoss Observer', cn: '侦测器', team: 0, protoss: true, isBuilding: false, r: 12, maxHp: 40, maxShield: 20, armor: 0, speed: 112, sight: 320, dmg: 0, range: 0, cooldown: 1, flying: true, detector: true, permCloak: true, minCost: 25, gasCost: 75, supply: 1, buildTime: 7, mech: true, rank: 'Observer', portrait: 'zealot' },
    carrier: { id: 'carrier', name: 'Protoss Carrier', cn: '星灵航母', team: 0, protoss: true, isBuilding: false, r: 30, maxHp: 300, maxShield: 180, armor: 4, speed: 66, sight: 360, dmg: 28, range: 265, cooldown: 0.68, proj: 'interceptor', flying: true, stormCdMax: 14, minCost: 350, gasCost: 250, supply: 6, buildTime: 18, rank: 'Fleet Cmdr', portrait: 'zealot' },
    arbiter: { id: 'arbiter', name: 'Protoss Arbiter', cn: '仲裁者', team: 0, protoss: true, isBuilding: false, r: 24, maxHp: 200, maxShield: 150, armor: 1, speed: 106, sight: 310, dmg: 10, range: 150, cooldown: 1.5, proj: 'dragoonBolt', flying: true, maxMp: 200, minCost: 100, gasCost: 350, supply: 4, buildTime: 13, mech: true, rank: 'Judicator', portrait: 'zealot' },
    corsair: { id: 'corsair', name: 'Protoss Corsair', cn: '海盗船', team: 0, protoss: true, isBuilding: false, r: 16, maxHp: 100, maxShield: 80, armor: 1, speed: 146, sight: 300, dmg: 10, airDmg: 10, range: 145, airRange: 145, cooldown: 0.48, proj: 'laser', airProj: 'laser', splash: 36, antiAirOnly: true, flying: true, maxMp: 200, minCost: 150, gasCost: 100, supply: 2, buildTime: 9, mech: true, rank: 'Corsair', portrait: 'zealot' },
    reaver: { id: 'reaver', name: 'Protoss Reaver', cn: '金甲虫', team: 0, protoss: true, isBuilding: false, r: 22, maxHp: 100, maxShield: 80, armor: 0, speed: 52, sight: 270, dmg: 100, range: 225, cooldown: 2.6, proj: 'siegeShell', splash: 54, groundOnly: true, minCost: 200, gasCost: 100, supply: 4, buildTime: 13, mech: true, rank: 'Reaver', portrait: 'zealot' },
    shuttle: { id: 'shuttle', name: 'Protoss Shuttle', cn: '星灵穿梭机', team: 0, protoss: true, isBuilding: false, r: 18, maxHp: 80, maxShield: 60, armor: 1, speed: 138, sight: 290, dmg: 0, range: 0, cooldown: 1, flying: true, transportCap: 6, minCost: 200, gasCost: 0, supply: 2, buildTime: 8, mech: true, rank: 'Shuttle', portrait: 'zealot' },
    scout: { id: 'scout', name: 'Protoss Scout', cn: '星灵侦察机', team: 0, protoss: true, isBuilding: false, r: 17, maxHp: 150, maxShield: 100, armor: 0, speed: 145, sight: 310, dmg: 8, range: 140, airDmg: 28, airRange: 175, cooldown: 0.9, proj: 'laser', airProj: 'missile', flying: true, minCost: 275, gasCost: 125, supply: 3, buildTime: 11, mech: true, rank: 'Scout', portrait: 'zealot' },
    hatchery: { id: 'hatchery', name: 'Zerg Hatchery', cn: '异虫母巢', team: 1, zerg: true, isBuilding: true, w: 124, h: 100, r: 54, maxHp: 1500, armor: 1, sight: 330, creep: 285, minCost: 300, gasCost: 0, buildTime: 18, supplyAdd: 6, portrait: 'zerg' },
    pool: { id: 'pool', name: 'Spawning Pool', cn: '孵化池', team: 1, zerg: true, isBuilding: true, w: 90, h: 74, r: 40, maxHp: 750, armor: 1, sight: 240, creep: 145, minCost: 150, gasCost: 0, buildTime: 10, portrait: 'zerg' },
    hydraden: { id: 'hydraden', name: 'Hydralisk Den', cn: '刺蛇巢', team: 1, zerg: true, isBuilding: true, w: 90, h: 74, r: 40, maxHp: 850, armor: 1, sight: 240, creep: 145, minCost: 100, gasCost: 50, buildTime: 10, req: 'pool', portrait: 'zerg' },
    sunken: { id: 'sunken', name: 'Sunken Colony', cn: '地刺塔', team: 1, zerg: true, creep: true, isBuilding: true, w: 70, h: 60, r: 31, maxHp: 350, armor: 2, sight: 275, dmg: 32, range: 230, cooldown: 1.4, proj: 'spine', minCost: 125, gasCost: 0, buildTime: 9, portrait: 'zerg', groundOnly: true },
    spore: { id: 'spore', name: 'Spore Colony', cn: '防空孢子塔', team: 0, zerg: true, creep: true, isBuilding: true, w: 66, h: 58, r: 30, maxHp: 400, armor: 1, sight: 300, dmg: 16, range: 235, cooldown: 0.9, proj: 'acid', antiAirOnly: true, detector: true, minCost: 125, gasCost: 0, buildTime: 9, req: 'pool', portrait: 'zerg' },
    drone: { id: 'drone', name: 'Zerg Drone', cn: '工蜂', team: 1, zerg: true, isBuilding: false, r: 12, maxHp: 40, armor: 0, speed: 94, sight: 215, dmg: 5, range: 24, cooldown: 0.9, proj: 'melee', worker: true, minCost: 50, gasCost: 0, supply: 1, buildTime: 5, portrait: 'zerg', groundOnly: true },
    zergling: { id: 'zergling', name: 'Zergling', cn: '跳虫(×2)', team: 1, zerg: true, isBuilding: false, r: 10, maxHp: 35, armor: 0, speed: 132, sight: 220, dmg: 6, range: 22, cooldown: 0.48, proj: 'melee', minCost: 50, gasCost: 0, supply: 0.5, buildTime: 5, pairSpawn: true, portrait: 'zerg', groundOnly: true },
    broodling: { id: 'broodling', name: 'Zerg Broodling', cn: '幼生寄生虫', team: 0, zerg: true, bio: true, isBuilding: false, r: 9, maxHp: 30, armor: 0, speed: 148, sight: 200, dmg: 4, range: 22, cooldown: 0.65, proj: 'melee', minCost: 0, gasCost: 0, supply: 0, buildTime: 1, rank: 'Broodling', portrait: 'zergling', groundOnly: true },
    infested: { id: 'infested', name: 'Infested Terran', cn: '感染人族', team: 0, zerg: true, bio: true, isBuilding: false, r: 12, maxHp: 60, armor: 0, speed: 122, sight: 230, dmg: 500, range: 26, cooldown: 0.5, proj: 'melee', splash: 68, groundOnly: true, suicide: true, minCost: 100, gasCost: 50, supply: 1, buildTime: 8, rank: 'Infested', portrait: 'zergling' },
    hydralisk: { id: 'hydralisk', name: 'Hydralisk', cn: '刺蛇', team: 1, zerg: true, isBuilding: false, r: 14, maxHp: 80, armor: 0, speed: 90, sight: 255, dmg: 12, range: 185, cooldown: 0.7, proj: 'acid', minCost: 75, gasCost: 25, supply: 1, buildTime: 6.5, portrait: 'zerg' },
    mutalisk: { id: 'mutalisk', name: 'Zerg Mutalisk', cn: '飞龙', team: 1, zerg: true, isBuilding: false, r: 16, maxHp: 120, armor: 0, speed: 132, sight: 270, dmg: 12, range: 155, cooldown: 0.85, proj: 'acid', flying: true, minCost: 100, gasCost: 100, supply: 2, buildTime: 9, portrait: 'zerg' },
    guardian: { id: 'guardian', name: 'Zerg Guardian', cn: '守护者', team: 0, zerg: true, bio: true, isBuilding: false, r: 22, maxHp: 150, armor: 2, speed: 74, sight: 310, dmg: 24, range: 285, cooldown: 1.5, proj: 'acid', groundOnly: true, flying: true, minCost: 50, gasCost: 100, supply: 2, buildTime: 10, rank: 'Siege Flyer', portrait: 'zergling' },
    devourer: { id: 'devourer', name: 'Zerg Devourer', cn: '吞噬者', team: 0, zerg: true, bio: true, isBuilding: false, r: 21, maxHp: 250, armor: 2, speed: 102, sight: 300, dmg: 28, airDmg: 28, range: 185, airRange: 185, cooldown: 1.9, proj: 'acid', airProj: 'acid', splash: 32, antiAirOnly: true, flying: true, minCost: 150, gasCost: 50, supply: 2, buildTime: 10, rank: 'Air Hunter', portrait: 'zergling' },
    scourge: { id: 'scourge', name: 'Zerg Scourge', cn: '自爆飞蝠(×2)', team: 0, zerg: true, bio: true, isBuilding: false, r: 10, maxHp: 25, armor: 0, speed: 175, sight: 240, dmg: 110, airDmg: 110, range: 26, airRange: 26, cooldown: 0.5, proj: 'melee', airProj: 'melee', antiAirOnly: true, flying: true, suicide: true, pairSpawn: true, minCost: 25, gasCost: 75, supply: 0.5, buildTime: 6, rank: 'Swarm', portrait: 'zergling' },
    queen: { id: 'queen', name: 'Zerg Queen', cn: '虫后', team: 0, zerg: true, bio: true, isBuilding: false, r: 18, maxHp: 120, armor: 0, speed: 118, sight: 300, dmg: 0, range: 0, cooldown: 1, flying: true, maxMp: 200, minCost: 100, gasCost: 100, supply: 2, buildTime: 10, rank: 'Matriarch', portrait: 'zergling' },
    overlord: { id: 'overlord', name: 'Zerg Overlord', cn: '异虫领主', team: 1, zerg: true, isBuilding: false, r: 22, maxHp: 200, armor: 0, speed: 52, sight: 300, dmg: 0, range: 0, cooldown: 1, flying: true, transportCap: 6, minCost: 100, gasCost: 0, supply: 0, supplyAdd: 8, buildTime: 8, detector: true, portrait: 'zerg' },
    lurker: { id: 'lurker', name: 'Zerg Lurker', cn: '潜伏者', team: 1, zerg: true, isBuilding: false, r: 16, maxHp: 140, armor: 1, speed: 96, sight: 260, dmg: 22, range: 215, cooldown: 1.25, proj: 'lurkerSpine', minCost: 125, gasCost: 125, supply: 2, buildTime: 9, portrait: 'zerg', groundOnly: true },
    ultralisk: { id: 'ultralisk', name: 'Ultralisk', cn: '雷兽', team: 1, zerg: true, isBuilding: false, r: 23, maxHp: 380, armor: 2, speed: 96, sight: 245, dmg: 28, range: 36, cooldown: 0.85, proj: 'melee', splash: 34, minCost: 200, gasCost: 150, supply: 4, buildTime: 13, portrait: 'zerg', groundOnly: true },
    defiler: { id: 'defiler', name: 'Zerg Defiler', cn: '污染者', team: 0, zerg: true, bio: true, isBuilding: false, r: 17, maxHp: 80, armor: 1, speed: 88, sight: 280, dmg: 0, range: 0, cooldown: 1, maxMp: 200, minCost: 50, gasCost: 150, supply: 2, buildTime: 9, rank: 'Defiler', portrait: 'zergling' },
  };

  /* ============================================================
     2. WEB AUDIO SYNTHESIZER (SC1 SFX + STIMPACK + TERRAN RIFF)
     ============================================================ */
  const SFX = {
    ctx: null, enabled: true, bgmTimer: null, bgmStep: 0, masterVol: 0.85, bgmVol: 0.65, sfxVol: 0.90, trackMode: 'auto',
    customBuffers: {}, // Optional client-side local AudioBuffer overrides (user-provided, zero redistribution)
    customPools: {}, customLastPoolIdx: {},
    customMeta: {}, customProvenance: {}, customProvenanceList: {},
    customBgmUrls: {}, customBgmPools: {}, customBgmIdx: {}, customBgmAudio: null, customBgmKey: null,
    async computeDigest(ab) {
      if (!ab || !ab.byteLength) return 'empty';
      try {
        if (typeof crypto !== 'undefined' && crypto.subtle && crypto.subtle.digest) {
          const h = await crypto.subtle.digest('SHA-256', ab);
          return 'sha256:' + Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
      } catch (_) {}
      const u8 = new Uint8Array(ab);
      let h1 = 0x811c9dc5 >>> 0, h2 = 0x01000193 >>> 0;
      for (let i = 0; i < u8.length; i++) {
        h1 ^= u8[i]; h1 = Math.imul(h1, 0x01000193) >>> 0;
        h2 ^= u8[i]; h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
      }
      return 'fnv1a:' + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
    },
    lastEvent: null,
    _record(kind, durMs, isCustom = false) {
      if (!this.enabled) return;
      this.lastEvent = { kind, race: (typeof G !== 'undefined' && G.race) ? G.race : 'terran', durMs, source: isCustom ? 'local_custom' : 'procedural_approx', ts: performance.now() };
    },
    loadMixVolumes() {
      try {
        const sb = localStorage.getItem('sc1_bgm_vol');
        const ss = localStorage.getItem('sc1_sfx_vol');
        if (sb !== null && Number.isFinite(Number(sb))) this.bgmVol = Math.max(0, Math.min(1, Number(sb)));
        if (ss !== null && Number.isFinite(Number(ss))) this.sfxVol = Math.max(0, Math.min(1, Number(ss)));
      } catch (_) {}
      return { bgmVol: this.bgmVol, sfxVol: this.sfxVol };
    },
    setMixVolumes(bgmV, sfxV) {
      if (Number.isFinite(bgmV)) {
        this.bgmVol = Math.max(0, Math.min(1, bgmV));
        try { localStorage.setItem('sc1_bgm_vol', String(this.bgmVol)); } catch (_) {}
      }
      if (Number.isFinite(sfxV)) {
        this.sfxVol = Math.max(0, Math.min(1, sfxV));
        try { localStorage.setItem('sc1_sfx_vol', String(this.sfxVol)); } catch (_) {}
      }
      if (this.customBgmAudio) {
        const mv = Number.isFinite(this.masterVol) ? this.masterVol : 0.85;
        this.customBgmAudio.volume = Math.max(0, Math.min(1, mv * this.bgmVol));
      }
      return { bgmVol: this.bgmVol, sfxVol: this.sfxVol };
    },
    async loadLocalAudioFile(slotKey, file, sourceType = 'user_local_file', extraMeta = null) {
      if (!slotKey || !file) return false;
      if ((sourceType === 'user_local_cesp_manifest' || sourceType === 'user_local_cesp_folder') && !String(slotKey).startsWith('voice_')) return false;
      this.unlock();
      this.lastDecodeError = null;
      this._lastLoadedBlob = null;
      let ab = null;
      let digest = 'unhashed';
      try {
        if (file.arrayBuffer) {
          ab = await file.arrayBuffer();
        } else if (file instanceof ArrayBuffer) {
          ab = file;
        }
        if (ab) {
          digest = await this.computeDigest(ab);
          try { const _b = new Blob([ab], { type: file.type || 'audio/mpeg' }); this._lastLoadedBlob = (_b && typeof _b.arrayBuffer === 'function') ? _b : file; } catch (_) { this._lastLoadedBlob = file; }
        }
      } catch (readErr) {
        this.lastDecodeError = 'file_read_error:' + (readErr && readErr.message ? readErr.message : String(readErr));
      }
      const relPath = String((extraMeta && extraMeta.relPath) || file.webkitRelativePath || file._relPath || file.name || '').replace(/\\/g, '/');
      const _cleanMeta = (v) => { const s = String(v || '').trim(); return s ? s : '未核验'; };
      const _uiMeta = (typeof readUserProvenanceInputs === 'function') ? readUserProvenanceInputs() : {};
      const _srcUrl = _cleanMeta((extraMeta && extraMeta.sourceUrl) || _uiMeta.sourceUrl);
      const _rights = _cleanMeta((extraMeta && extraMeta.rightsHolder) || _uiMeta.rightsHolder);
      const _lic = _cleanMeta((extraMeta && extraMeta.manifestLicense) || _uiMeta.manifestLicense);
      const _auth = _cleanMeta((extraMeta && extraMeta.manifestAuthor) || _uiMeta.manifestAuthor);
      const _isCespSrc = (sourceType === 'user_local_cesp_manifest' || sourceType === 'user_local_cesp_folder');
      const _hasNoLicense = (_lic === '未核验' || /无再分发许可|no license/i.test(_lic));
      const _provStatus = sourceType === 'test_fixture_non_original'
        ? 'test_fixture_non_original'
        : (_isCespSrc ? 'community_cc_by_nc_non_blizzard' : ((_srcUrl !== '未核验' && _rights !== '未核验' && !_hasNoLicense) ? 'user_declared_unverified' : 'unverified_local'));
      const prov = {
        slot: slotKey,
        kind: slotKey.startsWith('bgm_') ? 'bgm' : (slotKey.startsWith('voice_') ? 'voice' : 'sfx'),
        category: classifyAudioSlotCategory(slotKey),
        animState: null,
        filename: file.name || (slotKey.startsWith('bgm_') ? 'local_bgm' : 'local_sfx'),
        relPath,
        sizeBytes: Number(file.size || (ab ? ab.byteLength : 0)) || 0,
        digest,
        sourceType,
        provenanceStatus: _provStatus,
        isTestFixture: sourceType === 'test_fixture_non_original',
        sourceUrl: _srcUrl,
        rightsHolder: _rights,
        manifestLicense: _lic,
        manifestAuthor: _auth,
        packName: (extraMeta && extraMeta.packName) ? String(extraMeta.packName) : null,
        importedAt: new Date().toISOString(),
        verifiedInHostChrome: false
      };
      const provKey = `${slotKey}::${relPath || prov.filename}`;
      const alreadyExists = !!this.customProvenanceList[provKey];
      if (slotKey.startsWith('bgm_')) {
        const u = URL.createObjectURL(file);
        if (!this.customBgmPools[slotKey]) this.customBgmPools[slotKey] = [];
        if (!alreadyExists) this.customBgmPools[slotKey].push(u);
        this.customBgmUrls[slotKey] = this.customBgmPools[slotKey][0];
        const cnt = this.customBgmPools[slotKey].length;
        this.customMeta[slotKey] = cnt > 1 ? `${prov.filename} (共${cnt}首轮播)` : prov.filename;
        this.customProvenance[slotKey] = prov;
        this.customProvenanceList[provKey] = prov;
        this.syncCustomBgm(cnt === 1);
        return true;
      }
      if (!this.ctx || !ab) {
        if (!this.lastDecodeError) this.lastDecodeError = !this.ctx ? 'no_audio_context' : 'empty_array_buffer';
        return false;
      }
      try {
        const buf = await this.ctx.decodeAudioData(ab.slice(0));
        this.customBuffers[slotKey] = buf;
        if (!this.customPools[slotKey]) this.customPools[slotKey] = [];
        if (!alreadyExists) this.customPools[slotKey].push(buf);
        const cnt = this.customPools[slotKey].length;
        this.customMeta[slotKey] = cnt > 1 ? `${prov.filename} (池内${cnt}段)` : prov.filename;
        this.customProvenance[slotKey] = prov;
        this.customProvenanceList[provKey] = prov;
        return true;
      } catch (decErr) {
        this.lastDecodeError = 'decode_error:' + (decErr && decErr.message ? decErr.message : String(decErr));
        return false;
      }
    },
    allowSynthFallback: false,
    previewAudio: null,
    activeVoiceSource: null,
    previewBgmSlot(slotKey) {
      this.unlock();
      if (this.previewAudio) { try { this.previewAudio.pause(); } catch (_) {} this.previewAudio = null; }
      const mv = Number.isFinite(this.masterVol) ? this.masterVol : 0.85;
      const bv = Number.isFinite(this.bgmVol) ? this.bgmVol : 0.65;
      if (!this.enabled || mv <= 0 || bv <= 0) return { played: false, usedCustom: false, missingOriginal: false, slot: slotKey };
      const url = this.customBgmUrls && this.customBgmUrls[slotKey];
      if (url) {
        const a = new Audio(url);
        a.volume = Math.max(0, Math.min(1, mv * bv));
        this.previewAudio = a;
        a.play().catch(() => {});
        return { played: true, usedCustom: true, missingOriginal: false, slot: slotKey };
      }
      if (typeof addAlert === 'function') addAlert(`⚠ 原版音频未导入：${slotKey}（保持静音，不使用合成音冒充原版）`, 'warn');
      return { played: false, usedCustom: false, missingOriginal: true, message: '原版音频未导入', slot: slotKey };
    },
    previewSfxSlot(slotKey, playFn) {
      this.unlock();
      const hasCustom = !!(this.customBuffers[slotKey] || (this.customPools[slotKey] && this.customPools[slotKey].length > 0));
      if (!hasCustom) {
        if (typeof addAlert === 'function') addAlert(`⚠ 原版音频未导入：${slotKey}（保持静音，不使用合成音冒充原版）`, 'warn');
        return { played: false, usedCustom: false, missingOriginal: true, message: '原版音频未导入', slot: slotKey };
      }
      if (typeof playFn === 'function') playFn();
      return { played: true, usedCustom: true, missingOriginal: false, slot: slotKey };
    },
    clearLocalAssets() {
      this.customBuffers = {};
      this.customPools = {};
      this.customLastPoolIdx = {};
      this.customMeta = {};
      this.customProvenance = {};
      this.customProvenanceList = {};
      Object.values(this.customBgmPools).forEach(arr => (arr || []).forEach(u => { try { URL.revokeObjectURL(u); } catch (_) {} }));
      Object.values(this.customBgmUrls).forEach(u => { try { URL.revokeObjectURL(u); } catch (_) {} });
      this.customBgmUrls = {};
      this.customBgmPools = {};
      this.customBgmIdx = {};
      if (this.customBgmAudio) { try { this.customBgmAudio.pause(); } catch (_) {} this.customBgmAudio = null; this.customBgmKey = null; }
    },
    syncCustomBgm(forceRestart = false) {
      const trk = this.trackMode === 'auto' ? (G.race || 'terran') : this.trackMode;
      const key = 'bgm_' + trk;
      const pool = this.customBgmPools[key] && this.customBgmPools[key].length ? this.customBgmPools[key] : (this.customBgmUrls[key] ? [this.customBgmUrls[key]] : []);
      const idx = (this.customBgmIdx[key] || 0) % Math.max(1, pool.length);
      const url = pool[idx] || null;
      const shouldPlay = !!(url && this.enabled && this.bgmOn && G.running && !G.paused);
      if (!shouldPlay) {
        if (this.customBgmAudio && !this.customBgmAudio.paused) { try { this.customBgmAudio.pause(); } catch (_) {} }
        return !!url;
      }
      if (!this.customBgmAudio || this.customBgmKey !== key || forceRestart) {
        if (this.customBgmAudio) { try { this.customBgmAudio.pause(); } catch (_) {} }
        const a = new Audio(url);
        a.loop = pool.length <= 1;
        if (pool.length > 1) {
          a.onended = () => {
            this.customBgmIdx[key] = ((this.customBgmIdx[key] || 0) + 1) % pool.length;
            this.syncCustomBgm(true);
          };
        }
        const targetVol = Math.max(0, Math.min(1, (Number.isFinite(this.masterVol) ? this.masterVol : 0.85) * (Number.isFinite(this.bgmVol) ? this.bgmVol : 0.65)));
        a.volume = Math.min(0.05, targetVol);
        this.customBgmAudio = a; this.customBgmKey = key;
        this._record(key, 0, true);
        a.play().then(() => {
          let step = 0;
          const fade = setInterval(() => {
            step++;
            if (!this.customBgmAudio || this.customBgmAudio !== a || a.paused) { clearInterval(fade); return; }
            a.volume = Math.min(targetVol, targetVol * (step / 6));
            if (step >= 6) clearInterval(fade);
          }, 90);
        }).catch(() => {});
      } else if (this.customBgmAudio.paused) {
        this.customBgmAudio.volume = Math.max(0, Math.min(1, (Number.isFinite(this.masterVol) ? this.masterVol : 0.85) * (Number.isFinite(this.bgmVol) ? this.bgmVol : 0.65)));
        this.customBgmAudio.play().catch(() => {});
      }
      return true;
    },
    playCustom(key, vol = 0.85) {
      if (!this.enabled || !this.ctx) return false;
      const mv = Number.isFinite(this.masterVol) ? this.masterVol : 0.85;
      const sv = Number.isFinite(this.sfxVol) ? this.sfxVol : 0.90;
      if (mv <= 0 || sv <= 0) return false;
      const pool = this.customPools[key];
      let buf = null;
      if (pool && pool.length > 0) {
        let idx = Math.floor(Math.random() * pool.length);
        if (pool.length > 1 && idx === this.customLastPoolIdx[key]) idx = (idx + 1) % pool.length;
        this.customLastPoolIdx[key] = idx;
        buf = pool[idx];
      } else if (this.customBuffers[key]) {
        buf = this.customBuffers[key];
      }
      if (!buf) return false;
      try {
        if (String(key).startsWith('voice_') && this.activeVoiceSource) {
          try { this.activeVoiceSource.stop(); } catch (_) {}
          this.activeVoiceSource = null;
        }
        const s = this.ctx.createBufferSource(); s.buffer = buf;
        const g = this.ctx.createGain(); g.gain.value = Math.max(0.001, vol * mv * sv);
        s.connect(g); g.connect(this.ctx.destination);
        if (String(key).startsWith('voice_')) {
          this.activeVoiceSource = s;
          s.onended = () => { if (this.activeVoiceSource === s) this.activeVoiceSource = null; };
        }
        s.start(); return true;
      } catch (_) { return false; }
    },
    playUnitVoice(unitType, category = 'what', vol = 0.85) {
      if (!unitType) return false;
      const base = 'voice_' + unitType;
      const sub = category ? (base + '_' + category) : base;
      if (this.playCustom(sub, vol)) { this._record(sub, 900, true); return true; }
      if (this.playCustom(base, vol)) { this._record(base, 900, true); return true; }
      if (category === 'what') {
        for (const alt of ['ready', 'yes', 'pissed']) {
          const kAlt = base + '_' + alt;
          if (this.playCustom(kAlt, vol)) { this._record(kAlt, 900, true); return true; }
        }
      }
      if (unitType === 'ghost') {
        const kSub = category ? ('voice_community_kerrigan_' + category) : 'voice_community_kerrigan';
        if (this.playCustom(kSub, vol)) { this._record(kSub, 900, true); return true; }
        if (this.playCustom('voice_community_kerrigan', vol)) { this._record('voice_community_kerrigan', 900, true); return true; }
      }
      const def = (typeof DEFS !== 'undefined' && DEFS) ? DEFS[unitType] : null;
      const isTerranUnit = def ? (!def.protoss && !def.zerg && !def.isBuilding) : ['scv','marine','firebat','medic','vulture','tank','goliath','wraith','valkyrie','dropship','ghost','vessel','battlecruiser'].includes(unitType);
      if (isTerranUnit) {
        const tSub = category ? ('voice_community_terran_' + category) : 'voice_community_terran';
        if (this.playCustom(tSub, vol)) { this._record(tSub, 900, true); return true; }
        if (this.playCustom('voice_community_terran', vol)) { this._record('voice_community_terran', 900, true); return true; }
      }
      return false;
    },
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    },
    tone(freq, dur, type = 'square', vol = 0.075, endFreq = null, delay = 0) {
      if (!this.allowSynthFallback || !this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      const mv = Number.isFinite(this.masterVol) ? this.masterVol : 0.85; g.gain.setValueAtTime(Math.max(0.001, vol * mv), now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(now); o.stop(now + dur + 0.01);
    },
    noise(dur, vol = 0.08, cutoff = 1200) {
      if (!this.allowSynthFallback || !this.enabled || !this.ctx) return;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const flt = this.ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = cutoff;
      const g = this.ctx.createGain();
      const mv = Number.isFinite(this.masterVol) ? this.masterVol : 0.85; g.gain.setValueAtTime(Math.max(0.001, vol * mv), this.ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
      src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
      src.start();
    },
    click() { this.uiClick(); },
    _lastOrderVoiceTs: 0,
    order() {
      if (this.playCustom('order', 0.65)) this._record('order', 80, true);
      else this.tone(540, 0.05, 'triangle', 0.05, 780);
      try {
        if (typeof G !== 'undefined' && G.selectedIds && G.selectedIds.size > 0 && typeof getEntity === 'function') {
          const now = performance.now();
          if (now - this._lastOrderVoiceTs >= 1100) {
            const lead = [...G.selectedIds].map(getEntity).find(u => u && u.hp > 0 && u.team === TEAM_PLAYER && !u.def.isBuilding);
            if (lead && this.playUnitVoice(lead.type, 'yes', 0.82)) this._lastOrderVoiceTs = now;
          }
        }
      } catch (_) {}
    },
    error() { if (this.playCustom('error', 0.78)) { this._record('error', 180, true); return; } this.tone(185, 0.14, 'sawtooth', 0.07, 130); this.tone(145, 0.14, 'sawtooth', 0.06, 105, 0.1); },
    stim() { if (this.playCustom('stim', 0.8)) { this._record('stim', 220, true); return; } this.noise(0.18, 0.09, 3600); this.tone(680, 0.14, 'sawtooth', 0.05, 1180); },
    heal() { if (this.playCustom('heal', 0.72)) { this._record('heal', 160, true); return; } this.tone(760, 0.12, 'sine', 0.03, 1120); },
    yamato() { if (this.playCustom('yamato', 0.9)) { this._record('yamato', 750, true); return; } this.tone(180, 0.7, 'sawtooth', 0.09, 640); this.noise(0.4, 0.15, 650); this.tone(90, 0.4, 'square', 0.12, 34, 0.35); },
    laser() { if (this.playCustom('laser', 0.7)) { this._record('laser', 120, true); return; } this.tone(840, 0.09, 'sawtooth', 0.05, 320); },
    missile() { if (this.playCustom('missile', 0.75)) { this._record('missile', 180, true); return; } this.noise(0.14, 0.07, 1900); this.tone(540, 0.12, 'triangle', 0.05, 220); },
    scan() { if (this.playCustom('scan', 0.8)) { this._record('scan', 350, true); return; } this.tone(420, 0.18, 'sine', 0.07, 980); this.tone(980, 0.25, 'sine', 0.06, 620, 0.15); },
    cloak() { if (this.playCustom('cloak', 0.75)) { this._record('cloak', 220, true); return; } this.tone(920, 0.14, 'sine', 0.05, 260); },
    nukeWarn() { if (this.playCustom('nukeWarn', 0.9)) { this._record('nukeWarn', 800, true); return; } this.tone(520, 0.22, 'sawtooth', 0.09, 760); this.tone(760, 0.22, 'sawtooth', 0.09, 520, 0.24); this.tone(520, 0.28, 'sawtooth', 0.09, 820, 0.48); },
    nukeBoom() { if (this.playCustom('nukeBoom', 0.95)) { this._record('nukeBoom', 1100, true); return; } this.noise(1.1, 0.22, 320); this.tone(78, 1.0, 'sawtooth', 0.18, 20); },
    warp() { if (this.playCustom('warp', 0.75)) { this._record('warp', 300, true); return; } this.tone(320, 0.28, 'sine', 0.07, 920); this.tone(640, 0.22, 'triangle', 0.05, 1280, 0.06); },
    photon() { if (this.playCustom('photon', 0.75)) { this._record('photon', 140, true); return; } this.tone(680, 0.1, 'sine', 0.05, 340); },
    storm() { if (this.playCustom('storm', 0.85)) { this._record('storm', 550, true); return; } this.noise(0.55, 0.14, 2400); this.tone(920, 0.45, 'sawtooth', 0.06, 260); },
    matrix() { if (this.playCustom('matrix', 0.8)) { this._record('matrix', 260, true); return; } this.tone(520, 0.14, 'sine', 0.08, 860); this.tone(780, 0.18, 'triangle', 0.06, 1040, 0.07); },
    irradiate() { if (this.playCustom('irradiate', 0.8)) { this._record('irradiate', 360, true); return; } this.noise(0.35, 0.08, 1100); this.tone(310, 0.35, 'sawtooth', 0.07, 190); },
    swarm() { if (this.playCustom('swarm', 0.8)) { this._record('swarm', 340, true); return; } this.noise(0.32, 0.08, 420); this.tone(180, 0.28, 'sawtooth', 0.06, 110); },
    plague() { if (this.playCustom('plague', 0.8)) { this._record('plague', 360, true); return; } this.noise(0.35, 0.09, 680); this.tone(240, 0.3, 'square', 0.05, 130); },
    consume() { if (this.playCustom('consume', 0.8)) { this._record('consume', 220, true); return; } this.tone(220, 0.14, 'sawtooth', 0.07, 480); this.noise(0.12, 0.06, 900); },
    stasis() { if (this.playCustom('stasis', 0.82)) { this._record('stasis', 320, true); return; } this.tone(540, 0.25, 'sine', 0.08, 860); this.tone(720, 0.22, 'triangle', 0.06, 420); },
    rifle() {
      if (this.playCustom('rifle', 0.7)) { this._record('rifle', 150, true); return; }
      if (!this.enabled) return;
      this._record('rifle', 150, false);
      // Classic C-14 Gauss Rifle 3-round rapid burst cadence
      [0, 0.048, 0.096].forEach(d => {
        this.tone(460, 0.032, 'square', 0.026, 175, d);
        this.tone(140, 0.038, 'triangle', 0.032, 65, d);
      });
      this.noise(0.09, 0.055, 2600);
    },
    flame() { if (this.playCustom('flame', 0.75)) return; this.noise(0.22, 0.085, 780); this.tone(115, 0.18, 'sawtooth', 0.035, 62); },
    cannon() {
      if (this.playCustom('cannon', 0.85)) { this._record('cannon', 320, true); return; }
      if (!this.enabled) return;
      this._record('cannon', 320, false);
      this.noise(0.32, 0.14, 360);
      this.tone(125, 0.28, 'sawtooth', 0.12, 28);
      this.tone(320, 0.09, 'triangle', 0.05, 90, 0.02);
    },
    acid() {
      if (this.playCustom('acid', 0.7)) { this._record('acid', 140, true); return; }
      if (!this.enabled) return;
      this._record('acid', 140, false);
      this.tone(720, 0.09, 'sawtooth', 0.042, 210);
      this.tone(340, 0.11, 'triangle', 0.032, 140, 0.03);
      this.noise(0.08, 0.035, 1300);
    },
    slash() {
      if (this.playCustom('slash', 0.75)) { this._record('slash', 95, true); return; }
      if (!this.enabled) return;
      this._record('slash', 95, false);
      // Protoss Psi-Blade dual electric crackle swipe
      this.tone(1180, 0.06, 'sawtooth', 0.042, 420);
      this.tone(1620, 0.05, 'sine', 0.032, 780, 0.025);
      this.noise(0.055, 0.045, 2900);
    },
    explode() { if (this.playCustom('explode', 0.85)) { this._record('explode', 320, true); return; } this._record('explode', 320, false); this.noise(0.32, 0.14, 480); this.tone(92, 0.3, 'triangle', 0.11, 26); },
    siege() { if (this.playCustom('siege', 0.8)) { this._record('siege', 280, true); return; } this.tone(155, 0.12, 'sawtooth', 0.06, 85); this.tone(245, 0.12, 'square', 0.05, 135, 0.11); },
    ready() { if (this.playCustom('ready', 0.8)) { this._record('ready', 300, true); return; } this._record('ready', 300, false); this.tone(523, 0.07, 'triangle', 0.07); this.tone(659, 0.07, 'triangle', 0.07, null, 0.08); this.tone(784, 0.14, 'triangle', 0.07, null, 0.16); },
    alert() { if (this.playCustom('alert', 0.8)) { this._record('alert', 260, true); return; } this.tone(880, 0.1, 'square', 0.06); this.tone(660, 0.14, 'square', 0.06, null, 0.12); },
    voiceLast: 0,
    speak(text) {
      if (!this.enabled || !this.voiceOn) return;
      const now = performance.now();
      if (now - this.voiceLast < 1800) return;
      this.voiceLast = now;
      if (typeof showRadioSubtitle === 'function') showRadioSubtitle(G.race === 'protoss' ? '星灵执政官' : (G.race === 'zerg' ? '脑虫意志' : '副官 Adjutant'), text);
      // Subtle radio squelch click before voice
      this.noise(0.035, 0.03, 3200);
      try {
        if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'en-US'; u.rate = 1.06; u.pitch = G.race === 'zerg' ? 0.65 : G.race === 'protoss' ? 0.85 : 0.95; u.volume = 0.55;
          window.speechSynthesis.speak(u);
        }
      } catch (_) {}
    },
    uiClick() { if (this.playCustom('click', 0.7)) { this._record('click', 55, true); return; } if (!this.enabled) return; this._record('click', 55, false);
      if (G.race === 'protoss') { this.tone(1180, 0.06, 'sine', 0.045, 1480); }
      else if (G.race === 'zerg') { this.tone(240, 0.06, 'sawtooth', 0.04, 150); }
      else { this.tone(920, 0.04, 'square', 0.04, 560); }
    },
    liftoff() { if (this.playCustom('liftoff', 0.8)) { this._record('liftoff', 550, true); return; } this.noise(0.55, 0.11, 520); this.tone(95, 0.5, 'sawtooth', 0.08, 170); },
    place() { if (this.playCustom('place', 0.8)) { this._record('place', 220, true); return; } this._record('place', G.race === 'protoss' ? 280 : (G.race === 'zerg' ? 220 : 180), false);
      if (G.race === 'protoss') this.warp();
      else if (G.race === 'zerg') this.burrow();
      else { this.noise(0.18, 0.1, 600); this.tone(110, 0.16, 'square', 0.07, 55); }
    },
    burrow() { if (this.playCustom('burrow', 0.8)) { this._record('burrow', 240, true); return; } this.noise(0.22, 0.09, 680); this.tone(180, 0.18, 'triangle', 0.06, 75); },
    victoryFanfare() {
      [523.3, 659.3, 784.0, 1046.5].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.09, f, i * 0.12));
      this.tone(1046.5, 0.7, 'sawtooth', 0.05, 1046.5, 0.48);
    },
    defeatFanfare() {
      [392.0, 349.2, 311.1, 261.6].forEach((f, i) => this.tone(f, 0.36, 'sawtooth', 0.07, f * 0.96, i * 0.18));
    },
    stepBgm() {
      if (this.syncCustomBgm(false)) return 'local_custom';
      if (!this.allowSynthFallback) return 'missing_original_silent';
      if (!this.enabled || !this.bgmOn || !this.ctx || !G.running || G.paused) return 'muted_or_paused';
      const tBass = [82.4,0,82.4,98.0, 110.0,0,98.0,73.4, 82.4,0,123.5,110.0, 98.0,0,73.4,65.4, 82.4,82.4,0,98.0, 110.0,0,123.5,110.0, 98.0,0,82.4,73.4, 65.4,0,73.4,82.4];
      const tLead = [329.6,0,392.0,440.0, 0,392.0,329.6,293.7, 329.6,0,493.9,440.0, 392.0,0,293.7,0, 329.6,392.0,440.0,0, 493.9,440.0,392.0,329.6, 293.7,0,329.6,293.7, 246.9,0,293.7,329.6];
      const pPad  = [220.0,0,0,0, 261.6,0,0,0, 293.7,0,0,0, 246.9,0,0,0, 196.0,0,0,0, 220.0,0,0,0, 261.6,0,0,0, 220.0,0,0,0];
      const pHarp = [440,523.3,659.3,880, 523.3,659.3,784,1046.5, 587.3,659.3,880,1174.7, 493.9,587.3,784,987.8, 392,493.9,587.3,784, 440,523.3,659.3,880, 523.3,659.3,784,659.3, 440,392,329.6,293.7];
      const zSub  = [55.0,55.0,0,58.3, 55.0,0,51.9,0, 55.0,0,61.7,58.3, 55.0,51.9,49.0,0, 55.0,0,58.3,61.7, 55.0,0,49.0,51.9, 55.0,55.0,0,65.4, 58.3,55.0,49.0,0];
      const st = this.bgmStep % 32;
      const trk = this.trackMode === 'auto' ? G.race : this.trackMode;
      const bv = Number.isFinite(this.bgmVol) ? this.bgmVol : 0.65;
      if (st === 0) this._record('bgm_' + trk, 240, false);
      if (trk === 'protoss') {
        if (pPad[st]) {
          this.tone(pPad[st], 1.15, 'triangle', 0.022 * bv, pPad[st] * 1.004);
          this.tone(pPad[st] * 1.498, 1.1, 'sine', 0.015 * bv, pPad[st] * 1.502);
          if (st % 8 === 0) this.tone(pPad[st] * 2.0, 0.85, 'sine', 0.010 * bv, pPad[st] * 2.005); // v262 crystalline chime
        }
        if (st % 2 === 0 && pHarp[st]) this.tone(pHarp[st], 0.42, 'sine', 0.013 * bv, pHarp[st] * 0.996);
      } else if (trk === 'zerg') {
        if (zSub[st]) {
          this.tone(zSub[st], 0.48, 'sawtooth', 0.024 * bv, zSub[st] * 0.95);
          if (st % 4 === 0) this.tone(zSub[st] * 1.414, 0.36, 'triangle', 0.012 * bv, zSub[st] * 1.38);
        }
        if (st % 8 === 0) this.tone(42, 0.22, 'sine', 0.028 * bv, 32); // v262 sub-organic throb
        if (st % 4 === 2) this.noise(0.075, 0.018 * bv, 860);
        if (st % 8 === 6) this.tone(146.8, 0.34, 'sawtooth', 0.013 * bv, 108);
      } else {
        if (tBass[st]) this.tone(tBass[st], 0.28, 'sawtooth', 0.022 * bv, tBass[st] * 0.99);
        if (tLead[st] && (this.bgmStep % 64 >= 16)) {
          this.tone(tLead[st], 0.24, 'sawtooth', 0.011 * bv, tLead[st] * 1.006);
          this.tone(tLead[st] * 1.5, 0.20, 'triangle', 0.008 * bv, tLead[st] * 1.5);
        }
        if (st % 4 === 0) this.tone(68, 0.11, 'sine', 0.034 * bv, 30);
        if (st % 4 === 2) this.noise(0.07, 0.018 * bv, 2600);
        if (st % 2 === 1) this.noise(st % 8 === 7 ? 0.055 : 0.025, 0.009 * bv, 6400); // v262 open-hat accent on beat 7
      }
      this.bgmStep++;
      return 'procedural_approx';
    },
    startBgm() {
      if (this.bgmTimer) clearInterval(this.bgmTimer);
      this.bgmTimer = setInterval(() => { this.stepBgm(); }, 240);
    },
    stopBgm() { if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; } if (this.customBgmAudio) { try { this.customBgmAudio.pause(); } catch (_) {} } }
  };

  /* ============================================================
     3. TRUE HAND-CRAFTED PIXEL-MATRIX SPRITE COMPILER
     ============================================================ */
  const SPRITES = {};
  const UNIT_SPRITES = {};
  const ART_B64 = {"cc": "data:image/webp;base64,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", "barracks": "data:image/webp;base64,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", "depot": "data:image/webp;base64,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", "factory": "data:image/webp;base64,UklGRvgdAABXRUJQVlA4WAoAAAAQAAAAfQAAdgAAQUxQSGMGAAABsIZtmyFJ1vtF5Hht27Zt27Zt27Zt27bNse1p7NVdEd/3/qis7JqqjD34FRETgHoLVn5jAo1tH1wzFxxSK+7UVtYcvBMkMR6bktGqNLCyACQtGS6LFdas8GxkafF4i7FWsAvS82ohnp+e1/57J68XuyA5eKnYmYkR1+dbapH74JOSYWdG1jblBvBp2cWKMPB4ZIlhF45NmZmuDZ8wxvnhCjjv6udcSS1aQDwAL/URB8CV0iI1JAMW2n4FIOuSF8mAhZcGMldakgFz3DiV8ao5AF/Io3ruh9o73lse8CWwa1cWrfJA76MHk5EcfaGDdzWcQHb64qO7hpPk1MeXAVzTbd+VBeCcgz+6LxmMjOR32wPOAXAC7Pk7q6NRySmXdYNvtmMKMfJG6QHs+zkZldUWyOfWArzPgA0+JzXGoCRpgfxhCTjXXI8zFPsQ2PA9Mihrq5HPrgVg5VeVqixqgdP2BFxTPdiVF2a4J1Aji0eSz+1wTSCVXY3k20vCN9NDxZRvvk2N7HpkdWQdLXLCUnDiXCmQgcFYT4sajPUNHLK4AyCuFGhs+MgPscDCCwPOlUEzqr3X1lm5cSFAkkRjdesLq0CSxGhGJVvnF2kMlwmQOSCTcsi1Dh6NDIB300uQ75DhgfJgsGPQTZwA3k0Xh7Vv+q7vL9csjG4y21DT8uDxAgDrLw14Vz+Pa5g7bkXgTUaWyP6Yf+7lnuI/dywFZPVyWI5WUdVO/rUMBpiWh/Lpj9tblUq2v7AknKuLyCJ9LbK6wq/ld5ZIzUiLZMvxQFaPDCezwlzVMe6XconRzEjSAvn2kshcPY7VUIPD3a/lUtgCp+wOuDocxwIjSoyM5NNLwSWLFjlqMbjpkpUa2clPu4lMh+H4rdwY+GoP1wU5oZZpxy5fl5ypzg0phkNqscKr3is7Tp1LComb82XTGsqfxtBKrm1m+CIZbmVgQtWeEPhCz2ghtbKj8auF4Io8zkIpDBy0rbgCT6SGnfxcfMJMJ8wKSRhbZkvbtP/7ezxxz1iCZi1yIyvJaZmzlrh5RlPTwmBXIMuDxzatammJ/CZzkoduuJYhLcqxvVBDeuCM9AxHnmTAUu+YpsW0Yw94AB6Y+Yp2GhMbeKt0Bxy67T+EVKY28iF4ERzyPRmNyTVrXxiu5yNkMCbYrG1eYBVGZZqVDwuO18BUKx/HpUyXaV+8z5guDun1EzVZqt8v1EFLVoXvr91p6eKvK97DyERrx2k98CE1UWoTesOPpiWKys3EM92Bp6CbpivyTfGMyVL+DYymxkSZTVkIS75MRksSjSsC2P0V0pKktgGcB3btS01R4NkAvMeC48ySdCYAOL9sMKYrw3EMSYqn5/g7k2QdvLBK8A1jegL56uoCOH/+VLX0cORJgMBja6bXrOWe+ZA5IMPuoZKgEUAPoGpvdlhqaOy7LjIATlYdRsbUUDllS3gAgpmuaafGxDCSp8MDEGC590nTIqqkBSs1WuDJqBYPrPc8GTVPlfnRSswi+WUO4ATY9gcyGqmRHDyEHHtbOxmsrCI5+bp5JQ/wDjiqPxkj+dO2vXovvfTcWPjc8aSWUlS2P7YgintBr0uHkV+f2Bu5GbD4HZNp5WORfGlVwEshwAPzbLOVA7yIcwLJgDW/UisZC+Q7OwJe0HUPAJmgtuuJCxlKxQI5/jjAO9RVvBcUzvwDzWTatUiOvXQuOI/GFKAvtXnIaMWUHHfJ3IBHg4rM8jaNDawhWgHj1GFkLKDK+NQCQCZoVIdl2MgWSDLWCvHlua5poVmOBfKr1YBM0LgOS3Q2UCSHnfOBUWOOVng/sOIHZDQykr8cKfCCRnZYhlHrpxq1gBpbzpwbWPN5MipNyUdWz7oDa/9BVpSTb+4BcWhscXN+QEarjwWSjJajkXxtOSATYLuPyAr57cYA4ICe53SSjywJeDS8QA7+jYzWNYvkyB3OGUIGUwvkb5sCmQDOA8cOZcuJgHMAxAErn7cWkAmaUATdzppAxgIWomogW2+fB+hzwnBW9zu4O7xDrneY46gV4DzyxQNwDk3qgfnvnEbGHIvMHX/bEoD3wHy3Dhs+6IRZAIeCHoBHUZd5NK94YIErSRoZybaHP/vzpytmBTIBJAO6d+8GeBSXzKFExQFrPRVo5NTLF0Sud8gVD8ALyt1lwLpfW8fDywCZQDJBQRFB8wIAVlA4IG4XAAAQSgCdASp+AHcAPkEaiUOioaEavWYYKAQEtABpFeYl4+H80CxP6/fDa48q7oLzu/6b1R/qL2Bv1m6V3mb/bf9d/dz/4n7Ae7f/DeoP/Uf+L60nqef4D1Cf2e9OD2MP7H/zP3S+Az9lf//7AH/t9QDgAO1v+geBf4x8u/nP7R+4n959k/Ef0+akfyP78fuf8H5+98Pwu/0vUF/K/6N/nfty+D76Hsjte/zfoBe231b/l/4jx6NSDwD/z/cB/Wj/qet/+t8Fr8V/zPYE/oP+L/7Hsv/0v/k/0H5t+1b9E/wv/i/z3+j+QX+b/17/l/4v2zPZT+4vs4/t46YnzHyvySGB//tYBxh8Oh6SNy1drngdSeWhCC+a7ayuopPT/9T7KdjvY4orMEDs1vijR8pgNZ1hRQPfMYhiC7EWaO0PWaR4eSEUW3UX3CQLv6HgNzEBji/NFVTp1mkgUz1/W73XRxeRAqcIktjc29IVJhdwFzvghlw7BUl1Nqy13zkK2KDUaBZe6D6Rs8Z9inAGdunr0KDcwI/5xbaXxqskpTA9VZyMw5tEa6rz9Apk7hpWrMsrpeDZ37KNcm7SJLFmfdDiNZPsB3M2SCHg+f4+lrCjl3/+X1xcw28lfGCGp0Ue3j3wZAkgbsNJe2a4rHOR8R9awJ3t/zW90VEVxKr2YQYKx+NOhr+OmVhp0f7OQuIfTEMYgikIEc0krq0JqrKnEerBiP4AvcYE9iMfWOO0sXdYw8sAdNVr/o8Ax05gtxL/b1y/vMJjDS3bS8lLBnfk2ayb228OM6DF6Kw0Ym8AAP7/YCwbKntZc/7NTasiY8PyFuft3YbWdAAMAdm5d7UhEllGwulAReKqCBXuq2xS0+vvSwAIcD7IJ/ZJRhQW7qwNA3srvWbYs2DlZ1YC+t/4wGd86nRYbxmJ140f9qaMw0vJ6SM55F1obieR7UyYmh7/lyBe6VJxtH7NklWna8uiCelERWOp/92AhGNQwjUSnI6hFfFVaPfu4B9yEQtoxX/S84mnh0JDDqHHuAyQxleeuTIAAFj/+lCg4RtZ6k7DfcGYxyJHzf6j4b3yfYwCoPTTEucfDHRGNHopYnksWw8Fq+dlw4ZFCsXcyYdU1oWpYrQh0YeQJGU4OtBd2aSg67aXOXmyidBeGu44sBZQmAXEyX+6E1yoMRF6eTq+4CwFC81Ng7O363jD2D/nfKg+yOm2ZAIBVSYX1L7uHKQnmMQoOcucH8OSPnY4aEblODvuE3sK5QH+nZht7Zmt4FfqGv0k/NduTxLe1k0wwXyKiYasUtlPa6sksmqCn0gZ58HdmDzu0v+BNmra3JYadgWHUtVIgbHScENvgJXJtqwvvT1H4sxrt77LEHnx8fF4oXfg6D/4LMA5wC+W+wpqHq2AjKDhOY/0bV9L5URrZoPZGNAEPdwleeb1RFUItI5/ycSS+6tfpkXgKKVv0FG7vQerFFyrA5RSp2HAJ09GFn7RdredS0+Tov7ZymZ/H3B1GWSGphERrSI/GDgjA7dsbOSHhbkKolxUM14njDtotmDMY8irF+SLMSamrrdAoCsKUKL30T15F/RUe1YKB8BkCgEkLdaiX7m219srfjpkLQAPcdHYqOGdsfJmvsd5re6LuTko9YatRxYrH2Wj4zZr7SLYORaU0+hgWUhHpPPeEQO+jPH5pKwKTx7ckTpGk9F+kGbSA0razRbixtWir3/fNKirpZ5b+knO/+yUUfda9MJxTmKQ0JiFiNuVxOutthyEf2dKphaXJYpEgQzfBe68FQTwXaLA6IeLHbwgEaZVjZobKj4KoUJ5vQtMnYM6VnFpEUxJyOi/Isf5l+HjPlOXmC8nKhuSqNs4xnDuedngQ6+6bJKOJo4Y4DWU3HSN5YMZrPFEOqc/nHr8oQOHQ3XNOOwB01okB8i/anuBDELrODfhfzOlLntEau56iewM7A5dLbxB8G9o+z7iVXcMR+cazqI/gtzi2yD6eGiE8hbWqYbVZ4bDizXiLXny1p722P8Ng1LJ5f+5aUpEIlSbuuJ3HFodqbeKD8+Z6BiYmu7FNSIE6HLAICvgwF/2yQjj0tGvIcXgtoWCw5pBQQIETM4+V+4fFJGjjRl/YBG9ZjTf2YFkn4T9eW96JJnCbX2BWeJ5GSmonMeQxzC5ynuDirqANU7a93xaNKMDOfY4MhB34vYB+ZuICeM/qvmdjbQSkrQvOgaQc3BVT8ZXVD7jU6AHuKhbCiqDMNI3YOCzBytjaEhLN7vwJEDAbAXgSyOcLM0D4397It7kX5daUmU6+XwF63GpCEKD9jUNnDLL/pKbgV7MFH5UP70scJhI1Cr/MNpEKY8GEX+g8jwesE/Ai95bIWSjDmJ9bLYRFR7lKAC2oJ2t/tFZV2C2nXhvrxdNNSXz4hv6pSiof3YDdv9YSHIGOVOj/RqkS9P51NooRj4xdRxX4BZlZh8TaoDoi2PnOepyXX0/fQN+2NKslyFMi2sWEuu2wJuCDfF06N6Cg2/Pz3RgmpoX4LrCYuJXziLgl/jA5nsn3oVJfkld5QSrInqrnuFU6hy3C198NqrI19jbPFm/LNXlM2VRTN5zMYX4acjMQ3QcO8gatPh+b+YiGaDUQKhy9VdaY7x5bq4W6Pn6YOO3UVkvik9o3txhpiKqObldwc9Lvji8wAEun8kPVthI/5BIHahs73jOGF5fyl6zvJwa1siFl5uTu/CcUj5AtHk1cwD9XDhJL4ghxL0eSySvHsHxeLjRaiqS+AY4o2c+NdUBh77DB0ZEgnUXQK7RtHmAshrE2q7u1US3JGiBxdhntwoIegpJJGx0nUdi/zxA5ZXH2cmnSM1RPHFU8AtSNczbl5A5r7PPXf/E8/PcC1Z2XHE2ypOwacqqoIZIPAOSztChvsDdFfURfM3qiehUYkNpAHY8UFA0ooOe8BRlQEeDZ3Yn7N3g4lAM/93bH6h3FVOEXQjb9ZBj+qPqg06HYeTZHExgJMzy9IJj8m+bP4OWQAEQBAKwwsid5kr663Lb6BAhkG4ZrdtmzVt98SGXe1xMOR2lcXFxlLckof1v50G/+O3SX0vzOVyldaf8j45avhT2PhZGxwlNohZvYszABDQAV5xespFpFwBtgEe8TaSAhaciUMbAMzv/PTT2iJ3FS5TEjkunFtCZUygBt0DhDQMBVgk86844pHem7CDGECsjnq/O1yAet05HyXXsuInHEtm/HOycBLseqRY+SNuKFj/LmyXWLATOYspyFI/bknmGuUQoagHW5VYJ05Kw3hcRZsXL7txCyhh1JxZd7IHyKNaXdZ8/m+LoA164nvuf5bsYKarwepTkanLZtVQmVwjlOGs9wv7mUVAuco5d4PhqcXYnfX2n83Fba2to1H12cTaf/Q3agSS656i6z7ar3uVu246toHowDzgxjR6qSBa483g9zwgKNghj5kEe1MF5x8YGPOnoWrg98FF+Ghj+L3aNvGV1DudOxzSJEIh2Q0UP8xW1L0ItJodf89WdUtlOQQB+LmoR39DofqC6sIZnt+LjoCScc5xzQ9B5UBGtVdkC2ys7EhmZu4wQRLtX7v2uNBWmPq4ut6Mi0QLmSWTMASZefgZMrpochaWoqw+51p9VpvMeIYWwXS2Ehw4AqT1G7vnQG2B8/IOGEaCSnl72Oq+wotX+JHqIjk4+Vk9v6a3dENldwA08mJBMvARDrjIn+1GwPsaJr9Qea+n0oV3IbGhG62xct/E8WRuxSNIVfFhpvnD77Q1PB4z9rA6DXdXeN4SEcUbpxi4hHPYivxCPtsWAI1E46sivQZloiJPExYrb/N0ykPT5RxcH/t9OBmqcO9l5ZenaRlQ6zILZDPPuWK+V1NQTkx8JQ1FRWW02VFcdxt/HMcpR92h/KfyWSXDF5oHBP0g+pLiad4X6+Oxla1C2m/dtGetXQ3BE++suwlbPSztz6vfOtL5EDPPbK8Leo2UoHlqtqi2yvjB3ew5W9kWFUquLv4Rby6hdpE7BJ+q6B7OUY94jsvdfDghd4YQHJ91mcEPzl/TWPvFcvRud0eM9JqIz8kQqPN4CLeX0hfzCJKUHm2DZ3Is0Y2ZMLvnOU8e3hudP0khRCWPjg236uBlWCFemeck6BjDQuv5hbSxKyzUVlx7I6C8PdPUgqMK8QuRvUSD7us+AdYYsaH6XKfdm54jBNvWWFjeulDyTgnoFr9NNyw6hicgmxX+rt2FlOHJAdccbFncAQGIzK0uhJ+Q0lOmPjN86S6pxHSbqvEBuadBOIoE9AR4fWKrK8fig5kKhuTGNzuykSqBC0+APxks4UTp++OE6N/rYHgmwth32CAM2rxQMKBXSMIizcnNQVOIwJq+xABixCgYi3A4lmoltNhgvyrSnftS5OuKQ8jvwADDC2qX6241l72TS3gpaRcu0d3K4m11QxrEv3/tWFXQXfEbfvfJu3ZxCC+PSFRmnJEmukpgWCnEevd2l+nbPUpUn59lenaeMF2BTQADdzHUxrnrVIKv9k9jtJZdattCPUMwLWHg4AhEI+Bcn+Xr2Z97Z7blGFKHX/KLI0P6tjDdy9Z+qZr/aj6GBr9ntPHke8DmcUbAXZXKmdmhxzDPu1V6uGg/PjENA+F5YkB0iI/Ai4Zh6ZX9h5cDsLcRciPaoH918KKIoLXFVQOnJaYJzWszPWqD8vpDmFrWDzbTgMm22YJGWdD2y1VE5IcyCRrQSH354PMdYrkNR1nC6mS4juPJZft2qeGBGyW5bTpX3NLgiY3/0CLlntjUr0mRFZw3FAFHR/vgkHNTDQ1sTo5ehsgR2hkWYWDE2ZU3H8fTZkJkcRLENBmc6NdVdF89eoXvp9iPcpk+xso2zW4yd0yFRrpg0oB9OdejYsRPrG0JJ1gb15CU44qrzyprEl+8C1sTM+dDIl8FvbX1TbpvywNbKTIa/rF2ZjYBJN10aWCqJHgbupc8+UmEu44MidPfI8VfoOcY8oxd6qKXurEdX9a6ugl4VXg2JxLGr/05OzZg+VMXhoNTYD7jsUohvHeTEQHoZbe4WIf2TFQ9rXIZe3Xhr+TvWMZo+oa161f8SOzm/vW6wGuH1wjWPmnmgi05Pt1B5s65lrUtmLtHyVnO6ZQxPcGfGOTWYFsNUAhc/32QW3CItl/FUQi0+lJbMmWswWSj2+jW23njekpxb8cDVRUyFeM8BTFEQTJdIWasCp2yNQKwdXDwsudTMs/uKuyUz8Hj8o4AYDSFuda+IvO/LeVYSk5vBdKcwgGgKp4zv53k2Q9mEt6ZWi9oJQW9iboKtICDrmaS51IUgmhHkVRVqh/bWoPdXNhg6fcqSAF84gJJBTuRBc5np4TYhog8z187nLc7MZdorDOFx93LbFFIk7sBeMeppY8YWUxzCPx2+3AbW9ckPwQBMNDI28Z6ljmgW2Fk/G+p1uLFofqfi78hYOjIBFQzbYH41XXhBcwWfJp1Gkd0p6MWPSloWq78NGj9LQGqm7K6OwX6iEycTK5BGL6I+wXaqjR+iMpW86OKJgcCWwL5MmSvEikuTPRVQzvpVK/WFf2M46CxmdAC+yQ4Eai5pQELsCaC/2XqcS4kWuIpYcU8M+Jx1Ii+gduULdPj+NwTLmtGmxjpr3CSJU5kyTi5oRbtC8xBL3su819RrFIK3ieeU76IMhezrIdnW8VEUy4SDVqzO/etOSCgsacAKwZdAa3IO5QN2/oxm5VPrcMqlq2n+CCzVSAYi+HWJgYTIwNFy59mWITTdrykKsJJD3A7hFCQs35pYsBqPXrD5kWXEqGCCILI5RJOsZ99SnKZk0yA7a8vgDLIl5gSZR6bKkg+BQjJC3znspIycnd9AeQdYppLha3r6OUzlMkMDTZsrXyxwP7/G54fYsQOiWUF/yeTbDY5xXC7yi0xlEEH1VxJOxdJJPjG81vZ6qdFvoSvxg4RepBRXDMXbTTh5Hia9n+P5l+Z/xlMXdPny1xnI7GSACDYnsWVvTF4m4ei62qW/JyflivacpA2Lax16xuY0HbP2msYn37nfk20xXeYlatbEbe5JBL29f0B3Hs5eP+uZPQ8kHzraoFjPGSJRJ7WABgNm4/0EGhUwAmdanfNSS7EOA/S5cjsOMNdPL4VsmsskC5jZq1etIvtEXTK6h4FUZ4KAbGfXdJ6STV4xdXQTS1VZqvB0t1E70BYeoov3sIjp96sA52odbZnIwTC1zq1rYd3y2/h3y67ObvV1z/ZuaOuNXYyL/NsBl+u+IQ9oDtEIi6IyljTR/KSVH+9UApx6otAqsK1dU3Zl4FxX3ZebynwCqll8Z8ysD7vYV9JOpoCWHgG07rQIa0nxvzXJUxb6EBnvSuw3cBEXycvLBi1AwsQhjmfFpZ/cwaWPvHZ+A/x/cFwbpVDnGdybWQiFjtPR1pdHnZmOkkS0YZSoi9GLMmCDTF+BbQGwqZq8LIBQNweZzgBXEYmihZq/jdtUn2uVbIReC9I7YqG7k8JLiyjz84xvAUK6p83GUf+nN3EN3C6Oz3A0VU8sw1aW12HSH/8DIUutE5r4ONEhLhfcCwDSxddtX5s2aCnI9HrNLHBIZs8IgtXbw3t4PHldKJoV91FYiErknhad7YOrVgdL14Nc6HlzPzbGjwtEpcPoKBv2/Zzuwy3AP8oiIbxp1WlXurQx4orf1YfSdY484IiFSI4WEFKvcNNlPKCpLjNkfOt6qG5zvy4vg9nHA6xPN2bD6e41CunFVX/x9neXNm5wzPN1VuSU+lq5wCXg92K5rFirsDQjOJfx5ldj2jhtvV+gnfka4YL6/5GyrhHETg8iFNF7ogXixoPsh154SIuWyoBumjHKS3XPn8wXftFhZTxZfKajzbojkQDcQGK/2yqr31UHuLOW2VMwTeRnTs1g+XYlDdFqKWMxq3Cfo0MGPqhKnxVBHVdqQIPaSZzPnCVD0gy6KN2kr/vcuf06SafghxHrWbQOGq29bKUHzFMj6Ek8AI6kRqNBkDHrCVgmIJc3O6Xjf6/XlW8Tx5N4Y/pnx385WGBl7l1uozU2dY4DU/YX6WbQ8NWUN4Npya8UaBgqZzbf+WEiUpLkrwkix6e1Xqco8gB/+T6vutRASPcgVNorCaXT5l0HsTWeg+bxPCy/96c4ppU/c6YSb0zmqRZzwEj3sVHJLpwnywcVDPt6qCJPROYiC018v2E77eTO/xIIm+Dmz+R1cPkil/8sbukXJNYKOxyFRjTH+9+vxVMzuzjjFhrfyB7eilcFtaWhPs0TVRE5NZdLGH2raGJEbOn1/gavfmN6Tb97uAyI2PT2Y9GiPDOFvnoLgkRDgzb9nLbYv+DRepZ0hKkiR3lyYfAO9apeZ1KYwAvmnEm+c+AjbRHE5+WfguJ0o1oALGQzUOzY3bR9YV7B7kLUXtDrfnw4LbCP2IvwohHFbzFbMBVfvnDoSGk8Am/XAr9+JBYxm4JgBlTNdLWR4Ple/vDAins4Bf2TP1JGxSvoP6ZxczyWH0LJPSGQE9LJ9xb/+aJDzRJ4Pt/53bts/9XPvpd+2tquN1C49SBpIJEslnTXbJ0kuuhXbbzs7V15DBINSPWueCSvIIuDOfKdJPMLiTYEDEYnGFp6hzG3trFaO3/auBJyQGEfeo0vUP+6y3Ymfgq3bA8KXSW6XsMI+QahmMIwgZO70TSIr2S0KeLmSSRneJvg3HNpW7f8uDbnJtj8HiTy2x8oATsqiUqznu5gAqxB7aLGAv48ilvqZwp0fX7QlC3G/uwQOZEfpfQo7UvjW3Ku+K+DPLT4AHxZDu3jZYdSbzyvSyHxcXwV33ki11O40zqRSCdDQS6S3uqQmEAO3eCUPkBejLYHeuFMFUXBkAqISHbnAYJXlM/GjkBfNKLfiqAg2huLap/E48EiwT31BdngQG2GIe7up0z4Xrpuh0sdbANfUHf6kcrSEUZbmG+EEjmlI2aHIjqpbybB1sCly4hzQpovEWr7EneWXurEHSAtvc0yBMF94BPqmL2MsSGTYajOVg8LkHKaBDvpJOE+Z/q7gCjIrAAA", "marine": "data:image/webp;base64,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", "scv": "data:image/webp;base64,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", "firebat": "data:image/webp;base64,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", "tank": "data:image/webp;base64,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", "hatchery": "data:image/webp;base64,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", "pool": "data:image/webp;base64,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", "zergling": "data:image/webp;base64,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", "hydralisk": "data:image/webp;base64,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", "bunker": "data:image/webp;base64,UklGRqANAABXRUJQVlA4WAoAAAAQAAAAVwAASgAAQUxQSDMDAAAB8ERtu2nbtm19f/7zsG3btm3btm3bY8Rs20bItm3bI//5/wYKai0lz9CMRMQEYJghAuve7xyk57uWAzSgl6LArNdw0M4/Lp8RiNI9UWC68/+g5wExk79eOhUQpVuiwDgnfk8aB+9GfnPquIBKhxQY46BPyeQcqhv5/h7jANoVBcbc9UPSnEP3RL6/4+gQ7YIKZNO3SXN20o18ZW1AdFghAGs/TZqzs27kk2sDIQwjKLDsI6Rldjpn8uHFAJWBKTD/7WTO7HzO5C3zAzogxdzn/kXP7KU5eclkiAMJWPlX0thbc36+EmQAinWdib1OtJ01tIrYIVlmz7NxF8Q2qlcxsfcpPwBtETCjO/vv/G1yhDbTs5AztonYjlYC43aIbU5iKkHiSe2OKcUx7Y4txbH/KxTX00pgvB7aItxTintCs4BJf6aXwPnzZAjN5nMvg+fZmilWorGIxpWgzU5kKsUNkCYy8ku0MmS+P0YTwbSJXgbnn9NB6kaIO+bEQqa8YxyhDjiW5eCxCFWC8U76wb0U7j8cNZoIAAnxARb2FgQAETvxDy+J/8kVoZAQ3vHMopo/L0EUGzOzsMZNEUN4y604/uqIijVoLK5xY+jTzOXJ/twomzGzwJlbfeBeIvf3WWwvlfP/blNKyUpjKSVjsQ855bRT7vRcksy7Tjn1lK0BYGP+VZLEdQAgxhFHmOtLd/diuC8cR4wKIOL89DtphbDEeRHw3yjnkH86PRfAM2kzS5XIuHseNcMCN5OW+5Z9761vXhiClss+Rlru27sTo7HEGEJA2PgJ0nKv/uRdYcQm1QEI6z9PmvclG/nQEiG0AxQYaY/XyOR9yEa+uBEgGKwCI+/zMWnd8So38uWNR4QEDFoiMP4xX7DD5qQn8pVtRgMUwxQFJjzrt9wFJ//6ikyJ/PSoMQAVDFki8I79lc2H40ZLNuMBn5HfnDoZEAUdVH2E/7X6Bm715A/k22NinCOPmxRQQSdFJjrnmqX3/4JD/eL4Cdc8bhJEAFBBt8dbq3Lttbb4lf4f57trrb1W9XiolhgDOiyqqqgf8YeqzKfRUEVjQD8lVo4QJ/qx7vk4QqwWDBcAVlA4IEYKAAAwJgCdASpYAEsAPkkejUQioaEV6u3kKASEsYbbmfAERK0yjWaCNAuSepPbH+ZH9hvWU9E3oAf2DqGvQA/W701/2u+C3+w/870ss0d/oHZn3m+LH4Bnj4Z+tPUj7e8Yu8/47ahFvPsbQAfnXCh9mejX/ZeFB6D7Af5c/YD2Ns8L1V7BX61dcr0lP2qaHTpuCQqsM/Jden3jicZ6qw2/20osZf5OEjX+c90GFluTG+mBU0fAylsry6GDvW0edaxG4oZkE3vwOcedwe3+t4e9Ygd1unfFbm6rv59wor35vpSANcvGOnLLpYRfv4n2wrGzpDs7dYwJZbtSibQYdcbmhxvkVIcEEzx/ovTL2LQjNpIILCrIpL97+pzEe5mMWAHTTWeDVLX0M7aOnlmWUsPPlMdu3T2dZRUS1gE8AAD+/6Dgk46dOlG3h2KbhUlHMNBfesYvZwVTdr4X5GKhK3KOwF/mxuapTllphVKTrhfFZ/0U3M1i+mQR3R/gpbKMk4GZlaLar5KkmgN1jZc7sywIzX/jm3QZnzZutqGhfLnNJ8kT7bCOrAi4AuruWc8eXURaJg6CPkJy7QfgS90lXLyW8wU9/qI4xeMIAUW4wdNZm/pE9vGHFpeUmwYCSpgoyAeGHN3w24v58mUAjbZngVuVGAamy0nmiz78lo4S3eP1doy/4+SF0U0iHi7uJq4jFqDQ8dQLWrvwAUVIYoJU4OdLTriBb/rYFx3JXCszSPHSPfCA9q2NdmnbzT4nLquR+BkJ1OzUIATSGfkVbqjVUxggTK+FAldJdt4kNbqt1lloReMTVcHJl6WMjB+pKQQlCljbL1fEi9DNvBDXe1oAQBiVUWJSzH7kWvSEpunowVjQQ0+nF8wSaoUP6AydgNPkDq7mB80Q/wyxnSBqzKZKPa9ZjjwxuxMX/nSj4HoZlBKwMG0CBR8amakE5yWmnq2+HXcPWwP7iYzJqe6A343hx8CEsW+kj7CrQF/do7/3wSqSGEPm1zxTpbc8Y2WCLl86DhXDMfHt1RBgSVZ+wRb95x4lVls6gwSFLbgTc2e3ycpULMkxHLe0erXjtUkqX+rr7h9KhcTQfdHbPGePrt7DTtt0JJa+Z1CJmwQfjcf9D+ainfjWh5TQmlbqm8qwB0dPS8PBNglka6EDOEpWptdT7O59B8caYbaBB+UjCFWL4FQpSgZDVHEyjKMNjg20bIS8FpuSDz+X8NXqUl92SmKBn4BWBCJhljcERj+MVhMJvrfCjau/lqA7/QS7E6XxiMSg/B5WvTd6wxCqeEu2jwFPqmMWE+2zolxRw8a6PbnO1ALcrc0mbBF9GFPfqo+oc2B+KUzyf22IFFjdBRVQGMjtX9owzClx6MLioXtkoObgofO72CfsGivtmWaMSOAnLk68EqP6TVGR66BSjv9KpmBh34JKO5RbHtRZq8qMqkhI6o1LHt9qgIo/HntzqQvI3xS590DoXTLlQC2Y3ws8sjvCZnPzWsorfpycrs6lujsd7i2Exhhaoh2wO1u95A/62ZRyJ+RSOYBYCx/3J/7EqtroKKth0UXZ6vbZfqqmQ49A/VGkxc0DLH/KYmJy7aVInvEcbLqoKKy7XlgkfAnwO+IO20IRmVxv1+1m/XNJYrJ4kI7CRes4yJjfMlHMSIkrhTtWYIPQlI1zhi6L+W4whO4BTdA1eKSQVFWjxTXxzaicAqTvJmjeptp0LTuUFTPDmSfTQJOMyiBudq8sMWb4/ZBv3S2ghGIVxtvbbLptp5QFtO2oU5yrulBPjDbs8konzhgvbaaajxDyeofO9U2o9pSGAmsvzKUavGsLRSOYVTtC/7cO0FLUsr1isW75H2TUZTKmDaKNzw9PjHw5zKUm2K/AP7nWiFU1luK5zA9T8ywV8c/25mnwUMYQ1oW9NPEKC+QhHLntggyrt6piU7lWH52K38nAtG1yzj0RXkzXoKtqrnyWol+fwrGFuMnLMvrQwbiNcVcDAa5oummS9z9yeHcuVrsxkuJl6m3ojEidsusCpXGdMomhhM4ENvd1CD7qBH5fPz1ciEbPhgflRaFfNc1zvJpBzAMpzV2NXo3pKtDDIwC6pUOK6807Pxl43M3QjmJbP+I9HeTgbdJ/iio7Dify3qMwAv6nG0APFQMD7SSL0BneVnrl1BVkd1FQkNGJgy4q1YzsNVuOkaTHkfN0a9qxMvteRbOLnbKEAHxQ7iU6Y3IQUotBy79wXZ6/wE6pSNveYJihkgTnhmyJWsgtfyJhxNTWNPnokIIUHfucfYO/51Z/JOksHzW7schvjayS4cM5NAz+JxbsxUn8zZgL2wvbcewZ9bz/kk+eR9kLPYnFMDeHv3RiDL0PTyOuToY5lShyDl2wu4Eg40buQuCymMmA1za0IH8VzcvlT3Zb6YksMeqU1hdmBmAv20E0l6yKTliFQUYZFzra6MPCPuz8t7ltu1q5uva0/BrHOZrEo2JMZkHgSFI3ac8IERtlbTbkhPLUFv5sdsde16sloPmc3FN1ts5XupdNRjRBYk3r2mRNgnTZ7H28W5tJWwdxqYZ3T6rf+18uysU681XwTYRwSN6l9rSkhuA51m4vZmr7GnMjoL1bHy/zU8dyL+xFBX5OCySE0NqQ4eS/6m4gDx17cAs5WgkrhBbZj8iO6oB/NKyfehOD6qzZa2aChCoYjBnn+6Kx27tXGtqrdvOVI4Q2sep+VCgfvWKYv74ZdwjbYEssQ08QDNmnxdj72OolsJQ3IJq6k4FdRw0YPFsX8J+Gu0TvrO4fPUMKz8OJ9noeVMwqYAeowFN51eIFANX+bhvoMr5xKSXHD8ffTcVTntcOJp8vG94mauOSnKXPOwjQ14Yq4czJ0af6FXWWy5yL5yvpgyq+4bx3/GHpZRquZ5BcToSPmA2m4v8vjkPDqSC2suBaDNDVP9P+9v0PqKf2GBPkYhiFQspR6giDRcnIYxAzmlIQnHkcF1HzA3qW7Aq1aoT9XaLZo6ALWuTpuE+L/y/E/gUNKjG7hDfIlSrIPHwN4cvHqjg+kjlL7uyH1CJr3brAo8qnF5kvhoeLzD9l/yjTrNSJBWpgx1Wez2P4lVdlXjgEBdM4dnKQx3hBsmFCMzqHZ7xztX6XH8aoGGIWFJm7v0a2+oMp/iHfIDob3Ulo/TbIClHlgPicuc2vnya1F+qIhzpK1wWXHhMBdg9JW30BNIl2yWEMDW32eCGzOQ/Pt8fvP7LFYfQatWufjyZbZoWX3qXFTYbJ1bY3KIHyFD9gtmfI+gvpqS30nh8YF1kvBp2u0co1C4M1tzPzmTKFa0ibpfsg39aCD3gZYDhko8yKji3JEu7XTCr/+M7Wt82PZS8xSQuZk81Mdnk/FImu24XlXOmPJ9jl734mADs0iEMgaGS1s9NHepOkCTHeqLjfV701njC6D5L8HoppipCdANqa2cEuvfLzvlQKhACnw2R5zKBDCtSlfLP5LOkR3gPrxo2nDsd3TwPT7/QPHzNPIS73plQXvdAhSl6+jqAAAA==", "refinery": "data:image/webp;base64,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", "tank_siege": "data:image/webp;base64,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", "ultralisk": "data:image/webp;base64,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", "mineral": "data:image/webp;base64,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", "terrain_tile": "data:image/webp;base64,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", "port_marine": "data:image/webp;base64,UklGRuwJAABXRUJQVlA4IOAJAABQIwCdASpgAGAAPl0mjkUjoiEZWw6oOAXEspOAChqYiI/vF6bdvxzxGnASm3Sj5Ifnmfji367tSPu7xi77eAW7LtEe9HgW6qHgjXXaA/6K9GbQ19Zewf+vCYbXLpV9zY92DNrIsUvlQLEExCI5Dt3ndNNnKxLOeBFcUbvsgk2XaN12iyhJCpjXepsgX9Uaf8QBmKMS3tJgvXLC5yjR93RXg5Q0HY0yAdHx6YBnsdkvV9djgdKD2ImAGmK3Mum96TbAfyBSAEzfk3lq7emKWQEs7iaBrj6vJmnIfRYdXlA6hEJnAIMiZ/V7kaAwqE5nXCf1F2B4km543hJspopfBvDKdd/Q0IxfzwuqfkTaXzRoUMpKd+p4uILkv2Nx8i7Bck0RFAAA/v8OHBPkbqldCcrWtytY5EBX43C+pdZ59cy2GfWTN+Ftu+JYva18VA9UCaBtqoL2hk8fAH2qzrurU291FXnqIGaZ/bJ0fOB03HcZvLQfHsCTr8JGv7AKHWGX634n7/UatjtX/MkntDOUMqn7m8+pIULtrHyS6BTchuBe4ZOx806rsgn3gLdb/Mwmr5FAp4vasD7wkFX9YNGhfzYUzMNmwVSV/bBlZrVCpdqourkeRqP+0QkN+0We8ZNtYJJkn/a6W8G9baIMSwnU1qRFOhq7MoVjhNzIKnnMPa922DeaBeo3kBaWeWBDSQlfH1mngbMfuPaYM3Zi45qzy7rAPNyWpfTZpsBCOIiB8gUCbfExS+jNakEa10LV4Z9fEF4JzxOj1lIVJ8P1F/YnJWvZIm7gJG+yYsTp1T17hoqZ+LpRQXNZVxE+O/7lNpJ15RcURF+8awuNNuOQCEDuTqoB7W4GmpQYUFu1CYwtr/Kek5H3IQ4oIwQiNuebh1Ns9VEmEfrJ3M8/g90Ys2AncRGWeIqKU6rqp3bP3RScdV7xlEJKRfrrJwzFCI0CACLPt38Hj4ODt2x1bcruGj38+FxnCXcQIFvGJvC9686oK/jyDedl+tHN2yzhfQH7UIZLi+3g3eIzwyfCObgh5nACO+ZNyYNVhNXlg1ICLssdHwebMN+trxyaAHbBzLY6E/ijmCsopxrMMJgWUF5m4TeXpHDMcL9AVpJP4GsKk9aP0fBH4xrdvVpY54SlaeKDryVXc7Bh+dWIAZ7xzHWmLljQCw9iZptMpb4aUxMzBZYRLQ9nAWV+2flLPXVNFO6ieYBceyDXNKxjI24m73ScGScbjfdhCYziypvYcIHSTp9XCu6llqSn2b3z/7zSt+TlLmeEXwokZvRdfoe33BPLj8KnwmLt5WXS3UwlHbewGEezOPsgYII5KFbz2Vn5eckEcCI+oyIUYATMZd+aEtouV+7ZLjnFs6DSo10MCxXVvhCeAcp82M2tL0rtZWFHGSaSJaPTl51aIM3Qgg145zVjikI92T6MslyHnh4/kI9hTnDljebaTr7ilZEkOIIGE5fGZYjOFV2VpwgJwziec6R927JwCayLgqvzI5xW4O2ltnaK5YOKlmLHMwqjP4PLeIbRy3W07dhOV2aIQIesH1HeUtDWzYVEM+ZLIkVWaii+OIoQdCJxVPsPwJ29uT/053H7q8+YTvMm6g6b/94og34mrj4TCuvofe7N3yBbcKEmKTOl5MJz2mZaYXU3z6HoeQaNmIGKCszwAQmFn4/gCJSSyYqQmHPKtnmGheJGWiYZJF7FcLIqb+Gaqn9ohp6aQgreVQM2bopT5u1auQbUAdFqSiEKEYjbqbp/0NdM8fFGoyX+/bMH3gMvAHbiegEZ4TBifQ8RLiqUnBWd7BwGItfhObw7dMBv3GSdNfHZvcOsLhAmLfYX8AEZ0zn4NtcPCZhq6d3odxWhC8OnVLCSn+Azmh4IQsJj7mNxAGhEtJs+auoJhuDj+wWWwHW964vrA4cwl6NI6YSrmrFGzZhF/JpcG6nsDwceOV97Ho42rPuKWW5osdqmJWiWwUgbtYZUvgY0RtCZzAfCm5ooZPkXdGqF57e6rDY7lIqY0KV5YjZMh/8MfYXCeCNN2KkH0O02/l8vO050fIbrtP7AQXksU9ErnSBXiuho+Z4QiaPqFKqLJHGZ3t/FGPDYbBZiTyzqPS1dgpDn0ChcjJ0Nl1OPaFGUSUIpkywakaAihEMWFe40oBStSflkhUvGi/eQ/eeLLFe7mPqWf9ptnw+1scBPpwnqN7YBQY6vQXyQb0bJOg9iSo0s0I3Sim0PJrFchu5dbXwRnhcgE6QS2vxDpL+anABxhu/nY1GsYtcCExR+UaE5GgpvkmZsG7yALiulSB6g1CCt7qKhMnXEcOcks0i2pjc2KL99mLIodGlKdiSj1b1Py3QPEJu50X9FUsmbG3itvLBJuv6i0vRLashiB0uvkKljlWpTJ703EjHlTQSF+LHj341hKreSSPc8e+cgmnjyole0PZfv/OJxwEp+nt8+iOwOt9+FvgBMy62ztzWVozOxgbLfFiMSadZ5udaYh99uemJl8JWCBd3MVcxDC6A5eCvZIHF2QuzmNQjSYsLwpQQPJy0/OyE7rSollJoWyyYWbL+uaBwPdZr3HXAkHzXO6VOKhnwyjoznPNcNHL4ZKXb5II/PnoNHvNVhqGN27iPu+mLicXmlspDwfydJPW7D9z6gcSqPA1D0vClBc6C+TMPKpTEfbxJgyZyw5n524BJdIKfJr9mjZ/1pxnWn8yVK51yRxiHOpYE+9QK4wawBf9+XQzwdFFDi3/pWuPCAGwUqpijf7o9BPnBcBCT3JKF3Xoz2RXczh69CRqtZxYu2/8M8gGUv6lKLb7O8x70YZ0p4zyM7yE1wILOPLU9QQNcycyiZm0MIvdGmcfNrfo9mwtfbbnIdZ1eso9PZGPk6ox5HDmxNHNYEI1xhDL300cZXkWh9do1UJ+yLDh/zaYr8pVIL48+5pWNgIJGbXUmqyQSm/yAqEqg6CseqX1cdQnPIeiDCWIBvEixBEbaHubRONrUr5munUKUQieEzguKVOmTK8LegeCiclfO6/FWrdYxddES8k12qRdVPVVwOkcdMbDaM/+DL2LS6IuxG1iS9zamfkcZ2YIzLAvo/C/eroN+VtIkcl9lGEZKmiBOFuhEMwgq2p3LHdOeHXY6asybYIhJlt/n0blRjqdESuoAwdwiY9hGUWzreGIxdcr9832Ci2NPyklYhyikhX3ER8Hvybcp4S4v536Y12bns2nZP/0cElenLCkt48lsWFn3FHmr761cklDTVDBimNC7xbtp/eCvyp8Sz6qBBifsMYVZ4Sl9nXraNAXS/bQLLKhBO1ijQi1Sz9vSeLWiJBlFh98rMQffEh6tsvvpsliUmhGRtSe58KuEYvN6BRyC4oyPuU/laKKIqY1IhYgAAAA==", "port_adj": "data:image/webp;base64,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", "hydraden": "data:image/webp;base64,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", "sunken": "data:image/webp;base64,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", "drone": "data:image/webp;base64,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", "geyser": "data:image/webp;base64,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", "medic": "data:image/webp;base64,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", "starport": "data:image/webp;base64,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", "battlecruiser": "data:image/webp;base64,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", "port_zerg": "data:image/webp;base64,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", "ghost": "data:image/webp;base64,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", "turret": "data:image/webp;base64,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", "mutalisk": "data:image/webp;base64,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", "overlord": "data:image/webp;base64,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", "nexus": "data:image/webp;base64,UklGRnQgAABXRUJQVlA4WAoAAAAQAAAAjQAAcAAAQUxQSAMHAAABsIZtmyFJ1vtFRHWvbdu2bdu2bdu2bdu2bds6Z9gd3/e9P7qmuisro39HxASgFgPm+uo8RAwSRbo+JY9HGiREPMKcuRvSoCBhP2Z6Hr4C4iAgYi3NThq/GzdK8YJM/z8aSWZegVgwiX2S3MReNs1cHhGAhBJFQABB+sl9VGcgAQKEUBoRjL4YIFFWysbmzl/HEBFMtBAQyyLAHt/w+iAJNzGPgsot0CWz/sB750coiYTxHiUzt0SY/g/3Vp6MXTiVPRxxIEJBIq5kr5kuA+zHzFZ9GmBXy+pcH7EYQWbK2Z0+DeRR11aMWwq2Zma2Z1IoRsR5VCrf6o5TD3VvRfki4mJmzsz1JBUiyJxmZOb5wA7MbNVtyPRofE6j8g1IIRJOZyaVa0+60Ye0lmi8e0ncyEy34fMiFiGEWf80J6m3/s7+O/ngnTRS+YyUIeESZjZX6xfV2dTN50QsQJBZ/1Nvos4BVetD9cdDCSJuZGYljfMg1l6QyXvcq6G8L4Tai7iKymq6c2bEmgsy2VD3ilD9xtpr4HoqK2tcTlKtRSyQ3Svk7wCxviRiy/+5s8Km90+PVDMhpdAkCC4gnZV2/rQ4UrOQUui8GAEgJEFEupnqrHgmt0IUhCQAkEJnBQFmOXibWQA0MP4rzKy+GY+AAMDM++4xHRClgwRY+ZbhZL5/+6mw+AfM7EQ3XpYacxz4fA/5vyPmQAeLzPIEyawkh9z0NzM705UffqAkcyZ7jh0vSKc08BazOumqJI0daySzOunZeC1Sh0Qs0JudzV2dHWzmbK76NSAdEbDYT26sXeN9YwfpAJGx/qaxhjMvQuyAhM3Yyzo2+31MkepFeYq5lqhcB7FyUWbrNdaz+RejiVQt4DpqTVG5pMSKBZlymHt9PQapWMKpzKxty8sgVkpktK/d6kt5R8UiTqeyvt2HTSFSJeArWo0x81CkCkVZKRvr3PzriYNURrrwILXWmLkvuisiUbDCSGO9m300BmKsQgAae/1DrzkaX14RkPZFNLZ7n3TWvpGPrYAobQqY4wNSnQU0J69Fm0NY8HNmYyFVedFEQdoR8Th7WNAeHoLUlnA3tSTKnaUtDUw9hF4O4x1AaEPEHI9lZznd/zh+fIQBi9h5CIv7wSQIAxRlzl7m0vTwg4ljGBCJeIWZxe3hhWgMSMTpzCxw7l0CcQAilmb2Eik/7o7SL0nxFSqLnHkGYr8SDmZmodWWQOxHxOwj1IvFN5FaSzL6G1QWW3k0GnFUUZAuYmbBjbsDUZpEYJWPqCy5G+9dHBAAEeu+SRoLb+y5bDoERGzgNGPx1fnNRAiY4l/PHAx6D59ppMbDzBwkGp/GWcwcNBpXcuUg0obSBxN05SBTbfCgtvXrZPbBgSmJ7p3fJXUQ4Eo+tGECJjj9Nw4K394aABIw/rH/My+b2697jIYQAUgCfqSVTfkUkNBUZLKsfTxnK41n65Otd0qRUYQx3iDVlCS9LE7STI18dDTBKAVjHfQdSV5w5BfeWxDv5U/7vkiST2wc0M9xt/7kjkWAZUnLWgbL5G/TIa79+quboL+S0Dc1sNjdLOfIc6ZGA31DlNYASQgREGC1fe7xAvjId09ZEAiQCIkY+BCAeWi15/6/KYEoqGB3Op+59qhcr9GFKorI17QC+EuIUoWA86ksoPIixApEbEdlEZVLI7Yv4C0tRNazkKrwPnuK4CN5XiVk69/oJSDfX0BC+yCY5Ar32nP7fa8uCKrYhaOotWf+/SxooIoB51JZ/86hSyJWIGJbKgfctHpqA0XlD7NLaF/AF+zRVrwVU9KsWuqkWgtuLbiO5GVI7Ys44DvStJk61ZqZkp88S2qVnHzhQ1K9mZFqzTLJj5YOoX0ARtvgNlKNNCd/I7OTlsl3dxwDaz3NXBnPfHxpjLb9G2R20pT8ijQjjRx2/krjQlDFAGCDR8hs5DMrTrD/N2RW8st9xgACus+iqlfBsnMrQIDuff4jcybfXH60Hd8hLTNfMy+AgGpKjMBGn5CvLg8A4144hPx677GBJGig+0WS7u0yJ3kaYoQkYJqj/iR/2LcBAJt9RL61KJCioLoxYqztV25AoiRgxh03HwNIAgACWfS831nBzy9eBAF9JQJT77jlOECUCHStvKEgBVQ8AkAEAIkAkATNBcDYG/xh3g7z5xfpBiJGKQkAIvpGAAiovqQoaB5SErQaA/A+rR3KB4AQ0GpISdBcYhLUa5DZVdnX++d9POssCChmwKykGpXM3porVV2NI4qC0FjnWfYdQWormRzCvrfODEFht32/57FlZ7x8OF2beCb/OGKarR4a8eiKgKCsUZCmA4DZLiPNSSP11OkBYBogBBQ3AhJDBFZ8lH2HXL84kCQGSESJJQBASMCeP2nvrfMAMQBAQAcDAFZQOCBKGQAAEE0AnQEqjgBxAD5JHIpEIqGhGj4VFCgEhLYEOADKS4rEx835mNX/wXjz6VOlPJA598+3+X9TX6V9gL9g/1t81X3HfuF6gP2g9WH/Vf8v/Ze6P+x+oR/Yf8T62vqKfup7An67+nP+6/wbf2L/k/vF7Sv/79gD0AOEw/nf4NeCH908C/xn5h/Hf2/9w/Vzw59Hv+L/evUv+R/d39d/bvQf/c+BfwW1Avy/+hf6/0L/nuwg1//J+gF7N/Zf+T/gvGU/y/QT9B/tP/N9wD+e/0j/f+p/+o8Bv7Z/p/YB/nn9v/7vstfzP/k/zf5u+zv9A/xX/g/z/wC/y/+tf83/Df5n9oPnU9nX7i+0L+zLhEFNwyHCId2lAr7/wbf0EhT26pwOdPJ3e0yzQ9JIV+5xN/4qDfmuvRV2Dv4vnQAKo60PJWj2BnRW4nLY22YFVM62NJRbq5nGLU5ioT5jKIoBQlzExSVM6GZaIJOCkyWh1f9f9U4lct2e3m2GyJmP7RSj5nviR1KRSulW56u7JzB+ghoTV3MGPskeQic/mQ5pGTFA1D0iebRw4yrEe5179wM1Fv/e7rWsITHxHkqusn1IVycLMJ6lxWEsZ7WLvCBnf6fmzgElz8rEZcuwkUGf//yerjXHDUMd+BMBm90ZogJ351hIvGk5HQUaBU/q7bbzSiGC6fP35oKRqy8iEVn6riG7IVrCB6ZpZb5qUbVMiaahzEtJ5ACkW7Lt9quYPzbPWnrA2n1dK6OW0vG0catv/qJm8UA+PnZ+BXtLe/c/7SLVM/9vlg5zthC4vqr7AG+D80Xk09mn4sJWNPbLEu9VkhO5ykEpOAD+8caalVb8B2xbRu/IX1LRWC7WiwkCjq/Z8j+/ufqpn+Tb89sSdXmefc8/Eve67sIg3xzREfT12ApXD5upS9QP1YXRxhUZjv3jrWw+J35E1Djz4LXY9U+pSFQW0T1p21ZALGOpH9/ZIF3nHrMQ7GoIOvwfJ0+J0GuVgK7QaGup4X1EjWpd+G/j+TSs2j+GmdBmuXxjjS5yIzTGZFQxgWekrdP+TN2dni8lk3xN2xqjpVviRWDhsMhgTCJwkPSrZTnk+dRAhfnaZsoVD5D0qLy9jXj1u3Q2MukZsXqQDIfgrWAIDfGgKCJaKxmR+fg9xEL867uKkerwvQzimVtB7Q4/9mLCqVMTXLLae+ikeryDi9LL8i5+kV+UTNwoSCTbf1cRCUGXGSqbcGXwvq2G3pMXqg2Dp464ZqMz3NfLaDjCJp5H6DxKvABu2Tw+yMrOceDUQIhHs3+oaopWt+3h0FCKafzxTSp3yqy0TXy0XC0gAFmptUB1K4gAf6iPjYuSX3t/N7HO92nPRSH/SvJVIXl++wzzAy3gR5dXd7CuDybBziJoGSpLXhPYC0qa5l1p4a2gd4DhTFhlRrEB/jf98RwWBLOuu38RujHfMPMrJ6juCQ2Un+wFWMaLz5PnvLWrxNnbJyH6pfaZaAOkCDHoCY9jqN+k+fAIFY+NKnkfi/NQggmowyucfzCbH6dSNLwo4vTi7O2AshD32ffWPXVRUAivqE3P4mH5ovetV4E3LzD5O+2KZrjdTCTXCT3mC8SkJ6tvvPJDlF14TnDRzqWufgVqBbjK9d2P/5NiJuLA/y/IUEMxIUdYrvwDFPvm0kFrSOAr/HWXzOKbCyVeNc5bpgxKGtFnrZT0RTjKUduWBEv/gdzAV/3PN9J3DlsHfSUHDQKspSw+fAmcSg1oNGaBlMLg1K5j5BILqfIkMPvMiBOjlzVGMlXWQxpVFmyM32H6kVZxc8kiVW7yPmg3xLFcGkHGjNSzLJepEEATvv7/8tzVeXg/q+9DW1+UGxyc/Vf8PCRrGuiL+/Gq8T+MdQ2oOuJU78Vd9tbyj7O62r/7zKnn+/omPm/rxLVX32qAsLbgXWhUE+4aE0leEBhCU1eytYpUdBXflKAPTA9ovShDB2f5xZ6Os1AciD2iu5bk/OvPV/Rkt9ZQ6u47gibQUjarTxXdwr+wvPrMiJCYDyfCEhcghoUP+a0cbkztyAGCYAChwX16F7cyXxd8LnCdGMo/3xIHD5KKeuR+6iXIj5xxZ1kgyUQhdpPkpOdmNbE4p0RLLFE8jSRHi9gfBl5HtdhGo42DuOknQHocO2g6fz4/ANVktDHMPBFk//pJyhDkksSp9V2v6LEKgoI0Hjf+x/1f/RnENAx7Gn4qr4guDv+BhB2H6rupny6iTbKdWiSExoa9p2xMaSppufiHlkdxceE/m+HWD3hEAxh2jJKOEdaiGP3msdR98bHh/wYhji77LY4B1586IyXLRv3r/Xnqk5P9IIQ++UpwJhUOGcKBFRtL8g8VMAmKq5qiTlW4i02aYnCC3+Wl6A411T779Hx2lcK+RNwfKlouUA6ecd+ba3A12p/bseH59BjqFqKfdskSN/Rh6hJhueOwibzE/vVjTZeuVWXS2XjQLW3ftAZviRf04S3KgXDDNOZBr6Jhomy1jAMUbakDQjEd6+b8VL2y+3pTQep8hceQYVeOrFZx03ZxAGpVRpM+Uoq7zBSzRllNsuFcCuHEuXTyHIER95LD6pDIVPtUw9KqqMD1Nq03m5XJpGiT9k/wdDvg553bf7jGXWhDezQTZ/6TcDgc7Ej7cQEVb0We814k15IMmOnhsmCZ7klOw7I6Uy4l0ZS2223czwSU55txRSviqGCEPopC3O8ejY+H3cvcqQZRXRzx3WLtClcp0U7TTJKlaAwTzMjMHKtZRgv7KYY/iYUHuINaQdccbMfNqazgxwjFS6Z6Pd2hQUOvwSFwRYuq2rq8k9h0iJO4p1L+5R9zpLyW9OgERGgEh/svLoBttgumT5+aUm90OKGKTaE2pKHG9r66MRSVCiUNHllhHKEPLWNgmZWnriOsj7mLY/ouUu7sOon+CBEsGt4j56DdbWecyQZ+XF/Y5iysRxQ7XfeQlA4eX82oREfoE6yhF4dh0TqWERuytJh7mL5N0h4hfg/f6WUoVK7VTiC5Rhdj6MOktxLWGzQPeO8D85K124exWYuVeLrjeydfBatwXAP7IF6oe5LRyRhti4K1cGObCB2dB3E7tXlt9PwGGR1ozzW7uDziom/ksBtItBu+N6kkrhAyGKb/PF7uDbktDfD1b17QitPax2VJyu98GDWqX9fS5AN8coYHs2hGuEIbxjj3Q/Pon8pML9i4LAVlz2OwQfJbK8/gOx0eZ5KGiPvNcMeZakiMwoy2JiTsLZsHxCjSEx0+PqJvMPrZQL/0jl3h0Z0m8/dVLiKoNSnesmYNny4vNFvj4HWoNCQTODlWH3Cmr5TyqrugMHZ/VcJvlg8YNyAyJkFuRwoaGAj8aj1An3PvCa1zPNt5HvhdfCjtdbd+j/6APWXQ9KvZ+eLJ7l9xIN1kl6Cvxr1k/7e3iGR/+B++r5SsROcx4YHvufqOLE4XeTbjge3h7O2fpFRPZSZ5eBkqOlXvV4RsP5ammVIdXxJ78kWAvdRZQOW0Cli65aUKMGo/rtjDLDKnnceDhSEe12Z8/uf9R6hkp4jWl53nMnn0hICHqGP2kr5Y/vRdHpXDLYDpa/auni88WeIPJ1SlymnY4mPyzNcfYN0nLSY5JMTrtPIEv6/vPgV5C0GtrJCuHnsGy0N+mX2dF6Wek28UMuyHTohLTwDh1OcNLiSdGvhHPrj7fa1r3Br7jyXJ9GGQwPH6vluAildRU1Ox2YtjY4N/fjYqMcpjT+kMLEMyxqzqud8s5SUWJg0/VVK/Ak92BcA1C3kP/RpG5LgXNdlplDr93M7YasLJflNmY7rVJuF6gsH1h2F//0WmsyQtjIW2nFCAh2T711AFrM61PiJld9HP+XDqcDrn7uTlZKTMjlaWPGu+fw1gLtcQKi4pbS5J14PUmK2bgqLnj00aCDf9rlSdzAXhavx9O6XiRsoi+rfJqD+yYyr37J8guB9MNXqAl918LWN60KNZjviMn6pcqhRhuw1y8RjokBDQxHFcmQotdrBGUcVBLFPc3cUeXBOSJBcgd0bTF6om1wmk1qXDcSZsYpHz8gxaNBYREKEPM4QzJHwtx+sBBCxiKjGrMkeT/ccVEevbU+Xpy1b4Epz7tHmEUmdRrPwXbb9c1ZmrKqZQthRWn7265X093KhyJkYTk8QHSg9weRufxoi8gkR0PafjLBc++sSbLcdS75WbNYJ5MKdLbf2/vXonAzXz/AKF+fc+j6CN8LODYLEp0i3PJHxx0eSGcwAwfE6MWXHjXEZbZy2FuHVLbK+EuwxxMNK3QynALQ/qqXjrd3HXKTc+D4Ezy9CTCjwyCjl9w5SNsXZdL9+p3p6VWPoqrUYKJZw9H6xCaC2vkh+s/i/sZ2xwHTV9a2g8CDL/3KmWIO71QC73ICZxUNl2SRXEJ+jMDx1kcV0nK+jE8vlJRby/07Seuc+AYKijGP8I9xLGqW+fcn174vzSMKNpYbtFiwZhuywx/ZcARchS0udjkB8JdY/DoCwz6dcFGu60wci3T2U/klrkQ3cU18Rt5a9HPaovhRlMxsnb5kjTUajYFEQalPWT80QQl6nhRX5pnJvygNcfJ1+n2qq3/FD0n6qHOFNd8Uib6kIAEUyZ7joaCoHiVVbpvnAY061VQezoyRRbuzuJxdHtRM7vi1cW5l4NYQt8a/Oe5UIu/03+qJ9B5SPca8Y8hkg1u3RCJf1xX7WKQeHMRIYaLmTETYWDZIBjYGYwjmWB2Wl6yLKcYrr/Jl9neVfPRAUZiSkXp2WX6eSqr53NHEc53tnjl36i0mxYWk2dzax+SCebhPsJBoQVcB2G6gWllJPQCnfpr6NUvHWXBkEltHZBKIPVeiLvkxH8MftLJVGbX3coCf+i3wOJBE/hhMVP7+Zmpbm3dXS7Di2atjidheLvV+UcV9m52LN3jzsoggJw9HhXIeoX8YtJEO4cuU2X1ETrwN/qae8lNlbZ49JJ0gpBIzNWoCzH24/cUHlWkPWGSURJMD+klm9W+qLPlWkt+Kr+kpCuJxzwe7pPtGlCE6zxTBhWXANGBroK4yqrTC1J7hm1PkboOct4mqIKU/Ah6Kfq802MhA+Oj498FJw/cbuZDFJCNCzMvCtdhgL7+9vQAcWwYzuVZzKdm9QJziXNjaLWEATdJxb7P9PnxOPO2ZlcJ20mVjAoXHi2h21iFSiG759eFjtJUGa5YDJa1G9tXdvvbsNbVQMuEquytyHHbbKXTDTSMF8FGfc7tHmc119HcuDAzTd18lKZTwOjaJklack+osmvKUAu7yARk1eNgPJXzrkF5zBdTGZ3kT07tckT4+HuGCGDtxYw2foYc3gqzPPRCOeeE4a8p0tuzTHlZMb/Hwmipny4Eo4DefTRpUw+lM3/QmXxPv9RYAaHGbdNR7HvBnLgjNAMucHoEJNoCQEnZ1iwhuV/nJlgs4leB/LaEcpSPdRsg9nnVlUt5YvGz7VQ3nW4YFuKa/39VjWuDj+U7cNzoIMgkQD0p1uJArs00wsBSk1ANO8YSMgjgKXYAXGy+Nid/B+5V5EEzv98Gl5n3dIVmNfUX636vS3Rp0RDrvtf+4/XmO9v1lbqEOzCOeb8wjm6bxhwfDVMOU0NvDu0mgCTzJAWKZK7wD2zz/8GuwwGvkHj0r5qatePUbAOba/zC/nC6luY4WvT1x7VSa9vBaaK9cjtClw8cteed0BNEwZP7FZnpmkqffzPbKyzRaQcyI0m982QTvs1O7ZdgV3VY58/vmCnX7Lgc4K7F6O58NvzenNahfT3f9Wy5/U9Rv1xiL0Z9pJhxd5670r1hb5y1Rkib9cfFUBa2lHcWJPav4xPGLeiZ3wtsZlu7gwcKgrc+FX7nEkf7ELBnHl4n8GH36Uotvso72/nlz+V35k9SzsMulItOBAH3CGW/22LZUGYdt7gHXcnKop3bJbb8QwUjQXhfrJmesPUijqSgmrt9vK8PMB/MWDsrpuwC8dt4P6MGvOncWsmOvESm0rXGD1K1Ua/9mGsHCe4i19hbv1unQUggfrjVoybbEj00WxpFOLqWGkO1LuxWyJM+5q8+O1fMqk5BzFdjAtDs71PkgY/MlbhceFEmNLmAQ/Cww1eEFwFw6RBxfamfRqqz2opynVSY9ASQz7c2ajz32hfd1x6M4PLnbiDJ9ThKBWjOcORORax/b+jvcQDKxGwyvzTsy33fjFllrqEWQA0fWlIo7e7mIRfuomPXqdSzTUSmQxDtNcrBFA0bH195T0K0LCdgkraSALdNqa4zS/P6pt6di5S8a++4PjwjuExWgOLstPasyl9KV/m6e40HaHbsrGN7Z/krb5UbZNPUQmygyrLkM06kagfkwKiK+C1jac9rdC8y7rjaSN9QW9plCf7elfCOtiwLIlRTQe5s3nGS3VkAwl0zWyQe2x3jW9rQy0xdqHb+cONiDE5VjOjGYkfVi9mTi5sjuwK5mMjD5YWMW+ahkiPNNRF5a9XYqThV79a3J3XCC3tN6M1APlKD5il6e9g9KuMoicsDAuTKb3gfncDdWXEzD9NpeFfSyj4ANdQDkldDlwb430N5/F/7q1LMytdKRBSFzecWgqbPecYpRdlqzjpwFf/W2yT3MfbUz7+wk/3dvm2qYMUk6+u8CQv6EzAr5nphzAOEjAnez/Xe80Z9uFZAopfZVmOEWL6awnjRyevPAGncAFb5nFxfhOJ5S9mk9wFIOIgbIaYfshUm9tRazOsnmbS0gITixnMyms9zY8E1L/1YWnMbS/wcCIWLULpPX3PNLPwzwWAWKn9Cvhk45PYnN7H3sxx5p7ce8kHhe+0dtc13YstqDXktufzSe/ZxMedvN8VQzpCKohT0DyJpe+YoeEwhpa1/k3wLlyQke0f88LJb6iLWx7G1EcAZXg8U1rnzaHjPDjb21GBFWyUcZJiV40TwJylUu1WMOSlKYO6niu/L4IX9aJOZBpiRKgzXWXe6ByyRnVMEY5J1AQO3426QLooiY3PHSH8D/5eQdrxu9/PxHq2BwX5rvmWUzCi4LEVzakdF93Ohc3n9dRTjU6M5hAiw2QXiaMxeTkZH/VbusyBqeZVui93xtERiaC11E2q1r1+ULiJ9F2igZeYOoPEttc2IPQozOvv1CLvxD+TKjHVRSXAxohUJx9OXxxHib1ISaRVF5SMkGharX1DGggfVB8bTeTfCmHHQcb8M57EVR63hU4Bz+8xZcxFyYqSvKPVcmlPYRONWY1jgyf/XlPuRPNEJzIWJUXbWQTxofxyscdvWvQe4p7b1xF7+EK8m4E/2du/KBXIwzN/IXnJ0OUcwvVnyFj8Xga5iu9oeAHRyiZwzMVO/Mzj9bPK05Gd6ttFduV075jbq9yKOIGHnG8vRQ8K0TgGoS/lQAdnQbiELQGF7ob0KDpYASxgCqPqJlqFiz7BqYanv7KC7tZD4rvQs4V9v8SdJznF9EN1Kp0lQXTJgXs87I3DCup6L31SAaatfxWpQMYcw3pkQe6YxgADEgxUX/PCUOv8fwEMC/otphko0Jbx3Y8oDpdu/p83NiMamkgU2bYrod4aNmZyS8Xcl8EsXMmW6o5IEg3KC9O8PFBe2vZ/LqSIuA8dGEyrFNR3N4zL6u1S4t4u4fzIR9IPnN2FY7K6L43NC1VD4ZgBkBUvwEhwb45xPgIXUk2V/sQw+DgtZMfLMVKuzgaqGKsWOkZ3s6nQUfo35i5+1REG7mW3HxwJi4taf1yGW7MA2VUd7cNjmi8cIS2FGhU0ohLmp/0SIS7H6h+blMKiqbjTFJjFD/ZRl0ZmEqDqilU+CybosohTmH6GXj+p1e5mHBFrcom+A+yGAt9P210x7K7jG+FvizDPv2AF0nwwnv6VTyFJ4G2dI11I1DhbdUiX2uax7XlDrscCtbgWLMOKIRXs65ZG/klJpnfYVTIunkwYycHrVGmLPGTyUaE3HxWevknZmJxJuk/neuHIxdpljBZTvb7OxVU4hGWaHjhz7AMHqXPtG1U4G5f0hrwYt8HgbM632PpOGZVxLwh/sjnsaMkh4+TMuG0/maW5rdX8a/+SP5HyGSJq8giDV+eLCppluy+NhoU1G9LsKaZIQ59xvTvIMbc4cn9fZ8pINej9uA14hP6ePHbOJrAlfbETARNEc9loxFi9cmtQqkWja2jokNgpN0NMpphnecBokcGGKabOBSLIWGyQvdoAyEP3yZMJ5tLmYG8hH5aqBTjR1thHvRc/dwcRt5ztauU2teh+DspuWjP9RYAkgrMfXbGZ7cLl8YYiRWyqEk8+qo+xzKoN3Y1eKx72hHEzDxmV5H4fsafjJuDY0oMFdLa5m+w3VfkZ4l/3L8N0mz9JjrZZSPZUQQr7YIFFVuOShbh3cth+k5+7VFw0Eh/DS1KgMXLxNkQaRLnAvRI8+hi+Gip0QewKHyZlMBDZu727DQjGDbnbBN8/uGwQqAtyKdLBUgTXSe9m5RWvBpxA2o2AahD5SL1oEXylSWN6BtpTwXbUFYw3dujhlXhlSikT/wG8XsJS2s/smrvscqgAAAA9lx7Bf4MAuCg8XileS+FKHgN5a1L42F5ee0foJc5Z3giy3UggAbU64oywwNGcA24gr0MmhNFe1eux73gJ0TQ9uRACv/+rKmZ8+fLy3YXfwFXlSHLMeKUaFjXqQAAAAAAA", "pylon": "data:image/webp;base64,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", "gateway": "data:image/webp;base64,UklGRrogAABXRUJQVlA4WAoAAAAQAAAAeQAAawAAQUxQSMwIAAABsIb/nyFJ0u8fEdU9XozWtm3btq2etW3btm3be3fLmbVtDW67u+If/9+Lysyq6o59HxETgHY6TH0b94LHv69gyrfJDyH/PuIH/Zc9fPffKOAA1hPfa5tIfpyb/me1PuAAl52A4xnZPkHNIbcio79P1j6HXb/+dCP4vAQcRGU7xAkgGNFLfjFAJCuuc5ylNkgAIPBYnbHO7RCaccH1I48lmNgy8YCfbUpIkJMtRrsNvpp4AK4/nU1tmQOGHfRB+maUeLxATRxbE6kgHlh4mznh+otgij9pBe825zFwz69JclrIiPE0mi0IX+aA6a9Q/r4IXD/x2JTKgg9DMwHLjyNjUt0CWIANXLKCR+dBf5K9/G6Yc/3lNsYGY30GuEoe+/VQjYy8EdjOIqncHaHIYapXSSXrvBa+f0jHWKYC07mqeZxIKtlwObAjC+6EL/BY8FPWjSQj14bvD4IRE2kFjHNU8jiJ0Vh0ZYWHipxM+zUjC5N9M8hJvxj+d0lKS8OXeezAurHkCmDrhsS3OhwA8R0vM7I08lD4fjFifBEjz5JQ4tw0f2pi2bXwTzGRxt87RICAPVlneUp/TCmuP0z+d4XbUQMgPoSAB6ksTXwX8nUDNZ2CAJHJvklWgZFnIvSHWSdZkXHiFAjeo/EcKqt87PFBAZOtAx9wGCOrJvt2uEifCziGkcWJjywEYMjSXVe9xsSKkbtj0K+0An433LvwgaVKjNwPoc+58DS1hEZ96q47vyNJY9XEG5Y5mYmFkbdAFtLE6snGdYj0McHIbloZlY0pRmXzxlLtXQ+3UJtg4rLwfW7E+Eo0jTGxhZoSK/C/YRxTM5HnI/S5kROq9U3jY5PYdOKbzvW54f2AxlbapGng+tq0k/oBtRXKzeH7VsDJjMyi8t5qEly7RIZ9z5SHxI8GiFQA4NqF0d20PDDZwvAlghFbzA7frmkmZUO5SYWAPTh+E4S2eGxAZSYjj0GosHvkn/PAtSPgHMZcKO+Er8Juju3w0gpxJV35MH4/WKRKjDwBvgWCYocHqfn4YyiqWZo0lbimBH6hUCD/ywdTfVH4SlTeBt+M+AEPsAsB8HgjJ1yhGaY0u7gmajiFvB0BHuv1KrOp3AuhiciTEap5rJe6eROCl7n+ouXkfvgmkv0wXKSKuOHfs5c3N7xMZUatZ25x1ajcB6FKwEWMkTejEwcxMqfK0+Gbsf+Iq+Bk9olqDX6KCWZZSfxpoJNqZO8scBVwH5UNuJHKvKrthk6plrg+QonDzGrGyNuwjCXLTLJxowEvVSJPrBDkIEYy8la8SWVujd/uMQQIFdTuhi8ScV8wNVyyAJX5NfLrLo8Ot0cJt0Uo8lhRE0nllbdajmhKvrErsHOB8pMBIkUBZzCy8e86M21KvjDfMSW7waNQpDaWqSDnSdlbJ0njXyNFSjD4Z1qBWb5IZWHil/AlDjP2GCtatmjWYGniYghF8HI7tQI1W6XG8TsiFAmGfmWpTJl9I0+AK0DA4Ywl/yx7Sk/KHE15sbgCJwvRCqI9D3zElDla5NYIDR47UwuUu2ILS8xeT/0F+KI7GRuMf40Y8EXS7JG8AgGASO19akPkXRj4JuuWN7PPj1x7IKQBA35mKhojbuSzNM2a8m6UeiwcjcWLIKB2aKTlzPjjlMEVBOzJWDIfnAiWvs8sY0xcFb7A4xpqyfxwkA6sSM1Z5H4SSh5tAt7dmzflTSgQDPyCVk3Cx0w5M/v/SDgAHnMmY+m8cHCYq9csZ0z23EjngID9qGWLw8FjXSrzrny+5gEXPmYqitxDAjzWzB61Pi3gZPpuY1kXGtbJX7JnOuFxGbUk8bMBIh6354+J53vsT2W5cn8Eh//+G0S6KbvNqtgHNefwSpasSopGfoC9qKya0jqo5cnY5Lvr12b81lKlyIPRgf/kR3njO5aKjN+esaQDXmJiE2PQiTvyE3n0bqybmcXu+NxgAF7IFKMmq7AvBuIExvxcMOg7lt6HTifAcz0s1LIx6MQG1PxcjHXHT/qne/xlZ582twgaZ1nz7AvufnMiY2F3OgA1jPiLlp3rBaOmmXqakagoKJz7HpbujOBxJzUzxn+mcWgMIbgiOB+Cd8BRl192+WWXHbhah7gOLJeh+nTwTpygeScodQ6Y/S6m3Fh9Dji0OjR2dAqw8C09zG/kZggtAyQ4YPA2z0VSc3R268R7ALOe/g1JNeboipYJgGl3eqqHTGrMceTFrRJMsdVdf5CMiZmOvLJFItN9SzKqMduJn3dISxwWZVRj1hOXh2/NwkzMfOT5CK0QN+RNauYSv3BoqcNsE2NU1ZQPS81Q2SWhFfDYmoXJ8mDK5pXvQFqCgBNeealrjRtploEUSX1tUjNMugZ8SyAo7Oql9jNTJbvvmmvef5I1oXwBrjXwznnvsM5frLdDY7J2JI2J5OfnzAXcwx6StKhm1sCUloVvTXENC46laesaTWNMKTVjGmMiyR8f3nooENyNpGlSFsZEMvJOaQs8hp8eGVNrLO2/85t/so3jXr5oo2EAgoNgwydI8tcbXuiuk1Q1Rs4G1w44YM2XyZhaoLwHwKjlu86/eezYsT2VjF8/cPQWa6PReQEAAVZ9+N0bpgGmn2neQz8gaZw0s7QHEhDGfE5GbSqlpV2noNh/x1RBeQMaJXhBqXdoDAIAtZ0fnsBb54Kg3R4YPOYLMqlVSnwWDhAfQnDhaSZWVY4JnR7NegcngHMuAJh+OfRJCcCQrldIRq0QebgEFDrMTWM1ewoO7RTvAO/6AiABkDUf6yEtlig3hy9byJrh820C4Dz6rAQA8x3yPMute3a4soVNK1k9vti+vi3eAVjllPFmJI0/DYSUzUyaliWSD8LnBIALArwfozX8PKQMDvt+mFiayA/On0NcZgD48APJFOv24+AKENTmP5rJSCo/XCYgyyJrXf+NkuSEIVXgAezIZEz8YRZIcDlqHDDXcmOu+vbBmkNVcTUcxpT4y1wIyLUPaBwskEoAajjR6r1boIZ+CVZQOCDIFwAAcEkAnQEqegBsAD5FGIpEIqGhG26WACgERLYAZev5JHfhPMnrX92/HHsZ6d+if1L9GPl//ofdN83v9L6ivMG/WXzwPUX5gP3N9Vn/Sft77l/6j/m/yj+QD+hf271o/UP/wf/X9hH9n/TR/cr4LP7J/0v24+BL9tv//7AH/59QD/3cQB/Xezr+q+Bv4v8w/iv7d+33989ovFn0XfPPqh/Jftz+q/vn7i+vvef8E9QL2D4BOxXs/6AXtz9a/4f93/Ir0Yf830L/Nv7F/0fcA/k/9F/2H9q9fv8V/yfFT+3/4f/if5P4Av5d/Wv+l/lf8j+1X0w/0X/n/zHnW/Qv8B/5P818BH8x/qn/B/v375/5v5xvYt+5Xso/r1/23U3rFN77AaI5xA2qSeO9sHBei4cKNB3ycuCpAI/YxHCbh8Ho2zfRlq1wN+PRuyTyxgpPd6zEW5MgEiBkmhtfpgiBEjpfKpMoOmrYgCdRNr5eVB0PRhKPFXIG53Xqw08Ca9p4VdOlIEOaNIUzcrrXX07sj2lonlss+E70GlbBVTpd450ykIIiCYWgPXrgdNLK/Dav8Pg/XHTb5OnaGo/kUQuJKD8846W3s4ujhAXF8WxZ+qnhK2xVr7uxd/rpCVep3JGxO0VGlH5qawDJH/xRlaM/8BTpOPMFe5BcpC5p72pomMPB/FjO5q64Cyt09DEdeoHN/ZrR5QrQ0RkJKLruMR5nqr/mbpH7wzW3PuCWM5VjQuiBKB+S8KvkCUX54myeXwbEJ7wh2crZ5/fqRgccVeqK/vB9KqZJvAAA/v8Ncn+QsUuEqtk5Mm8pKtLGkSH1jnGGYmj3Heyn7Gh6MVgbbdfz/B7Rf96WOju2/dM4VKRdqOn+HgoMBREXkATXw15+D0PwNS5739c2GdeCOjth0PoXvjh+/EinH0HuRuKZ+hNuGzyxNlBqVkpsdnFCSwsBcpySdbqVnmd1DSn1MzWHb8r327ZHKAVZY2P9Qg34YAnHCmUCWFTv62uFD18d1eCkOtQ0nPdTzL6duEIPdRD0reBhyMCa9TEOj+aBcpNu6c8+ZrD8tphnfD+/7SGKCVOPmie02WQGRfBOCiKBdOUeKDVJXsIMoXvVT6d1rd/T9abufPyMdhiYH1VpJnMLnM9YOXVdOko5qqL2jNcftBfL03bx7h0wrOu+WebYdnMj/GeFjdD1xUkyG4yj2rDS7VeNjMxuIjqGptkoufpioU0ef//Edks6RU3MoI5C+8y4wEeG5gZ5s30kzRYGnnbPFVWHci+qsT04HSvIme6zTEDX2ulPyRNY9onLyjPpP9zRWbdP1sAvwBOWyud+Ph+aB7NfuV1d/FxKl0FHQcU0rXTFp+2CC922Ar8SN68aVlbzUwOKR6c6TleIU2pbpwd8uccd7Tpk/mzM0ZY4zL0tFYmDmIj6gJB/fqyLyeqBohxFZEhogCfDNinu81VomIhwEvfg0Jr43i/5sEO66qlxBIB2ovKHtU9voq10ThC2aQ6HQNirhCvB2zbtVerHhnpe7/8hs5xIkatABALS44GLG8nCmyePk+tdppqTPCWFwVC2NnA5ntXVl41Z7v7Ukqj29K35QTfIIudxIJObnZX6ZlvU0QbholTXZrygLtcWO/MfTOSFhcpuFWdcAlEgLi8+m5EczvqLhdpdyflAiuxDDdFR1pzW3w5PpA4WEOqgX/q5X4LdFtIBfHbNEVSFS8vGwt5BWIv0udrQuvfmojoXLj0pvDtmgqs4m35RoGkbiFWwDzFMa6PfcYoiHWPjw/mE55nD9RZyL1ja08bOImzWTZsdmY2Jtncd885BzFSJ8mkZ9t7S0sIa9/2CRCP0/03DzgMD6Qt3vtBcMKtgm4w2PyWd7Eo4rrgrtco7Nain3kRbeDGTwAQY0rnwF4BP8FXkYs03ObUXwIg645sXRrLG/JNUc9oF2GHD1RH39lAo6SzHI8G428mI2uhd+Ts1AR6j4rRInsQP/Ty4bCDLLRoAXZ3gwq0zBQdGsL6N995HPJ0X4PX3zqi+oqEfm50GCFtJczbxX1mBV1k0yg9wyz9gxl33ijM9+QcXz/Kk0qkAMNNoI2n/GdaJ42qj9aiIr/Xrf1WB8E+31qEysY2xn+E1rmWOTERbidjdeAorXWtm3RGc5FLW2XPbs80cPIhcxm07DpAJnRlC5RvoeNQUZfRrCCvOz2JxlPBq66NJwe2+OT8nqOY3sBP7E93ybjKtS7ict+fdfakZcCJ7/gdnoXSji/b4k9OtS5oeReqz5an0qFkWyhgke2IkgvZunF0rv73bGgK3iXvQ3KsCdqY6mxpgFv4qHitLDWm/RMKKbopNCD624R8Br0qkcvfDXBTVAWJxBNUyaZIvH9y25i81EOjJinjhenmn2YWisK4t8w+Zn7v+Cg18y/N2N7rfUAYM0zkxKZHsmNa/xAREz/YBYy311LgfdW0ObxYUKRDGejxMun6OPhJs+eNs0lpTuHve975NCGUIOhSyBh4aSiGjWurnDD7GjwAADdTWBE5p2UWDr0Znz3JVHpt7zAM/2sZGY8LbpUFouNyT/ADv6h8ca1Dwmf4NfgXPNwCotnkBLpEDUvBigytve57sjpY+iAJNz1kqtv6LviZAIirYYke7JjpAOWHm3xMeX668RdWo4Ddj3THxue3qocdEEdcitDVTa9bVhtk5/CGLooa2koq1dQaBe6vsjU6qDgPfipUQt7tF2hJANAlKdxrGGGI9/piNvpz1hKfaiAb1/vQvTJm1bpjRO6EXy4KYybt2PsGjybIN0UFuELx922MWM/eoNE7pz5vaYkykTTWcVIt+gIFTV6Ml43Svl9jsqbem8d10Z3eyDGWzvIRxb1xgoQjejTnOC1sM222QpVtjWUEc/dODvjG9GJYKDiYlykL9vvyhCQKSGbWx5s27UnhxlFzsz2s70BPeDRKyE7YhDioEny5C4xSA3Z3STzMTeCnupIGacDlX19Qa1UtZyj0Wgg6Chr2eb4zndFTphJJlzvYSfwftqhyThDufG76jZIpZ4ZPV8sxSFDd5FeOaQYSBreE0VYnxATVBqHWoPoXNqESjqQTELfjXcZ5w8TuDG0DXM7immOO++HNc2VGtSPy8rM3hh1oiY8CBBgQfiCSU2JYCEgvEdLY5PUu63EI6bh/67AGoxLgtHp3wDxJupHGHbbV/qVdx3iXOOfM17DtZ9RouB4PM81XyCiB83b8bZg6htM81ZLV6kF6R5dZ7+TK01cdBeTvX3IC2ikcp294aJK1wlygvqqrUbgILbLDD3CDBrnEU8Mr9a9RZpJcO/+1rC9xHZ0RLJTAdiY8hPLO3g1AOHgHvqEmmx7tswy/EDl19e4o/wpA+zKNpxFzP+VqQsz5ryk5UH3ZUhuXs9baK7LWiNqyg0FBaOqWK0JLXntQkPARfaRPn79SZ5swSHuNzjnWHO6lfrEix7K3W+D0T2jlJfgCPKgKfePBDMd0yDpeR9L84bjrLs+fIEql/k8hZ+cfV3igU5eodl29dhDbJQ1pEvtgpDwjBJYqbpoDbaL/S4926f8+W8Ppny6UDtGUNEwwAId3Ao7YJk19iyYhDISsf2ssliHWrNmzLaIenlPzj9LwRS+cs3s/QUYDeMs5Zg8I1YaTDRZbT1IUxnswbrJLHnaG8M+mljf5UjIjwx5wQndncPFsVlIDG1esU3Yp4Tk8DaXjgX/rjTk5DNIefL1C2Wd8Y7fIU375jdHXw1JFv/4PinWohdS8Sw2psx55v/HQ+N1itEC7Yl8akKFzH08CV1H5geu6DlIlECq5lKgWfhObukdCpaqH4g7emBVQ1853UmQ+rntQK3A/tbTIwtlm1kPn63386yhJ17KPR7gJiK6g/rRPtIn79JVyrNtr1YTyVg+qkUUlovrnxy3mcztDjCVX6d6fJQ8Ak2etbsa5uf8TJq4hmNyrodyT6KIFmyPFqlOnLQXEaySClr84z85bNgEPy2BaKbFpfvAS3eO+cvo0wWHYNuE3SMxH46LrvkHJCcy9GhSexiOOhxAUMFx7F8kFjLLXUGwB+Fs0uRe6L4ZU7bjAwWIl2kl09j+G5nh1/wWw2KyxmOALdNPm7oRJ0VhVz3kCw4kFGhqk+o2WrnthqiM0qPhUHLEp6FVrIFmLpo1/V4yLO38ZN36jqfgdmqgGv/r9XJpLBcc6hWqMt38opb7wc4ZTB1OyLDCAs/I3187z4fp/tieaIHwiDbLRxFxV7dlb13VxbfkJfRlJ7m8ZuGeUPwrp+VZ+tmDSRi/0K/4i6kmVLTTk+/FCJyiymLpA14s96M9q2fMoTZd3scYxmtT8SpMOgCUnvRsq/Z0EoaR4iPHB71ryZl12K3U24NsVfPTEN0E11tQBu0HNJ7cfhEZhc7l1doqQ4TUMzOC5F6Tx0K8j51ZNvZJt6sgeBqntK20Ohhma5IEJkE/dSTW9H0xtcFAu2woz81xDRZqm1sfxcjpWbkswiJFwCYH0YdRJMDgKgCJgXhs6OWLsJcFeJOyUdU6S7gyufy1kyv/Y6xU0hx2t2iFkCQLTF7Z2CECp7SS4RPM65Clb2GCnQgJ/v1aP1Y2L9Rs84P+1QMlOAE1vCwg9pgl3Xcc0K4UsKPtd8WmO5R4thYDvpih2H8k1FSMJngfYfLcT/zmnZSbmRKYAK5Ed+PqhUWs2oKMZZL6xm9c5F/GLnTDsmhwfAU6fQ2vb+1F0AMJSsOdsWLwKMpjtLq6iMxWm3VdDnPdl3Zdn+PlBVppEM6xufJGJsrpymmoey6U3tsqZFll2v5BYRdx/4aD4sZaElH/4DxtUnQ5iefGbe6YxWtJ+Kzvb30ZuSma/W8qytjBseHRKHPebkGRXbmtcomx3wCowt0YhvM1N+Zj+ORrCP8EGR8E2n9BO4qG1PwvAQp/a1Djhb7vwQBz7OhGQOrMQOQcBaUbzF7JTKnQdgsQ9NgwtMcJ00fEbdTVq+n52KWNVjc+OyJ0lD/bnvWyjJ0G5rPqXwGB+vEbufLnOzM3a0PoO9Xgbi1SmzlsthRWYgwxcgrKam38Fa2/cQMjU89KAEtVXCAXC+5XrlZ/IMB1NBz8mH3K+cqwT54y/iJ7j+auxoQS1f7xBDe8u1m9HZe6LiyuXb+L9UiOgK5Yo5X+DPhWayLnzmriZCfP0w9Jdnz89r1eJRCuAEON1YGpsK1gRS7D4JodQLVzrBYUR3TI9od7Z9wwPM/f9gkWWZ4oQS3VusaYOD0NKi7DQkmumcXTYe+m+jHpH+rTK8q7ThRMbyDjqczAU3Il7Y+aj46jEQ2eHbGHwMLegtq0mtmujwSFydenDGpKtWdlsB2csoT6uWdnIi78Mf5lQ6Lsgqax93n21tpwIBFfEyL1xg2ahHPMQRJN/kqXbKWaYT1AzztniiDk/S443C9bFq26xgz1lhjJDGHhU+U2hEGE0TGFkOwsv40Qyx4S+PfuBKPDMTjrzIXV2XUDzd4ZYl2ujqt60zwM12o3kW8Zt+zY8OFRL56IWCdYx5xg8mQfZUUL1Ov4YHlq/Gutp5D5Jb8x/kal833vyK6YU1DmoS0jJBXIRHs1iNifLzP3Vn2AJe0XveSqridqqGTs60vsBJ26KFEKpSKjDAMs4BmY1SEvg9X/BGxgawizb7/vnUn62gWRUvBeo416UH0m09cC+FPpYt1hY+hDSk1Im7XUZLvOTC9aI2crrcMaTaz0VBfqIMYr9QssXxkRtYOCpGkE7H2eK5VsvsXOkl8gzRWUxZHCpdwsJtsT9hIelxH3QW9K+5mE6mF5GsBunxMM9I53m2jCcDbWLUeC/cMjDvUl0xXhrIx+TEc5cKhtn4ap2+cg+Ek40DToxXoCgxonMl25TBEnQCyRK926bbdm02IEaMuwUvWtjESefyHt//kV/p9SaSQTzhRf2Sb6tX8K/AJjL/BQpZ+8tjL36rPgZiIdTNEWjxsaQLQthiqUHAJOB/+FPPEcNc+XU6ZEMbOPrdTwl2DwnvT1WTs2GTh/TV4tChGUuXdnvCAolU+wlfR1Tp/exaP3m0SMTaH06Xl5GiPGgmVF2rcch65uxJzxBPm6qRCpXXgn0yLr2eOE7lGj6XyNuFWdSYEBoFLp71iODuX0MDHPUFQooI3hY/78fI6UlJXOnqXYov0oO5bflcdxSsHLcDem/Bg2Ud+eR0v7Uxnb8PAyOArnzvv0g8VRo1f5/PetZAqzUOT7v3QY09mXIOpUVLOVMz65h45xLBkCd9xwfI3KQld/HXzdQC/GrZXL0Z7feLLX3AsBYuUNUcwccbYs15hqYwG/O+Eaxwn/9pvhSkFABQ+BP0wqrRmvHk08Iu1kNWTeJv1xucr46uc/mn1cxtuFubfcqi+K+DvzJ2+q/Mag8dSRIakd6MOoDnKfQYjQnGNfPwfEwdrH4xIWvwWeETUX28rCcm6rGYViafj188xg9cFpgECp3HviY/02bf/ReS+x8Ava7o9LIkMW3+0zS8uC0DNvg09lG3TxMKzg71bmeT0XLi8FF7oV/STwAgBCjMM9U57WIxJyEImhYN+ScLnUHXxOZTtOXtiswnVb3yWkUHkL+k5llqHnTib/f2IWWy1RxcMXNHa8Pd9AaL4jW3wKFZ5PWKd/kPSDywNnlnHXbCS277jetERDCTJ3gwsdnFsXIdJpDBpXoMahsba7RVuAVBOaRRAWl7fpt7UdoP7dBi4Vb0qZPFt9BCZrCQE7V+5Y+f4Fg+6btdM7JEvydql6rgDVxJD3h+tyj80Wt7VuahkMwJM/mmUrSkT/18+ksOly63ROlMO+Jpm1cb6jrTEuxNyIMdROwMEisvVHad1uWcQ3rNPVbTzVasE2GgSvmxBaJR/eKAFKxdBaBKkakZ5cDW5zYhcL7HiejiWKr6/1wqT/pRr4/HKiyEpgpcmnH0IJ08wJ9nLm+GOlxDfEvK3NeT0+h+moBQvmldoKop9CWliMBg5vs9u6gzOfox2z2yJtxhKwpyudnecOk4vmx5shEUaAr1GCihQb8EHKmWz1OuTWxhZs+JUN+/gCb4Jy17AjzbOoCBKaX6aaBH3URs7aKZIs3KzdOy9SBjYESW/+7iXXIk8WLi7EJFuxSKV6TtKPCP+Q9IQAfP32iOwdL3exxjuY2SsQ39p9M1IK9mevRanPmHKRCzTsSXOp7f2YNv/Gwl5V85Ig2Z1Lvl3f7sMa8uGA9tMp93gH0WVQCTUspqdpkYOHcvZqONY7Zefwrftt+o6oVHQSlowKb/RNxJKF3ncBII20C99RZ1QWG0q/JI/vpenPd+Qa+jzNuUYP8M0G7sF6VObmo/rUxDzHLBmgRTH+altLViP9ALwePsBHlqRxFq+/d+k5UNOWnO+fBf9piFaIOrY9PGEP5BMNHV2eSUM/813GZAeqydaGDsKcVxKQPOuPsimRYNtO2nRz8RMSIB/BqRDUGex2PfTe5vLDfhWyJrbsAxY1jE+54e0zaRZ2FnRIMf95VAGLlTQ/4cQyjQVlOiJXqTjRTuXL9OA1oEWtWapmFS4Y2NrRc9yXx7kR/uS9x0HMSd65jPI7WEKGhtISIyjNYv86ic7tlpcIFx+FbFJIDf+eu5J09/S2EHHpzX8sJbKuIZOmZarHhUQd+VMVifL4LehrZtWlCaTSve03S5JHVtarA9GH2jszZmp7Uc5qe2WPhTtFuywCWPY5tSAtennoIYUFW8HB5WpGAME/of8qd1gz5yrvMjFeft5msVWUm42ERawKrJIl1246zklobLNG5Y+c4+XQKgA0J3FoeXP6MG5HcKxBKH7xuNRVHfQoFZezT9t+zcaLg+hKABhJym0je5Kmu9V4uKjCD2Oo9PHrwOMV06wLla4osyMwvNCD431OyL24c7GSZK8YLZxzywbUL4zb+V1pOmXrf5iCA+XJQqsZMJBce6xhURMe1Y4QM4MnES38Pms2fJ1vplV+1Nu0/4TkzjJuRZIgE2zAfs+UI7JGvcjkSdri3s7yZW9KEFK/bhpO005pe3x3XoV6+9ZNF0DuDy/8MnbI9VyGsT2gNzyhVpLRdxxVuNu6MlJLyK/BCdPd/osj8+35HEP8DEA+D1w7uBkxbg3/E/SvVhvcwSUS+XAZejCRtOHUjwa5SAtqv2PlG4UgPQBAAAAA==", "cannon": "data:image/webp;base64,UklGRlYQAABXRUJQVlA4WAoAAAAQAAAAUQAASQAAQUxQSMkFAAAB8HZbu2nbtm2P6Mn5zbU2Ddu2bdu27THtOWzbtm3btq1us5Wc3/f5UEtFya1FxAQgXwH82qe8NcSM/PW5P80NeAxQ70ucw9ynv2tscfgp3XADQhxKBThiNMmk1mCq5IeLOT8AHLD4kg4ImOdlMipbtam8GiE757D76wX3QzdW/ZnJ2GbUWyFweTmP20kt1vPYeRwj21ZuhCDwWQluZtHP24BDSWX7xnWcQJBzwMEsGPlPbKeq7GDkBQh/+vqGunO5OD/rcDUqPz1mKJWducs/R3J9SC4B/2BkubGjxl9eY4zcMBsn3d+bNmg0dl7VPuzxLhPBmUys2hITd0dAnuKW6U9WGWn8oxcuk4BXmJhh4lPwyDPgMCbmGHmXkzwE66RkWSg/hsvCY97hVOapth4kAyc9bzEx08iLEDIQXMSCuSY+CqnOY/GpyTJ6NoeAixhJTZqHPZSBQ8/PpjRmGnkwQmUeSxup/G7X46jVmY6bHS6D5Ui1X+fDlkzVJZ4EQQYrkJGHQZaLVpnym27vclioME1LO/SOoFVkietDkKHzHyrHzwwJr1qqKPISBOQYcASLKYuhC39irEZtxPTeZ+F8z9vkoai5GYepVhK5EwR5isz1wpD1IYKDWEniVagFl4MTAHPMCACCY5J2Tvl977QAxFUmwHx/f3X85k4A1/eXiWadssSV9x/67MF9gFTjPGY+ZTzJ3REQcAH7U8ciz8FxJL87pgZxFQhw4K9kUYyZHQ6C/SaQ1BitA4mfBT//5CKSn2wL+I4FzPYAGS3yRAgAhwWOfnoiO6qWVkHA7YyWyEungXQoYK1vGY2Jz9fEAYCvT4fe1U64aCytjUjbA+L89J+aUpWfLIbQEcHBBSNpNnFueAAQ3JO+OWeZvn+O13b4+xYIgGB1qpEFh2wK6UANf6IpyWR/QUBjPZxEkgXbtQkPLowAAAHnM5FMjHshtFXDXoxG0jhxBu8AeAFm+SL1G1MbascBEAdAZCkaSapxfYQ2BFtOTcZGtS1QgxNg4bO+mGSksV0rfj5lXkAc6tibqYFJ/1gCviWPlSZRWcYvelAHlr5tAisce+G8QB2z/2haQuWPC3jfgvPTfs/Epspn58IMZ00ko3ZKIzn2uIAlvqSyaeQbaCXgNEa2mDjk4i/JZKzQIvnaxZOobDFyb4QyV5PZxqk10aRUkslYsSWSSk3aRO2HLgkOgAfwD0a2qrSozFCjUdmqclMAHoLpL3thvFmZ2Q8v/0ZltspvXv6RVmY27MUTPTwW/ZStalwJ09/NlEviTd3YUFNZ6WvzYfnfWCRrFnmJx7SjTPNI9rlHeJAtWIr8Zu6fWLBV5a91wb5MloMZ14PvGkJtRlo/nybJGKNamf1cR8DRTBlY6j8QgvrPVmYao5Lk7rf/0M/G2DiFd0NQwwVM1SX+DzWIe4FTYyMbJ/1ww9pA18L7HXjjR5GlQ5Z2Hk56vjWtSvljlzh4t/ZQltp3Fx249TzdgAga3SIH/enYPx179JxwAAL+zVhV4kEQAA7zHHPsn47900FL19EoHnA+BEFzDwCCuSaaVaP8Q5wHAI/mEsQ7NHc+lDoA8KjdlJQVa//V8A4AfCj1DhU69DxJZeXGW+Ed8nS+71kWLDdtz6yMBW+GzyTgVPazVBOZYrJmpjGRUUvYz30heQieZFLSkpJjf2PboyaRmoxMiVch5OH8XHeQKZH84ZS5+na/4IlRVqYj3rlw91mWOOsLkkmZLpvJuTwa13uTnPD4Lt0oXWgCjTSOnR+l9V0eLsjHVkXGTuB23nNeAOKcdPk1VEnS0uKoi/MBwKJ7bQ6IywcQAPDiACDgQMYG5WYQAHDiATiPvJ0Ej/KAK8oiT0NoAOCDYAALnmQqO6eFAS54tNnZg8djzc4aPB63MrtgsAj4P2ND4iGDhXOz/aJKqn3Z7dzgAMEOTKRyIwgGS6l/wpT4lggGD2zNpLoWBhEIrjA7DoI8AQBWUDggZgoAAFAoAJ0BKlIASgA+TRyKRCKhoRkeHdgoBMS2AGbcL7/eR3XP9P/UOBYLp24ZBfUV5gHjZeoDzAfr5+yHvD/5z1H+gB/gP7H1g3oAfsz6c/7kfBV/ZP+p+7PtWf//2ANcA/oHYz/ZfBHwyebcxbCXN/fP/2rzp/0/gD7p9QL1r35uwKsV6AXtz9F/XTxgtRHuf7AHkT3png3sAflf/rf4b3Vf6j/s/5bzd/RP/i9wT+bf1P/l/3j2wfZR+0Psw/rU4XCkGdiO2PstSPdvxxYcNDHWh1CYVs27JZs1ZJhmt/0Vughzw9Fwqo4qwgJWVYfktgICtbZtMoe95Y8dDIZdHkmf7CfI2xsqyL6WEn0RjaI44uGg18OAshNPs6G2XEdC3+IuEJeB56oqNacZxKO0fiMo2LJ1hDeexr/X+BEKUVBI16RRXpACKJJMxAAA/v8NcS07wcTH0aPo3Nez39b9MdF/Bd5vUnykWWbYf/Xv4gXnAJCTxQWRuEV2+HtQhKffNdtPmDnkUEy30epXn73PgFrCGfwseZEplYXEfGL8yWROopVRDq/ME5MeXf8b78PKoO7NBNj2PMpAaq1+bxy5YPQJErS03Ji5lopf+LaAGmT+Cb+JSUckGV1G834i/8c0EuSyBDbf7soLs6Zax3+KL1s6J+8zbS1PkGfAm8rMM7ZKqY+WBaaAFbV7ICY3uyLLn9ooCG2HrfPwQEVinlKUY7QWNjg3w7MAB08XYjXIOfydz5doXNuUA9Vp7O/fsE7EXelWo0+kqDZLHy+eiLvpIzeMeH3DYt4x5K0uM57W8vmSOl6tAOix1pbJkbZ5XxVtIw5mhaqYeRFkQwDY+shqS1drf/LOBW3+TDkp9QdfuC2uKHzc7Iy0PTfyl0PPfn0nHQLBXPR8Y8CPd4SUgfhyfgasqnlItAptqIWT1iHy4TOTjlZSuoS4xfqmvrbwcaVn347xK5LHLxrFv5Z7YcBDbfptQh7125c25JbptajM6acw4f+k39hrrS3AHHKgpWhBSiT3RpD2fQJhchufnfOTDun/7rwNuaX8YtcJYh9v6pv8xt3EBXzskpEpnVPw0wTxcvFofL4UF5DnGHv9TRsGUsuopbVn6vwl+BgC0CprICI956Hn4eDpUh/2Mwio4bscBk5GMX2JwOYdU9kyxbwhZwHUv/stgHXEEaf5UubiPn2nDXDtiqQMII8U8JT9eo3rHsI4/X0KX1+4jB3CVGDn+YCXOqZfUxyEu+B0HxbJvy2i1NKDab0hC+IVCyfRluR5602PhasDU7aaVEalBl/KMkLWjHaYW5vcHIJOS/i+BDW/4FfY+Bq9nXtdUTXxckNkDnCjZVZh0sDscrqKFDR6fIDksaIbWcGO7U4RZtlLnUrtOPXB6fTkVIC8Fawka6hLFvXgosg4SyufTuOv/2aCaP3eCPAegpmFx2Of3yP48Pwr+8kbtYKOiNEGfZIJlidGto6e8w40wtTot+fdmq8vNUrLv9NqeerA3yZrcWhEKpi3y/rcD7JMVLZujaIfbCtjI5yWk4pIyPUJPhKN8OPEFVM+loBy+SJYj+9/VJ3xS4H90K7N/xOEFBj5fn25aeECToflyqz9OD3St56QmaGewduQ2ZICrdevzDZlWhq/HgPFTemdnfAg97KoApzwR/C9+VqK0HASwiCKdyvpDJ3nhi278Ext1JWnGnXWgNGbA7l2i2NK8sjC6fbELVZNXOjUpa15JSv181cB64PIoMkX+C4tlvP2hNgPLUhHR4IET/LH/CcOOp/FG9vU6ny4/0v3TYv6EdBnWLfdNBumNN0iTcrlOWJP3KyUgqMi11/ghJ+p6jGxYRKC5CZ8oWxqfxGpoF4h3+egi8MTZOd3GhSAmp8W33Nkd9HVoM9zOu7tnmVtTNuUnyz7tZliaBROtnFme3EZotBeVGQkiXjXjhhJ1U54t1VFdFw+w+yjJgku9nhsMgAukMkcfbjSXxBjh5MTEY9V8wYHt5WRSMiMa6nF1MHmOG5FjkhAi6T+p+s5YAvcMwGwzUMMpRJr3RuZ7YkvCUe9Vp8SK6H1ekQGx44ecEBq4RHCYmsNl9wiG930FqbN61jBNhUAqWSn2wP86eNGM1n4KapVcfH0eBq/Zoo02PWOfALQNCnARqqoZF5IuEgKUrxlW0bLOeXgSltc/05IhJgm2GouDdqiImIqyQonH2DkwLojr8Bd5aOkSarvY1ecER0nMu45k3XG4yh2or6FyKCfYZNaqwEKs96J+oGon5rv0mBsXlfTblazWT1BuAr2SsONy+6HIdY28cmWhuWF+5o1CleMb5O95nnub/skPycDgF1puTqPBpu0MVYOVJngv5L0v8RSgg+H+fv8iPpXrBp8hw6N91MFZhxPEn4OVd8R9OadNo7cVEfvVDq2SPzHJlgt4vLN07HSCSBUif+GHA7XuGhEeaAsPzAWV7PZIfG0SvJOQu683v7SfDDE+Wd+67NhfdCb8IaAH4/XMkDIAjLqygT0Cxut6rKF3WD3mOWGThOMuI8+MHtZVoSOqJfdtpxkvDTV20YQbqG3NpeKomjpD8p71bJuJ9BtwE87ueWsnoRNQo+DfKUW9KgU3WjjzN9yVLpP6rkvdq66MFPm+PvD+BQJ3Z4pwKMU82CM0qRVKI1YJ9kz90mzANcYccwqLZ3mTqJ+e4yDNLlOYLfeoz5RtATtx/33dlXtqhbw0QRBq+ZgdsPRL/+UCB2E+kZqGTwL4qfqOgulABLGeriT+1Kg3khv5bkMTRj2xaYpMQr50JbVXoJnm0T38vQRIQvR3CqbyEMf0aLLsR6DVWnszhn4IyOFKdJl8bNJbXeZ0Kvi1+TU2lijl233m7ogOOeE72xU0hkuy9Sr5+wDvLIHiOhDAqnEk3iQtN1OQpzCFgG0b3b2Yx1iMOlfzAEGlIdUvfwUQvXrB6n/QyA/f7QzVlXL9/Uod7R8LM0IL0SlbqXGWkpMKUBzNcJY7i9Xqait8FQCiL1th3vGZQYqnyHnl4b9oLYip4ucBebM3Dsc7HbzLX+fLiLQDBmi+N4EWbjPPrKUoKCuLiUMqZPRI3yfQTcdt+nqNnfHX8IA8M/hbNboNHCBoIFYnJz0YfNuh86yVjZW9j2Sfe6Aju0x8VIJGyIdDscl1Hok63Nl0brtw7B8YtP426ViAktrMKsX4IBZNty6f5SHdjMLTa7RLGsFseNSghgMnlx8/Raug6yRYlm8lvrDdo5yDJXvNFqWMUqaFNhzH6YAMVjS5L7Xa46/70FNnrcN6464iUCvDnRdI/muVCJEZkJn9ZoDu9V/HSaD7JoTKR36j5muQB/AET5d2VrJFQKekazwIWUQji77NYMT02//i5Pi9bUvO1B3TjqFSJdZRSNlyiotULWAAvmQrgrts/McGvWtx9Km37ouuxDnqsH83+J0UtNORWSVLe1+UA9v8joh9OaXzIfzAa67X4aEbbu+ZYDXBTgTuF6+kDPi9lRfxcnn02HwXgbTZhe5tkmxzWgUmKlTwnBuPoH2ngfBrLZbO/vDHujavZyHM4CsQ7AAAAA=", "probe": "data:image/webp;base64,UklGRngFAABXRUJQVlA4WAoAAAAQAAAAJwAAHgAAQUxQSMsBAAABkHNt2yHJ8p/vrcbatm3b3sxWqtC2bduIbNtGZNuo+r7vWdRWV0fEBMBfgEj+8Y/M2xW9+y9etHh8iwyARCKCRAXFV955y8CP1zYAAElAUPMjSWNptTFaa21J7p09NCckkKgsb+gay8BWW5JPa0GCRDCDLkPU3i8+TqtUAOC+NWGQ9NgWkUD3GJqdjBSi/iM4TR2S5YsoAEf5RNAnNFpuGFhXAfKPQupXtCHRkrzeNzUAJdFIgU/hUXuWvFdHFACUpWX4xhiPP4GclabPGJ0UUpOmweEPTK7hhit099b5SVrP00nwOCvWujhAuppJ1TwPQEn/VyRpk+Bxp4oJgJwDTjCpHsc7EQAOgLJlG/ygDa8nogCgIgrAfuqwrHnVHQJfiUnr8GjJ5nB8AAd7qMOiq+ch8h9x8r20NgxjPP2TQwM4KPLAmhAs/31XUImfoPRzGiZuuK/+9B3bq0LgKyrPC2qSVutA2p6K418Ffwcb6JK0JE0Qj+MRdxxH4K+Q5pO2pMf7HXbSeMYYrbWla9soB4EdtZcuNb80BaYzcAFIMFGFHlLzVXXEHDRdeObOra09Rrz6dqYTBAkKSp3WVyojAggARwBkKw4oBAQAVlA4IIYDAACQEACdASooAB8APkkaikQioaEapAAoBIS2AFYZQj2uQJW+tTFlhAbYDnmfQfvAHoAeW1+1XwPf4Xzqqw7ye+Oj5WIFYA3gjI/EBpAsb//G/pfulfwn/L8lPzt/3PcF/lf9K/3/Ax/rATPNBm/ymT7zwIhFG2LD/jpILDtXAce3jGoTW1x54Gv1Z8EC+SAA/v5JcOOQvNX8n1XDws/rZf07uobSi3v/8Q7/SZvjM7D5yGTNxEDyKFXY7BicoyR2R/jO6weITtMVlen0wmwSE+5zi6Nlkf8ZMH00lzyaPpU6Lt224clYMOBGcYuJEzvsXc9rJ7wP+FxQDXxawRhkOKAs06SIJwXg4kb2qvzcWddb6fiIu6js+br5wCd7xW0RC7Ns/4vuC2m40JK3oEN+lqi0UA3VPKMbHrJqnS9hR0O49AairOIPX18ZX4wwXz98WY2NEZWsP8Mz8G2bK2/9EfeXl3fb9lT05kQLrspDq+FvUerbRGW7xWK7k/ht+LmEcVmDWzQu6d9lnJpvO91/48Uv72YlH9nbfv9IW2zNnz1uHBS2RmLt4P8fuy9qJESejYje/2/4f16rEb+TdvzDc/4Z+2mx/OOtbQvyO7l0fQ8FraC/+awBm3CoSZgCvkfUE05eXicweodFIOdWg5yd3G8g/m9tvQFFeGr4kjel+vh2ZZPFzJyKSLe0Tf/GL+DKkK/f8iezsLpCFgdIsW+2+t006rT//vKGJRs9Ns0B5K9U0huyiv8kh6LUwsvkl3XokJD7ZsicqBArxHL24/TVCDFxeMmLeNltjlrLqDwZrCvaaQgcVPmyw1qkCH86oIigrI95dSVXn5PkoiYOW9vNCTMP+YdnHgz3xIrLpoJAo9qc3XSc8P+Z8boOg3nyfZCAj5WdeOTiiHiPzcOyxeVsEMXsL9jnwzL5J0yt7YY3wpbm/oINX/LO0qi0OTp06JtFhjbvwgdxCtxLj/gd8oH3j3PFOe/TN5ajVbdLUuo5DTNyl3Hy2wFnDU4f0FVJIwaNm/zeEjMoYgCOGFkFTOFZaQr+jM8h4nAy8efx+XPSibXUKrowjV98JJe+gRhp0YXXx1Z9nv3XKTwnFXq6BAeyoWAWS//42dKl9Li8u/Luc1ozq94DaFFCCBXU3WJ3JrO/lTwqR8yK9+gcRUMJ4JrcZNurxAuJwcnn87MJB+BJwnT80Z+ok2oAAA==", "zealot": "data:image/webp;base64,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", "dragoon": "data:image/webp;base64,UklGRkIJAABXRUJQVlA4WAoAAAAQAAAANQAAMQAAQUxQSJ4DAAABoHTb2jFJ1n9fRNu2bdu2bds9sm3btjEqq23btjO+93nOIL6M/CIiYgLU2ySt+PCfnBsmkaL6Nmvqa/7FOFuaZmGFPolBa70HbX9SOuobjlDqUcwxREWlU6DC/Y+nhoOztFJvapNmGY4Z9cXbnKPci6i5bx7x/C6a6R3a1HopUPnVPQpjgP+WHkWbrgvb9CRpJQZK4S+MrgsvKKceZF1JBY7RvfmnM6uHQa3PMcAZauH6XQ5TbCpqBTOa9Yov1HjWSVQNUfmZys3d1pjbwNyKjYXbGysco6TuY46DtHReU4XLlBRT7CJICiFICmHSW7004vw1TUySFAaJWvX6xSUlhTj5eIxm/JdpJa3w8HKKNTHM9BPnhumllHUQbRr1AR5XmkHn8s20ipJCik/RfvuNH1/ZQC09bVUTXuD7qbd4/cdX3mrzaE5BSjqKik7bWvk9rAn447kFN6e24ghlhTDND2aYecX/s6SvmnD/fs+5NXXbKzfD7PtpQsjah0Jt4V69QBmaMV7SgxRqC9sptXSyV3UUrnu2CYxbNn8co77yU9TKupIaK2D00MCshtPVCvFNrKO2+NCc4pRSwKk1nlcIC7TdwfzF5zB66kx40w3wslDQoVTAAMfor1KGVrhumSP/KQ7t8k08iQGg4ggt9q07OL8tFq4D8MG87mzpRv6vHK7UCn/j4P7dIhdQwPzTRZTC3m+5AXgHFMBYJ0/2JDBsr5S0+KduUDj2Ku9gK7WUdS3VgLkD7h+t9iVO5dcrxD2PXVWSWtqPAsUveAmDijNiVk43VlddgPElDHCE/sIxvp4kSFJIUo6XUoExks7ieykr61TOXOSb9jEX+v9Uy0z+Ow7GeiHnnCQp69iOQR0WVFTU3Peup5l3v6pt/LyJ9CIFKg5VVn3Ugm33jj8wjPcmDUG1SS9A9ciCiqv/Zg6FcVPEUCfpTQzjp7GGte0uZUkKKYaww1knLCVNpEepAIy1lQZJeswqw8cewGc4x9R1GWPSY15n63SRdSzGF+yetpln/H9vzxRCFynnKCXdTx2rdRHCbO/+99KcG0nSRHNMqqAhJ21NAYwvJg9hEAVNNsckkpSipKChh9D6BIOK25TUZZAUkySFGNRk0l1UHacpd6MQg3qadWTdUUPoedZmlI4j++1yKig8rtRfD9VNUOyvB63D+m4vClRcqNxPivFxivnrM4TQV0lLUdocr6z+Tnk49u/8IfabVv2Sa5TUJFZQOCB+BQAAkBcAnQEqNgAyAD5RIoxEI6IhFw21xDgFBLYAZgoGtUjTQwG2O/afpbv9B6ld4R9AD9o+ss/vfnVXd59R8IfBL5z9rsqF+s4QZQP2bzH7j7/UemX938K755/hvYA/j/93/639s9gP5781/zz+wXwC/yz+p/87sLftJ7Kv7FNNCGPg+dUjCFy8t5BybkIGyZDT1IRuEACre/BGwZp/nEswA5r6bx7iqLQAze6cT7jGlvIwSxwUrzpcq/rFTafDsuiDCj0ARAAA/v/+g3pOF+5n4Y1hlVC3oaO2otgxaW4FJOMokO+IQNFNhWIe1BP7OHd65C9Prrz+oMk+/dqmq3gQQZxoWMaBq89DnZqUmKeGSx9TD9o6LKFBBMroQpe2ts01xS2fWr3MHY75qD9RsNYvS5VlijvtRfF5VFCJsUWwxFVQLJ0g2+WpuVS3S94UM5sHF2u+2aXI63PKHGi79vtYgs64ANnEdJMmHX94X+YAhHCp8wXo83sTeG41GRdOJJ92uAhR3TFENn6GStataABTCOt+k7gVN9pvLQD2XlDKn/SM/6UpkzRq3rae2/K3PfLRDNjLzbrCgqW4vQAzrXuNbIiKfhKMQE/3daY1wHs80IS8FgG8AbCn4yqb7RmaZTmClbr9224YsreNiYVb2FxkUPbIKfvMr1ZAfUcioitCrsBg5kc2K3lqL1gIcwXIgXcwBclT/veJIwt30S9QSC1vW0I+e0/yR/+GspsS3YhrmURGU1hi6A8xIdCvr1TRO2gIJX/34v598WmLPxhMtncxh6ytakiZhstCAZKeUSzssXDdJ9CU5Vg9Tylb4VrKckoPqkukyEIyOWdqZVmmeVSnC8siaYpNeq4Z4LGZi4xIpOHnfJXv8yubNcH1Vjz2v5iBAO0s7mPyJskae2Ihc3L+JpkEQvJqtB/susK0m25KCYvu/7yYtGLQmOougAU4KV7Yt+O1qbRk65aIq+WtC0ePnZvLMH9osV5XyzqagZnTNFaD8CzqUB2Ly3s4dBbldzxSdBN5zuZ/n0+co+UgQxZR2UH6etPEcApT3f++4qeVZninO3t32i+s7u8XhMlJwoFEnK0U4a4IXH+Ngf2zGGTfuF7F6KpeEtJ9Hgo/YyztZeYY2lFRQQR9d6GZXzMqIMWrig0hlg3LPeGvjNCwASs6yjgJMjbR1ZtKko7xNhe0+uqqMRzlNWYMfSnFDrFud0uKjah9h1AinOTF6o3DVyico1tljUFYojjP+T3MZ9t59zY9siiq2MJgT265bOMrmggmoq2Hvc/0IQs41Kg6AaA1oqCwtgoTrxqL8iJc3cTaoScyvmysmuuGCwznYMxKp7NCR1pXWG+rvCyD072zzydcfot/vem//vryrs7HIkA3sa6Ythbw/aSHpCO5XJ1zuM+M1zBW2MvQl8FHM8SZJNHr9Og5vf2FPZscaHfGkZ/NJwllQxaTRizOPES3IOCPhT7o2Mi57cRsP/hfxsieiSyIa+lm9ais/1nKR97iBonFcBvtL/h/WgY9fAJmn2P10+tV127VDHaryLe57tzKUjwQh++/ax3NZtA2NfCKx3pCgPLy8hklEcXoeKdWE/fdfQohuPm+1qaYY6lBR9OIgaEOtFkZOBBvsr/5Uag5iF6VPrfvNBAha2+1LCEQQOF0Tnv4npMFtRrCfpgQU6kSafevFTTCyansGBMwL9pcRTTSQNmoc/eNJnIGqR4pCygCsBrGA6oQDsaYXfMlv/Lp5CWEAxxdS1BPC5Ze4oQVsnUmxjotpdq3ORvNVCul7V+ZZxeujKAzfAef9w7zkZ0B4L/UkkzRQ3EMuacKgyPPHcsTihaFZQrZnhrSWAEM33Ix7RcOXC/nPkUC3vUJMrrAAAA=", "carrier": "data:image/webp;base64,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", "vulture": "data:image/webp;base64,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", "templar": "data:image/webp;base64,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", "archon": "data:image/webp;base64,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", "lurker": "data:image/webp;base64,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", "port_scv": "data:image/webp;base64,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", "port_zealot": "data:image/webp;base64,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", "port_tank": "data:image/webp;base64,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", "port_firebat": "data:image/webp;base64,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"};
  const ART_IMG = {};
  const WIRE_CACHE = {};

  function loadArtAssets(onDone) {
    const keys = Object.keys(ART_B64);
    let left = keys.length;
    keys.forEach(k => {
      const img = new Image();
      img.onload = () => {
        ART_IMG[k] = img;
        if (--left === 0 && onDone) onDone();
      };
      img.onerror = () => { if (--left === 0 && onDone) onDone(); };
      img.src = ART_B64[k];
    });
  }

  function getSilhouetteWireframe(key, tier) {
    const ck = key + '_' + tier;
    if (WIRE_CACHE[ck]) return WIRE_CACHE[ck];
    const img = ART_IMG[key];
    if (!img) return null;
    const sz = 68;
    const cv = makeCanvas(sz, sz);
    const c = cv.getContext('2d');
    const sc = Math.min((sz - 8) / img.width, (sz - 8) / img.height);
    const dw = Math.round(img.width * sc), dh = Math.round(img.height * sc);
    const ox = Math.floor((sz - dw) / 2), oy = Math.floor((sz - dh) / 2);
    c.drawImage(img, ox, oy, dw, dh);
    const idata = c.getImageData(0, 0, sz, sz);
    const d = idata.data;
    const col = tier === 2 ? [72, 248, 72] : tier === 1 ? [248, 212, 48] : [255, 56, 56];
    const fill = tier === 2 ? [18, 96, 24] : tier === 1 ? [96, 76, 14] : [108, 18, 18];
    const out = c.createImageData(sz, sz);
    const od = out.data;
    for (let y = 1; y < sz - 1; y++) {
      for (let x = 1; x < sz - 1; x++) {
        const i = (y * sz + x) * 4;
        if (d[i + 3] < 90) continue;
        const lum = d[i] * 0.3 + d[i+1] * 0.59 + d[i+2] * 0.11;
        const edge = d[((y-1)*sz+x)*4+3] < 90 || d[((y+1)*sz+x)*4+3] < 90 || d[(y*sz+x-1)*4+3] < 90 || d[(y*sz+x+1)*4+3] < 90;
        const lumR = d[(y*sz+x+1)*4]*0.3 + d[(y*sz+x+1)*4+1]*0.59 + d[(y*sz+x+1)*4+2]*0.11;
        const lumD = d[((y+1)*sz+x)*4]*0.3 + d[((y+1)*sz+x)*4+1]*0.59 + d[((y+1)*sz+x)*4+2]*0.11;
        const crease = Math.abs(lum - lumR) > 34 || Math.abs(lum - lumD) > 34;
        if (edge || crease) {
          od[i] = col[0]; od[i+1] = col[1]; od[i+2] = col[2]; od[i+3] = 255;
        } else {
          od[i] = fill[0]; od[i+1] = fill[1]; od[i+2] = fill[2]; od[i+3] = 170;
        }
      }
    }
    c.putImageData(out, 0, 0);
    WIRE_CACHE[ck] = cv;
    return cv;
  }


  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function compilePixelMatrix(rows, palette, scale = 2, flipX = false) {
    const h = rows.length, w = rows[0].length;
    const cv = makeCanvas(w * scale, h * scale);
    const c = cv.getContext('2d');
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        const col = palette[ch];
        if (!col) continue;
        c.fillStyle = col;
        const dx = flipX ? (w - 1 - x) * scale : x * scale;
        c.fillRect(dx, y * scale, scale, scale);
      }
    }
    return cv;
  }

  function bakeAllUnitSprites() {
    // 1. Terran Marine (16x16 pixel-art CMC-300 Powered Armor, 2 stride frames!)
    const marinePal = {
      '.': null, 'K': '#0e131b', 'S': '#98aac0', 's': '#566678', 'd': '#2c3644',
      'B': '#2d7ef8', 'b': '#184ea8', 'H': '#74b8ff', 'V': '#58f4ff', 'G': '#c8d4e0', 'g': '#404a56'
    };
    const marineF0 = [
      '......KKKK......',
      '.....KSSSSK.....',
      '.....KSVVSK.....',
      '...KKKssssKKK...',
      '..KHHBBBBBBHHK..',
      '..KBBBBBBBBBBK..',
      '..KbbBBSSBBbbK..',
      '...KKBGGGGGGGK..',
      '....KbbggggggK..',
      '....KBBBBBBBBK..',
      '....KbbKKKKbbK..',
      '....KssK..KssK..',
      '....KddK..KddK..',
      '...KSSSK..KSSSK.',
      '...KKKK....KKKK.',
      '................'
    ];
    const marineF1 = [
      '......KKKK......',
      '.....KSSSSK.....',
      '.....KSVVSK.....',
      '...KKKssssKKK...',
      '..KHHBBBBBBHHK..',
      '..KBBBBBBBBBBK..',
      '..KbbBBSSBBbbK..',
      '...KKBGGGGGGGK..',
      '....KbbggggggK..',
      '....KBBBBBBBBK..',
      '....KbbKKKKbbK..',
      '...KssK....KssK.',
      '..KddK......KddK',
      '..KKKK......KKKK',
      '................',
      '................'
    ];

    // 2. Terran SCV (18x18 pixel-art Industrial Walker with Yellow Chassis + Blue Trim + Drill Claw)
    const scvPal = {
      '.': null, 'K': '#10141a', 'Y': '#e8b838', 'y': '#a87c1e', 'd': '#5a4212',
      'B': '#2878f0', 'b': '#154494', 'V': '#68f4ff', 'S': '#bccad8', 's': '#627080'
    };
    const scvF0 = [
      '.....KKKKKKKK.....',
      '....KBBBBBBBBK....',
      '...KBYYYYYYYYBK...',
      '...KYyVVVVVVyYK...',
      '..KYYyVVVVVVyYYK..',
      '..KYYyyyyyyyyYYK..',
      '.KssKYYYYYYYYKssK.',
      '.KSSKyyBBBByyKSSK.',
      '.KssKyyyyyyyyKssK.',
      '..KKKddKKKKddKKK..',
      '....KssK..KssK....',
      '...KSSSK..KSSSK...',
      '...KdddK..KdddK...',
      '...KKKK....KKKK...'
    ];
    const scvF1 = [
      '.....KKKKKKKK.....',
      '....KBBBBBBBBK....',
      '...KBYYYYYYYYBK...',
      '...KYyVVVVVVyYK...',
      '..KYYyVVVVVVyYYK..',
      '..KYYyyyyyyyyYYK..',
      '.KSSKYYYYYYYYKssK.',
      '.KssKyyBBBByyKSSK.',
      '.KssKyyyyyyyyKssK.',
      '..KKKddKKKKddKKK..',
      '...KssK....KssK...',
      '..KSSSK....KSSSK..',
      '..KKKK......KKKK..',
      '..................'
    ];

    // 3. Terran Firebat (16x16 bulky red/blue CMC-660 armor + twin flamers)
    const fbPal = {
      '.': null, 'K': '#120c0c', 'R': '#c83424', 'r': '#7c1e16', 'B': '#2878f0',
      'O': '#ff9820', 'V': '#ffe848', 'S': '#98a6b4', 's': '#4e5864'
    };
    const fbF0 = [
      '.....KKKKKK.....',
      '....KSSSSSSK....',
      '....KSVVVVSK....',
      '..KKKBBBBBBKKK..',
      '.KRRBBBBBBBBRRK.',
      '.KRRRRRRRRRRRRK.',
      'KOOrrRRSSRRrrOOK',
      'KOOrrRRRRRRrrOOK',
      '.KKrrRRRRRRrrKK.',
      '...KrrKKKKrrK...',
      '...KssK..KssK...',
      '..KSSSK..KSSSK..',
      '..KKKK....KKKK..'
    ];

    // 4. Zergling (16x14 crimson-carapace fast swarmer)
    const lingPal = {
      '.': null, 'K': '#180810', 'P': '#9c425e', 'p': '#622238', 'R': '#e82838',
      'C': '#f0dc90', 'E': '#ffe848'
    };
    const lingF0 = [
      '.........KKK....',
      '........KPPPK...',
      '....KKKKPPCEK...',
      '..KKRRRRPPPPKK..',
      '.KPPPRRRPPPPPpK.',
      '.KppPPPPPPPPppK.',
      '..KKppKKKKppKK..',
      '..KpK......KpK..',
      '.KCK........KCK.',
      '.KK..........KK.'
    ];
    const lingF1 = [
      '.........KKK....',
      '........KPPPK...',
      '....KKKKPPCEK...',
      '..KKRRRRPPPPKK..',
      '.KPPPRRRPPPPPpK.',
      '.KppPPPPPPPPppK.',
      '...KKppKKppKK...',
      '....KpK..KpK....',
      '...KCK....KCK...',
      '...KK......KK...'
    ];

    // 5. Hydralisk (16x18 serpentine spine-spitter)
    const hydraPal = {
      '.': null, 'K': '#180a14', 'G': '#78b848', 'g': '#467428', 'P': '#7c3c62',
      'p': '#4c1e3a', 'R': '#e02838', 'E': '#ff5030', 'C': '#e8d898'
    };
    const hydraF0 = [
      '.....KKKKKK.....',
      '....KGGGGGGK....',
      '...KGGEEGGGGK...',
      '...KggCCCCggK...',
      '..KKPPRRRRPPKK..',
      '.KCPPPPPPPPPPCK.',
      '.KCKpPPPPPPpKCK.',
      '..KKppPPPPppKK..',
      '....KppPPppK....',
      '...KpppPPpppK...',
      '..KppPPPPPPppK..',
      '..KKppppppppKK..',
      '....KKKKKKKK....'
    ];

    // 6. Ultralisk (22x18 giant beetle + Kaiser Blades)
    const ultraPal = {
      '.': null, 'K': '#160810', 'P': '#823452', 'p': '#4e1a30', 'R': '#e02838',
      'C': '#f8ecc0', 'c': '#b8a472', 'E': '#ffe040'
    };
    const ultraF0 = [
      '..KK..............KK..',
      '.KCCK...KKKKKK...KCCK.',
      '.KccKKKPPPRRPPKKKccK..',
      '..KccKPPPRRRRPPKccK...',
      '...KKPPPRRRRRRPPKK....',
      '..KPPPPPRRRRRRPPPPK...',
      '.KppPPPEEPPPPEEPPppK..',
      '.KppPPPPPPPPPPPPppK...',
      '..KppPPPPPPPPPPppK....',
      '..KppKKppPPppKKppK....',
      '.KppK..KppppK..KppK...',
      '.KKK....KKKK....KKK...'
    ];

    // 7. Zerg Drone (14x12 floating organic worker)
    const dronePal = { '.': null, 'K': '#1a0a16', 'P': '#8c4474', 'p': '#542044', 'R': '#e02838', 'E': '#ffe050' };
    const droneF0 = [
      '....KKKKKK....',
      '..KKPPPPPPKK..',
      '.KPPRRRRRRPPK.',
      '.KppPEPPPEppK.',
      '..KpppPPpppK..',
      '...KKppppKK...',
      '.....KKKK.....'
    ];

    UNIT_SPRITES.marine = { R: [compilePixelMatrix(marineF0, marinePal, 2, false), compilePixelMatrix(marineF1, marinePal, 2, false)], L: [compilePixelMatrix(marineF0, marinePal, 2, true), compilePixelMatrix(marineF1, marinePal, 2, true)] };
    UNIT_SPRITES.scv = { R: [compilePixelMatrix(scvF0, scvPal, 2, false), compilePixelMatrix(scvF1, scvPal, 2, false)], L: [compilePixelMatrix(scvF0, scvPal, 2, true), compilePixelMatrix(scvF1, scvPal, 2, true)] };
    UNIT_SPRITES.firebat = { R: [compilePixelMatrix(fbF0, fbPal, 2, false), compilePixelMatrix(fbF0, fbPal, 2, false)], L: [compilePixelMatrix(fbF0, fbPal, 2, true), compilePixelMatrix(fbF0, fbPal, 2, true)] };
    UNIT_SPRITES.zergling = { R: [compilePixelMatrix(lingF0, lingPal, 2, false), compilePixelMatrix(lingF1, lingPal, 2, false)], L: [compilePixelMatrix(lingF0, lingPal, 2, true), compilePixelMatrix(lingF1, lingPal, 2, true)] };
    UNIT_SPRITES.hydralisk = { R: [compilePixelMatrix(hydraF0, hydraPal, 2, false), compilePixelMatrix(hydraF0, hydraPal, 2, false)], L: [compilePixelMatrix(hydraF0, hydraPal, 2, true), compilePixelMatrix(hydraF0, hydraPal, 2, true)] };
    UNIT_SPRITES.ultralisk = { R: [compilePixelMatrix(ultraF0, ultraPal, 2, false), compilePixelMatrix(ultraF0, ultraPal, 2, false)], L: [compilePixelMatrix(ultraF0, ultraPal, 2, true), compilePixelMatrix(ultraF0, ultraPal, 2, true)] };
    UNIT_SPRITES.drone = { R: [compilePixelMatrix(droneF0, dronePal, 2, false)], L: [compilePixelMatrix(droneF0, dronePal, 2, true)] };
  }

  // Pixel-art Isometric Building Baker (low-res 2x crisp pixel shading + dither + octagons!)
  function bakeBuildingSprites() {
    const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * 2, y * 2, w * 2, h * 2); };
    const plate = (c, x, y, w, h, hi, mid, lo) => {
      px(c, x - 1, y - 1, w + 2, h + 2, '#10141a');
      px(c, x, y, w, h, mid);
      px(c, x, y, w - 1, 1, hi); px(c, x, y, 1, h - 1, hi);
      px(c, x, y + h - 1, w, 1, lo); px(c, x + w - 1, y, 1, h, lo);
    };

    // Command Center (64x54 logical px -> 128x108)
    {
      const cv = makeCanvas(128, 108), c = cv.getContext('2d');
      // 4 angled thrusters
      [[4, 6], [48, 6], [4, 38], [48, 38]].forEach(([x, y]) => {
        plate(c, x, y, 12, 10, '#8896a6', '#4a5664', '#1d242c');
        px(c, x + 2, y + 7, 8, 2, '#e8b828');
      });
      // Octagonal Armored Hull
      plate(c, 10, 8, 44, 38, '#b4c2d0', '#6a7888', '#2c3642');
      // Dithered metallic ribs
      for (let i = 0; i < 10; i++) px(c, 12 + i * 4, 12, 2, 2, '#3a4654');
      // Team Blue Wing Plates
      plate(c, 13, 11, 38, 6, '#74b8ff', '#226ce4', '#103478');
      plate(c, 12, 28, 9, 10, '#74b8ff', '#226ce4', '#103478');
      plate(c, 43, 28, 9, 10, '#74b8ff', '#226ce4', '#103478');
      // Upper Command Bridge + Glowing Cyan Windows
      plate(c, 19, 16, 26, 16, '#cdd9e6', '#7c8b9c', '#384452');
      px(c, 22, 20, 20, 5, '#121c26');
      px(c, 23, 21, 5, 3, '#58f4ff'); px(c, 30, 21, 4, 3, '#58f4ff'); px(c, 36, 21, 5, 3, '#58f4ff');
      // SCV Docking Ramp with Hazard Stripes
      plate(c, 22, 34, 20, 12, '#6c7a88', '#303a44', '#141a20');
      px(c, 24, 36, 16, 7, '#0c1016');
      for (let i = 0; i < 6; i++) px(c, 23 + i * 3, 44, 2, 2, i % 2 === 0 ? '#f0c028' : '#14181e');
      SPRITES.cc = cv;
    }

    // Supply Depot (44x36 logical px -> 88x72) — Faithful to Lost Temple screenshot!
    {
      const cv = makeCanvas(88, 72), c = cv.getContext('2d');
      plate(c, 4, 8, 36, 22, '#92a0ae', '#525e6c', '#222a34');
      plate(c, 6, 10, 14, 16, '#c2ceda', '#768494', '#36404c');
      plate(c, 24, 10, 14, 16, '#c2ceda', '#768494', '#36404c');
      plate(c, 14, 4, 16, 11, '#74b8ff', '#226ce4', '#103478');
      px(c, 11, 21, 22, 7, '#101a14');
      for (let i = 0; i < 6; i++) px(c, 13 + i * 3, 22, 2, 5, '#48e840');
      px(c, 7, 27, 6, 2, '#f0c028'); px(c, 31, 27, 6, 2, '#f0c028');
      SPRITES.depot = cv;
    }

    // Barracks (56x48 logical px -> 112x96)
    {
      const cv = makeCanvas(112, 96), c = cv.getContext('2d');
      [[4, 31], [43, 31], [6, 8], [42, 8]].forEach(([x, y]) => plate(c, x, y, 9, 10, '#7c8a98', '#3e4854', '#181e26'));
      plate(c, 9, 7, 38, 32, '#9aa8b8', '#566474', '#26303c');
      plate(c, 12, 5, 14, 17, '#c8d4e0', '#7e8c9c', '#3c4654');
      plate(c, 30, 5, 14, 17, '#c8d4e0', '#7e8c9c', '#3c4654');
      plate(c, 12, 22, 32, 6, '#74b8ff', '#226ce4', '#103478');
      px(c, 19, 29, 18, 10, '#10161e');
      px(c, 21, 30, 14, 2, '#f8cc38');
      px(c, 12, 31, 4, 3, '#48f858'); px(c, 40, 31, 4, 3, '#48f858');
      SPRITES.barracks = cv;
    }

    // Refinery (48x38 logical px -> 96x76)
    {
      const cv = makeCanvas(96, 76), c = cv.getContext('2d');
      plate(c, 5, 7, 38, 26, '#8492a0', '#485460', '#1e242c');
      plate(c, 8, 5, 16, 24, '#b0becb', '#6a7886', '#303844');
      plate(c, 9, 6, 14, 5, '#74b8ff', '#226ce4', '#103478');
      plate(c, 26, 9, 13, 19, '#74ff84', '#26a83c', '#124c1e');
      px(c, 28, 11, 3, 12, '#c8ffc8');
      SPRITES.refinery = cv;
    }

    // Factory (58x48 logical px -> 116x96)
    {
      const cv = makeCanvas(116, 96), c = cv.getContext('2d');
      plate(c, 6, 7, 46, 35, '#929aa4', '#505862', '#222830');
      plate(c, 9, 4, 11, 14, '#6e7680', '#383e46', '#161a20');
      px(c, 11, 6, 7, 7, '#0c1014');
      plate(c, 23, 8, 25, 18, '#e89c40', '#9c5c1e', '#4c2c0e');
      px(c, 27, 12, 17, 4, '#ffe878');
      plate(c, 11, 29, 36, 7, '#74b8ff', '#226ce4', '#103478');
      SPRITES.factory = cv;
    }

    // Bunker (38x32 logical px -> 76x64)
    {
      const cv = makeCanvas(76, 64), c = cv.getContext('2d');
      plate(c, 4, 5, 30, 23, '#94a0ae', '#525c68', '#242b34');
      plate(c, 8, 3, 22, 17, '#b4c0ce', '#6c7886', '#343c46');
      plate(c, 11, 5, 16, 4, '#74b8ff', '#226ce4', '#103478');
      px(c, 7, 16, 24, 4, '#0c1016');
      px(c, 11, 17, 3, 2, '#f8cc30'); px(c, 24, 17, 3, 2, '#f8cc30');
      SPRITES.bunker = cv;
    }

    // Zerg Hatchery / Pool / Hydraden / Sunken (organic pixel chitin shading)
    {
      const cv = makeCanvas(128, 104), c = cv.getContext('2d');
      c.fillStyle = '#240c1e'; c.beginPath(); c.ellipse(64, 56, 58, 44, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6a2e4c'; c.beginPath(); c.ellipse(64, 52, 52, 38, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#924868'; c.beginPath(); c.ellipse(58, 44, 38, 26, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#381428'; c.lineWidth = 4;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(64 + i * 16, 52, 22, 0.3, Math.PI - 0.3); c.stroke(); }
      c.fillStyle = '#e02838';
      c.beginPath(); c.ellipse(34, 38, 12, 9, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(94, 38, 12, 9, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ff7880'; px(c, 15, 17, 3, 2, '#ff8088'); px(c, 45, 17, 3, 2, '#ff8088');
      c.fillStyle = '#180614'; c.beginPath(); c.ellipse(64, 56, 20, 13, 0, 0, Math.PI * 2); c.fill();
      SPRITES.hatchery = cv;
    }
    {
      const cv = makeCanvas(92, 76), c = cv.getContext('2d');
      c.fillStyle = '#301226'; c.beginPath(); c.ellipse(46, 40, 42, 32, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#723454'; c.beginPath(); c.ellipse(46, 38, 36, 27, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#249c28'; c.beginPath(); c.ellipse(46, 38, 24, 18, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#7cff64'; c.beginPath(); c.ellipse(40, 34, 10, 6, 0, 0, Math.PI * 2); c.fill();
      SPRITES.pool = cv;
    }
    {
      const cv = makeCanvas(92, 76), c = cv.getContext('2d');
      c.fillStyle = '#321228'; c.beginPath(); c.ellipse(46, 42, 40, 30, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#7c3c5a'; c.beginPath(); c.ellipse(46, 38, 34, 24, 0, 0, Math.PI * 2); c.fill();
      px(c, 14, 6, 4, 14, '#d4c090'); px(c, 27, 5, 4, 15, '#d4c090'); px(c, 21, 9, 4, 11, '#b8a474');
      px(c, 18, 18, 10, 5, '#e02838');
      SPRITES.hydraden = cv;
    }
    {
      const cv = makeCanvas(72, 62), c = cv.getContext('2d');
      c.fillStyle = '#301024'; c.beginPath(); c.ellipse(36, 34, 30, 23, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#78304e'; c.beginPath(); c.ellipse(36, 31, 24, 18, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#cc2838'; c.beginPath(); c.ellipse(36, 28, 14, 11, 0, 0, Math.PI * 2); c.fill();
      px(c, 16, 4, 3, 10, '#f4e49c');
      SPRITES.sunken = cv;
    }
  }

  /* ============================================================
     4. PIXEL-ART 1998 TERRAN CONSOLE CHASSIS RENDERER
     ============================================================ */
  function renderConsoleChassis() {
    const bg = document.getElementById('console-bg-canvas');
    const shell = document.getElementById('console-shell');
    const W = Math.max(320, shell.clientWidth);
    const H = shell.clientHeight;
    bg.width = W; bg.height = H;
    const c = bg.getContext('2d');
    c.clearRect(0, 0, W, H);

    const mobile = W <= 720;
    const leftW = mobile ? 116 : 166;
    const rightW = mobile ? 176 : 218;
    const centerTop = mobile ? 40 : 48; // Dipped center bay!
    const slope = 26;

    // 1. Sculpted Metallic Polygon Silhouette (Authentic 1998 Terran Console Shape!)
    c.beginPath();
    c.moveTo(0, 6);
    c.lineTo(leftW - 4, 6);
    c.lineTo(leftW + slope, centerTop);
    c.lineTo(W - rightW - slope, centerTop);
    c.lineTo(W - rightW + 4, 6);
    c.lineTo(W, 6);
    c.lineTo(W, H);
    c.lineTo(0, H);
    c.closePath();

    const grad = c.createLinearGradient(0, 0, 0, H);
    if (G.race === 'protoss') {
      grad.addColorStop(0, '#a88430');
      grad.addColorStop(0.18, '#684e1c');
      grad.addColorStop(0.55, '#3c2c12');
      grad.addColorStop(1, '#1c1408');
    } else if (G.race === 'zerg') {
      grad.addColorStop(0, '#783856');
      grad.addColorStop(0.18, '#4e2038');
      grad.addColorStop(0.55, '#301222');
      grad.addColorStop(1, '#180812');
    } else {
      grad.addColorStop(0, '#5a728e');
      grad.addColorStop(0.16, '#2e4158');
      grad.addColorStop(0.55, '#1e2c3e');
      grad.addColorStop(1, '#0e1520');
    }
    c.fillStyle = grad;
    c.fill();

    // Subtle horizontal metallic brushed-steel scanlines
    c.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 8; y < H; y += 4) c.fillRect(0, y, W, 1);

    // 2. Brass-Gold Sculpted Bevel Rim along top silhouette!
    c.strokeStyle = G.race === 'protoss' ? '#58f0ff' : G.race === 'zerg' ? '#c86488' : '#e0be4c';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, 6);
    c.lineTo(leftW - 4, 6);
    c.lineTo(leftW + slope, centerTop);
    c.lineTo(W - rightW - slope, centerTop);
    c.lineTo(W - rightW + 4, 6);
    c.lineTo(W, 6);
    c.stroke();

    // Inner bright steel highlight under brass rim
    c.strokeStyle = '#8aa8c8';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(0, 10);
    c.lineTo(leftW - 6, 10);
    c.lineTo(leftW + slope - 1, centerTop + 4);
    c.lineTo(W - rightW - slope + 1, centerTop + 4);
    c.lineTo(W - rightW + 6, 10);
    c.lineTo(W, 10);
    c.stroke();

    // 3. Rivets & Armored Seams
    const rivets = [
      [10, 14], [leftW - 14, 14], [leftW + slope + 10, centerTop + 10],
      [W - rightW - slope - 10, centerTop + 10], [W - rightW + 14, 14], [W - 10, 14]
    ];
    rivets.forEach(([rx, ry]) => {
      c.fillStyle = '#0b1018'; c.fillRect(rx - 2, ry - 2, 5, 5);
      c.fillStyle = '#c8a848'; c.fillRect(rx - 1, ry - 1, 3, 3);
    });
  }

  /* ============================================================
     5. YELLOW-ON-BLACK PIXEL COMMAND ICONS (ZERO EMOJI)
     ============================================================ */
  function drawPixelCommandIcon(canvasEl, kind) {
    const c = canvasEl.getContext('2d');
    const w = canvasEl.width, h = canvasEl.height;
    c.fillStyle = '#050a08'; c.fillRect(0, 0, w, h);
    const artKey = kind === 'siege' ? 'tank_siege' : kind;
    if (ART_IMG[artKey]) {
      const img = ART_IMG[artKey];
      const sc = Math.min((w - 4) / img.width, (h - 2) / img.height);
      const dw = Math.round(img.width * sc), dh = Math.round(img.height * sc);
      c.drawImage(img, Math.floor((w - dw) / 2), Math.floor((h - dh) / 2), dw, dh);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgba(255, 200, 48, 0.32)';
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'source-over';
      return;
    }
    const hi = '#ffe848', mid = '#c89018';
    c.fillStyle = hi; c.strokeStyle = hi; c.lineWidth = 2;

    if (kind === 'move') {
      c.beginPath(); c.moveTo(6, 14); c.lineTo(24, 14); c.stroke();
      c.beginPath(); c.moveTo(18, 8); c.lineTo(26, 14); c.lineTo(18, 20); c.fill();
    } else if (kind === 'stop') {
      c.fillStyle = mid; c.fillRect(9, 6, 14, 16);
      c.fillStyle = hi; c.fillRect(10, 4, 3, 10); c.fillRect(14, 3, 3, 11); c.fillRect(18, 4, 3, 10); c.fillRect(10, 12, 12, 10);
    } else if (kind === 'attack') {
      c.strokeStyle = '#ff4c3c';
      c.beginPath(); c.arc(16, 14, 8, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(16, 3); c.lineTo(16, 25); c.moveTo(5, 14); c.lineTo(27, 14); c.stroke();
    } else if (kind === 'patrol') {
      c.strokeStyle = '#60e8ff';
      c.beginPath(); c.moveTo(6, 10); c.lineTo(24, 10); c.moveTo(26, 18); c.lineTo(8, 18); c.stroke();
      c.fillStyle = '#60e8ff';
      c.beginPath(); c.moveTo(20, 6); c.lineTo(26, 10); c.lineTo(20, 14); c.fill();
      c.beginPath(); c.moveTo(12, 14); c.lineTo(6, 18); c.lineTo(12, 22); c.fill();
    } else if (kind === 'hold') {
      c.fillStyle = mid; c.fillRect(9, 5, 14, 15);
      c.fillStyle = hi; c.fillRect(11, 7, 10, 10);
      c.fillStyle = '#081218'; c.fillRect(14, 9, 4, 6);
    } else if (kind === 'stim') {
      c.fillStyle = '#ff4030'; c.fillRect(12, 4, 8, 18);
      c.fillStyle = '#fff080'; c.fillRect(14, 6, 4, 10);
      c.fillStyle = '#b0c4d8'; c.fillRect(15, 22, 2, 4);
    } else if (kind === 'repair') {
      c.strokeStyle = '#80f0ff'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(8, 21); c.lineTo(22, 7); c.stroke();
      c.fillStyle = hi; c.fillRect(19, 4, 7, 7);
    } else if (kind === 'upgrade') {
      c.fillStyle = '#58f858';
      c.beginPath(); c.moveTo(16, 4); c.lineTo(26, 14); c.lineTo(20, 14); c.lineTo(20, 24); c.lineTo(12, 24); c.lineTo(12, 14); c.lineTo(6, 14); c.closePath(); c.fill();
    } else if (kind === 'gather') {
      c.fillStyle = '#48d8ff'; c.fillRect(10, 12, 12, 11); c.fillRect(13, 6, 6, 16);
      c.fillStyle = '#c8f8ff'; c.fillRect(14, 7, 2, 9);
    } else if (kind === 'build') {
      c.fillStyle = mid; c.fillRect(6, 20, 20, 4);
      c.fillStyle = hi; c.fillRect(8, 6, 4, 15); c.fillRect(8, 6, 16, 3); c.fillRect(21, 9, 2, 7);
    } else if (kind === 'scv') {
      c.fillStyle = mid; c.fillRect(9, 9, 14, 12);
      c.fillStyle = hi; c.fillRect(11, 7, 10, 6);
      c.fillStyle = '#50e8ff'; c.fillRect(13, 9, 6, 3);
      c.fillStyle = hi; c.fillRect(6, 13, 4, 7); c.fillRect(22, 13, 4, 7);
    } else if (kind === 'marine') {
      c.fillStyle = mid; c.fillRect(8, 12, 16, 12);
      c.fillStyle = hi; c.fillRect(11, 5, 10, 9);
      c.fillStyle = '#203848'; c.fillRect(12, 8, 8, 4);
      c.fillStyle = '#58f0ff'; c.fillRect(13, 9, 6, 2);
    } else if (kind === 'firebat') {
      c.fillStyle = '#d84820'; c.fillRect(8, 12, 16, 12);
      c.fillStyle = hi; c.fillRect(11, 5, 10, 9);
      c.fillStyle = '#ff7820'; c.fillRect(5, 10, 4, 8); c.fillRect(23, 10, 4, 8);
    } else if (kind === 'tank') {
      c.fillStyle = mid; c.fillRect(5, 16, 22, 7);
      c.fillStyle = hi; c.fillRect(9, 10, 14, 8); c.fillRect(18, 11, 10, 3);
    } else if (kind === 'siege') {
      c.fillStyle = mid; c.fillRect(4, 18, 6, 6); c.fillRect(22, 18, 6, 6);
      c.fillStyle = hi; c.fillRect(9, 12, 14, 10);
      c.strokeStyle = '#ff9830'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(16, 14); c.lineTo(27, 5); c.stroke();
    } else if (kind === 'depot') {
      c.fillStyle = mid; c.fillRect(6, 10, 20, 14);
      c.fillStyle = hi; c.fillRect(10, 7, 12, 6);
      c.fillStyle = '#48f848'; c.fillRect(9, 16, 14, 5);
    } else if (kind === 'barracks') {
      c.fillStyle = mid; c.fillRect(5, 8, 22, 16);
      c.fillStyle = hi; c.fillRect(7, 6, 8, 10); c.fillRect(17, 6, 8, 10);
      c.fillStyle = '#182430'; c.fillRect(12, 17, 8, 7);
    } else if (kind === 'refinery') {
      c.fillStyle = mid; c.fillRect(6, 9, 11, 15);
      c.fillStyle = '#48f858'; c.fillRect(18, 10, 8, 13);
    } else if (kind === 'bunker') {
      c.fillStyle = mid; c.fillRect(6, 11, 20, 12);
      c.fillStyle = hi; c.fillRect(9, 8, 14, 6);
      c.fillStyle = '#000'; c.fillRect(9, 16, 14, 3);
    } else if (kind === 'factory') {
      c.fillStyle = mid; c.fillRect(5, 10, 22, 14);
      c.fillStyle = hi; c.fillRect(7, 5, 5, 8); c.fillRect(14, 12, 11, 8);
    } else if (kind === 'cc') {
      c.fillStyle = mid; c.fillRect(5, 8, 22, 16);
      c.fillStyle = hi; c.fillRect(10, 11, 12, 9);
      c.fillStyle = '#58f0ff'; c.fillRect(12, 13, 8, 3);
    } else if (kind === 'cancel') {
      c.strokeStyle = '#ff4848'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(8, 7); c.lineTo(24, 21); c.moveTo(24, 7); c.lineTo(8, 21); c.stroke();
    }
  }

  /* ============================================================
     6. BADLANDS / LOST TEMPLE TERRAIN + ISOMETRIC CLIFFS
     ============================================================ */
  const terrainCanvas = makeCanvas(MAP_W, MAP_H);
  const tctx = terrainCanvas.getContext('2d');
  const miniTerrainCanvas = makeCanvas(138, 134);
  const mtctx = miniTerrainCanvas.getContext('2d');

  function mulberry32(a) {
    return function() {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function buildTerrain() {
    const rng = mulberry32(19980331);
    const tile = 16;
    const lowPal = ['#5c4932', '#55432d', '#644f36', '#4e3d28', '#6a543a'];
    const hiPal  = ['#745e41', '#6c573c', '#7c6546', '#665238', '#826b4b'];

    if (ART_IMG.terrain_tile) {
      const pat = tctx.createPattern(ART_IMG.terrain_tile, 'repeat');
      tctx.fillStyle = pat;
      tctx.fillRect(0, 0, MAP_W, MAP_H);
      // Apply 1998 Tileset Color Grading (Badlands / Ashworld Volcano / Iceworld Tundra)
      if (G.mapId === 'bgh') {
        tctx.fillStyle = 'rgba(26, 12, 18, 0.56)';
        tctx.fillRect(0, 0, MAP_W, MAP_H);
        // Glowing lava cracks in the Ashworld valley
        tctx.strokeStyle = 'rgba(255, 92, 24, 0.42)'; tctx.lineWidth = 5;
        for (let i = 0; i < 6; i++) {
          tctx.beginPath(); tctx.moveTo(850 + i * 110, 420); tctx.lineTo(940 + i * 95, 1380); tctx.stroke();
        }
      } else if (G.mapId === 'fighting_spirit') {
        tctx.fillStyle = 'rgba(110, 165, 210, 0.44)';
        tctx.fillRect(0, 0, MAP_W, MAP_H);
      } else {
        tctx.fillStyle = 'rgba(18, 12, 6, 0.24)';
        tctx.fillRect(0, 0, MAP_W, MAP_H);
      }
      tctx.save();
      tctx.beginPath();
      tctx.rect(0, 0, 740, 600);
      tctx.rect(MAP_W - 740, MAP_H - 600, 740, 600);
      tctx.clip();
      tctx.fillStyle = pat;
      tctx.fillRect(0, 0, MAP_W, MAP_H);
      tctx.fillStyle = 'rgba(255, 224, 170, 0.08)';
      tctx.fillRect(0, 0, MAP_W, MAP_H);
      tctx.restore();
    } else {
      for (let y = 0; y < MAP_H; y += tile) {
        for (let x = 0; x < MAP_W; x += tile) {
          const pal = getElevation(x + 8, y + 8) ? hiPal : lowPal;
          tctx.fillStyle = pal[Math.floor(rng() * pal.length)];
          tctx.fillRect(x, y, tile, tile);
        }
      }
    }
    for (let i = 0; i < 85; i++) {
      const cx = rng() * MAP_W, cy = rng() * MAP_H;
      tctx.fillStyle = rng() > 0.5 ? 'rgba(145, 118, 82, 0.22)' : 'rgba(38, 28, 18, 0.22)';
      tctx.beginPath(); tctx.ellipse(cx, cy, 24 + rng() * 68, 16 + rng() * 44, 0, 0, Math.PI * 2); tctx.fill();
    }

    function drawCliffRock(x, y, w, h) {
      tctx.fillStyle = 'rgba(12, 8, 4, 0.6)'; tctx.fillRect(x + 4, y + 8, w + 4, h + 6);
      tctx.fillStyle = '#3e3022'; tctx.fillRect(x, y, w, h);
      tctx.fillStyle = '#9e8868'; tctx.fillRect(x + 2, y + 1, w - 4, Math.max(4, Math.floor(h * 0.34)));
      tctx.fillStyle = '#c8b28e'; tctx.fillRect(x + 4, y + 2, w - 8, 3);
      tctx.fillStyle = '#261c12';
      for (let sx = x + 4; sx < x + w - 4; sx += 8) tctx.fillRect(sx, y + Math.floor(h * 0.4), 3, Math.floor(h * 0.5));
    }

    for (let x = 0; x <= 740; x += 28) if (!isOnRamp(x + 14, 600)) drawCliffRock(x, 582, 32, 36);
    for (let y = 0; y <= 600; y += 26) if (!isOnRamp(740, y + 13)) drawCliffRock(722, y, 36, 30);
    for (let x = MAP_W - 740; x <= MAP_W; x += 28) if (!isOnRamp(x + 14, MAP_H - 600)) drawCliffRock(x, MAP_H - 618, 32, 36);
    for (let y = MAP_H - 600; y <= MAP_H; y += 26) if (!isOnRamp(MAP_W - 740, y + 13)) drawCliffRock(MAP_W - 758, y, 36, 30);

    function drawRampSurface(cx, cy) {
      tctx.save(); tctx.translate(cx, cy); tctx.rotate(Math.PI / 4);
      tctx.fillStyle = 'rgba(132, 110, 80, 0.68)'; tctx.fillRect(-52, -74, 104, 148);
      tctx.fillStyle = 'rgba(56, 42, 28, 0.4)';
      for (let i = -60; i <= 60; i += 14) tctx.fillRect(-44, i, 88, 4);
      tctx.restore();
    }
    drawRampSurface(675, 560);
    drawRampSurface(MAP_W - 675, MAP_H - 560);

    const tx = MAP_W / 2, ty = MAP_H / 2;
    tctx.fillStyle = '#484034'; tctx.fillRect(tx - 104, ty - 78, 208, 156);
    tctx.strokeStyle = '#92846c'; tctx.lineWidth = 4; tctx.strokeRect(tx - 98, ty - 72, 196, 144);
    tctx.fillStyle = '#322c23';
    for (let r = -2; r <= 2; r++) {
      tctx.fillRect(tx - 74 + r * 32, ty - 52, 18, 18);
      tctx.fillRect(tx - 74 + r * 32, ty + 34, 18, 18);
    }
    tctx.strokeStyle = 'rgba(84, 224, 255, 0.34)'; tctx.lineWidth = 2;
    tctx.beginPath(); tctx.arc(tx, ty, 26, 0, Math.PI * 2); tctx.stroke();
    mtctx.clearRect(0, 0, 138, 134);
    mtctx.drawImage(terrainCanvas, 0, 0, MAP_W, MAP_H, 0, 0, 138, 134);
  }

  function drawHudIcons() {
    const mc = document.getElementById('ico-min').getContext('2d');
    mc.fillStyle = '#0e4870'; mc.fillRect(2, 6, 12, 9);
    mc.fillStyle = '#28a8f0'; mc.fillRect(3, 3, 5, 11); mc.fillRect(8, 4, 4, 10);
    mc.fillStyle = '#b4f4ff'; mc.fillRect(4, 2, 2, 7); mc.fillRect(9, 3, 2, 5);

    const gc = document.getElementById('ico-gas').getContext('2d');
    gc.fillStyle = '#145822'; gc.fillRect(2, 3, 12, 11);
    gc.fillStyle = '#38d848'; gc.fillRect(4, 2, 8, 10);
    gc.fillStyle = '#b0ffb0'; gc.fillRect(6, 4, 4, 4);

    const sc = document.getElementById('ico-sup').getContext('2d');
    sc.clearRect(0, 0, 16, 16);
    if (typeof G !== 'undefined' && G.race === 'protoss') {
      sc.fillStyle = '#8c6a24'; sc.fillRect(4, 2, 8, 12);
      sc.fillStyle = '#e0b848'; sc.fillRect(5, 3, 6, 10);
      sc.fillStyle = '#38d8ff'; sc.fillRect(6, 4, 4, 8);
      sc.fillStyle = '#c8ffff'; sc.fillRect(7, 5, 2, 4);
    } else if (typeof G !== 'undefined' && G.race === 'zerg') {
      sc.fillStyle = '#682444'; sc.fillRect(2, 3, 12, 10);
      sc.fillStyle = '#a84868'; sc.fillRect(4, 2, 8, 9);
      sc.fillStyle = '#ffe048'; sc.fillRect(4, 7, 2, 2); sc.fillRect(10, 7, 2, 2);
      sc.fillStyle = '#ff6848'; sc.fillRect(6, 11, 4, 3);
    } else {
      sc.fillStyle = '#48586a'; sc.fillRect(1, 5, 14, 9);
      sc.fillStyle = '#a8bad0'; sc.fillRect(3, 3, 10, 5);
      sc.fillStyle = '#2878f0'; sc.fillRect(5, 4, 6, 3);
      sc.fillStyle = '#50f850'; sc.fillRect(4, 10, 8, 3);
    }
  }

  /* ============================================================
     7. GAME STATE & CORE ENGINE
     ============================================================ */
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const miniCanvas = document.getElementById('minimap-canvas');
  const mctx = miniCanvas.getContext('2d');
  const wireCanvas = document.getElementById('wireframe-canvas');
  const wctx = wireCanvas.getContext('2d');
  const portCanvas = document.getElementById('portrait-canvas');
  const pctx = portCanvas.getContext('2d');

  const G = {
    running: false, paused: false, difficulty: 'standard', gameSpeed: 1.15, speedIdx: 1, alwaysHpBars: false, hpBarMode: 'damaged', edgeScroll: true, edgeScrollCandidate: '', edgeScrollSince: 0, edgeScrollArmed: false, mapViewportH: 0, mouseMovedAt: 0, mouseInViewport: false, miniDragging: false, camBookmarks: {}, baseCycleIdx: 0, prodCycleIdx: 0, idleCycleIdx: 0, mode2v2: false, spectator: false, templeActive: false, followId: null, macroCd: 0, chronoTimer: 0, timeline: [], lastSampleT: 0, allyAiTimer: 3, ally2v2Timer: 12, critters: [], weather: [], race: 'terran', aiRace: 'zerg', mapId: 'lost_temple', scenario: 'melee', surviveGoal: 0, apmEvents: [], peakApm: 0, totalActions: 0,
    time: 0, nextId: 1,
    minerals: 100, gas: 0, supplyUsed: 0, supplyMax: 18,
    upgrades: { atk: 0, arm: 0 }, cheats: { fogOff: false, god: false, fast: false },
    camX: 0, camY: 0, viewW: 800, viewH: 500,
    entities: [], resources: [], projectiles: [], particles: [], decals: [], floatTexts: [], ripples: [], miniPings: [], deathAnims: [], scans: [], nukes: [], storms: [], mines: [], plagues: [], swarms: [], dwebs: [], shake: 0, scanCd: 0, nukeCd: 0, activeSubType: null,
    selectedIds: new Set(), selectedResId: null,
    controlGroups: { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [] },
    lastGroupTap: { n: 0, time: 0 },
    cmdMode: 'normal', // normal | attack | patrol | repair | build
    buildSubMenu: false, pendingBuild: null,
    touchPanMode: false, miniShowTerrain: true, allyColorMode: false,
    fog: new Uint8Array(FOG_COLS * FOG_ROWS),
    keys: {},
    drag: { active: false, x1: 0, y1: 0, x2: 0, y2: 0, panning: false, startCamX: 0, startCamY: 0, startClientX: 0, startClientY: 0 },
    lastClick: { time: 0, id: null },
    mouseScreen: { x: -100, y: -100 },
    mouseClient: { x: -100, y: -100 },
    mouseWorld: { x: 0, y: 0 },
    ai: { minerals: 150, waveTimer: 32, waveCount: 0, prodTimer: 4, alertCooldown: 0, expanded: false, lastAlertX: 400, lastAlertY: 360 },
    stats: { trained: 0, lost: 0, killed: 0, mined: 0 },
    rafId: null, lastTs: 0, fps: 60, portraitTick: 0, portraitTalk: 0
  };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  const EDGE_SCROLL_ZONE_PX = 16;
  const EDGE_SCROLL_BOTTOM_ZONE_PX = 12;
  const EDGE_SCROLL_BOTTOM_DWELL_MS = 140;
  const EDGE_SCROLL_RAMP_MS = 50;
  const EDGE_SCROLL_SPEED_PX_PER_SEC = 760;
  function getMapViewportHeight() {
    const rect = canvas.getBoundingClientRect();
    const consoleRect = document.getElementById('console-shell')?.getBoundingClientRect();
    if (rect.height > 0 && consoleRect && consoleRect.height > 0) {
      return clamp((Math.min(rect.bottom, consoleRect.top) - rect.top) * (G.viewH / rect.height), 0, G.viewH);
    }
    return Math.max(0, G.viewH - 178);
  }
  function getMaxCameraY() {
    const mapH = G.mapViewportH || getMapViewportHeight();
    return Math.max(0, MAP_H - mapH);
  }
  const EDGE_HUD_BLOCK_SELECTOR = '#console-shell, #cg-tabs, #cmd-panel, .cmd-btn, #minimap-frame, #minimap-canvas, #info-panel, #portrait-col, #top-left-bar, #top-bar, #obs-panel, #mission-hud, #sandbox-bar, #edge-diag-panel, #overlay-screen, .modal, #cmd-tooltip, #cg-tooltip, #build-banner, #radio-sub, #alert-feed, #pause-banner, #cheat-bar, #nuke-banner, button, input, select, textarea, a, [role="button"]';
  const EDGE_POINTER_NONE_OVERLAY_IDS = ['cmd-tooltip', 'cg-tooltip', 'build-banner', 'radio-sub', 'alert-feed', 'pause-banner', 'nuke-banner'];
  function isPointerOverVisibleHudOverlay(clientX, clientY) {
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return false;
    const cRect = canvas.getBoundingClientRect();
    for (let i = 0; i < EDGE_POINTER_NONE_OVERLAY_IDS.length; i++) {
      const el = document.getElementById(EDGE_POINTER_NONE_OVERLAY_IDS[i]);
      if (!el || typeof el.getBoundingClientRect !== 'function') continue;
      if (el.style && el.style.display === 'none') continue;
      if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        const cs = window.getComputedStyle(el);
        if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      } else {
        const shown = !!(el.style && el.style.display && el.style.display !== 'none') ||
          !!(el.classList && el.classList.contains && el.classList.contains('visible'));
        if (!shown) continue;
      }
      const r = el.getBoundingClientRect();
      if (!r || r.width <= 0 || r.height <= 0) continue;
      if (cRect && cRect.width > 0 && cRect.height > 0 && r.width >= cRect.width - 2 && r.height >= cRect.height - 2) continue;
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) return true;
    }
    return false;
  }
  function getEdgeScrollCandidate(mapH) {
    const sx = G.mouseScreen.x, sy = G.mouseScreen.y;
    const effMapH = Math.max(0, Number.isFinite(mapH) ? mapH : getMapViewportHeight());
    // Strictly confine edge-scroll triggers to the playable map area [0..viewW] x [0..effMapH).
    // Moving or clicking anywhere inside #console-shell (sy >= effMapH) NEVER scrolls the camera.
    if (!G.mouseInViewport || sx < 0 || sx > G.viewW || sy < 0 || sy >= effMapH) return null;
    let dx = 0, dy = 0;
    if (sx <= EDGE_SCROLL_ZONE_PX) dx = -1;
    else if (sx >= G.viewW - EDGE_SCROLL_ZONE_PX) dx = 1;
    if (sy <= EDGE_SCROLL_ZONE_PX) dy = -1;
    else if (sy >= effMapH - EDGE_SCROLL_BOTTOM_ZONE_PX) dy = 1;
    if (!dx && !dy) return null;
    const hit = (typeof document.elementFromPoint === 'function') ? document.elementFromPoint(G.mouseClient.x, G.mouseClient.y) : null;
    if (hit && hit.closest && hit.closest(EDGE_HUD_BLOCK_SELECTOR)) return null;
    if (isPointerOverVisibleHudOverlay(G.mouseClient.x, G.mouseClient.y)) return null;
    return { dx, dy };
  }
  function getEdgeScrollHoldMs(candidateKey, now) {
    if (candidateKey !== G.edgeScrollCandidate) {
      G.edgeScrollCandidate = candidateKey;
      G.edgeScrollSince = now;
      G.edgeScrollArmed = !!candidateKey;
    }
    if (!candidateKey) return 0;
    return Math.max(0, now - G.edgeScrollSince);
  }
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
  function getEntity(id) { return G.entities.find(e => e.id === id) || null; }
  function getResource(id) { return G.resources.find(r => r.id === id) || null; }

  function loadCareer() {
    try {
      const d = JSON.parse(localStorage.getItem('sc1_web_career') || '{"wins":0,"bestScore":0,"bestApm":0,"cleared":[]}');
      if (!Array.isArray(d.cleared)) d.cleared = [];
      document.querySelectorAll('.scen-btn').forEach(btn => {
        const sc = btn.dataset.scen;
        if (sc !== 'melee' && d.cleared.includes(sc) && !btn.textContent.startsWith('★')) {
          btn.textContent = '★' + btn.textContent;
        }
      });
      const el = document.getElementById('career-badge');
      const rank = d.wins >= 10 || d.bestScore >= 35000 ? 'S 宗师' : d.wins >= 5 || d.bestScore >= 20000 ? 'A+' : d.wins >= 3 ? 'B+' : d.wins >= 1 ? 'C' : 'D-';
      if (el) el.textContent = `战网天梯 [${rank}] · 胜场 ${d.wins} · 最高分 ${d.bestScore.toLocaleString()} · 峰值 APM ${d.bestApm}`;
      const hb = document.getElementById('history-box');
      if (hb) hb.innerHTML = '<b>近期战网战绩（最近 5 局）：</b><br>' + (Array.isArray(d.history) && d.history.length ? d.history.join('<br>') : '暂无对战记录');
      return d;
    } catch (_) { return { wins: 0, bestScore: 0, bestApm: 0, cleared: [], history: [] }; }
  }
  function saveCareer(win, score, peakApm) {
    try {
      const d = loadCareer();
      if (win) { d.wins++; if (G.scenario !== 'melee' && !d.cleared.includes(G.scenario)) d.cleared.push(G.scenario); }
      if (score > d.bestScore) d.bestScore = score;
      if (peakApm > d.bestApm) d.bestApm = peakApm;
      if (!Array.isArray(d.history)) d.history = [];
      d.history.unshift(`${win ? '🏆胜' : '💀负'} | ${G.race[0].toUpperCase()}v${G.aiRace[0].toUpperCase()} | ${G.mapId} | ${score.toLocaleString()}分 | APM:${peakApm}`);
      d.history = d.history.slice(0, 5);
      localStorage.setItem('sc1_web_career', JSON.stringify(d));
      loadCareer();
    try {
      const sv = localStorage.getItem('sc1_web_vol');
      if (sv !== null) {
        const v = clamp(Number(sv), 0, 100);
        SFX.masterVol = v / 100;
        document.getElementById('vol-slider').value = v;
        document.getElementById('vol-val').textContent = v + '%';
      }
      const savedHp = localStorage.getItem('sc1_web_hp');
      if (savedHp === '1' || savedHp === 'always' || savedHp === 'friendly') {
        G.hpBarMode = savedHp === 'friendly' ? 'friendly' : 'always';
        G.alwaysHpBars = (G.hpBarMode === 'always');
        const b = document.getElementById('btn-hpbar');
        if (b) {
          b.textContent = G.hpBarMode === 'friendly' ? '血条:己方' : '血条:常显';
          b.classList.add('active');
          b.setAttribute('aria-pressed', 'true');
        }
      }
    } catch (_) {}
    } catch (_) {}
  }

  function recordAction() {
    if (!G.running || G.paused) return;
    const now = G.time;
    G.apmEvents.push(now);
    G.totalActions++;
    while (G.apmEvents.length > 0 && now - G.apmEvents[0] > 30) G.apmEvents.shift();
    const span = Math.max(6, Math.min(30, now));
    const curApm = Math.round((G.apmEvents.length / span) * 60);
    if (curApm > G.peakApm) G.peakApm = curApm;
    const el = document.getElementById('apm-badge');
    if (el) {
      el.textContent = `APM:${curApm}`;
      el.style.color = curApm >= 200 ? '#ff78ff' : curApm >= 120 ? '#ffe050' : curApm >= 60 ? '#78ff88' : '#8ab8dc';
    }
  }

  function flashResourceHud(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.color = '#ff4040';
    setTimeout(() => { el.style.color = ''; }, 450);
  }

  function addAlert(msg, type = 'info') {
    if (!G.alertHistory) G.alertHistory = []; G.runtimeErrors = G.runtimeErrors || [];
    G.alertHistory.push({ t: G.time || 0, msg: String(msg), type });
    if (G.alertHistory.length > 40) G.alertHistory.shift();
    const feed = document.getElementById('alert-feed');
    const div = document.createElement('div');
    div.className = 'alert-line' + (type === 'warn' ? ' warn' : type === 'danger' ? ' danger' : '');
    div.textContent = msg;
    if (G.ai && G.ai.lastAlertX) {
      div.style.pointerEvents = 'auto'; div.style.cursor = 'pointer';
      div.title = '点击定位至最近事件地点 (Space)';
      div.addEventListener('click', () => { centerCameraOn(G.ai.lastAlertX, G.ai.lastAlertY); SFX.click(); });
    }
    feed.appendChild(div);
    while (feed.children.length > 4) feed.removeChild(feed.firstChild);
    setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 4200);
  }

  const RADIO_QUOTES = {
    scv: ['"SCV good to go, sir!"', '"Roger that."', '"Orders received."', '"In the rear with the gear!"'],
    marine: ['"You wanna piece of me, boy?"', '"Jacked up and good to go!"', '"Gimme somethin\' to shoot!"', '"Rock & Roll!"'],
    firebat: ['"Need a light?"', '"Fire it up!"', '"Wanna turn up the heat?"'],
    medic: ['"Prepped and ready!"', '"State the nature of your medical emergency."', '"On my way."'],
    tank: ['"Ready to roll out!"', '"Proceedin\'!"', '"Destination?"', '"Delighted to, sir!"'],
    ghost: ['"Somebody call for an exterminator?"', '"Ghost reportin\'."', '"Never know what hit \'em."', '"I\'m gone."'],
    dropship: ['"In the pipe, five by five."', '"Can I take your order?"', '"Strap yourselves in, boys!"'],
    vessel: ['"Explorer reporting."', '"Receiving transmission."', '"Who set all these lab monkeys free?"'],
    goliath: ['Goliath online.', 'Go ahead, TACCOM.', 'Channel open.'],
    wraith: ['Wraith awaiting launch orders.', 'Standing by.', 'Cloaking engaged.'],
    valkyrie: ['Valkyrie standing by.', 'Halo rockets armed.', 'Airspace clear.'],
    arbiter: ['We feel your presence.', 'Warp field stabilized.', 'Judicator standing by.'],
    corsair: ['It is a good day to die.', 'Ready for battle.', 'Disruption web charged.'],
    scout: ['Teleport successful.', 'Awaiting your command.', 'Commencing attack run.'],
    darkarchon: ['We are as one.', 'Must consume...', 'Thoughts in chaos.'],
    reaver: ['[金甲虫低鸣：圣甲虫装填完毕...]', '[重型装甲推进中...]'],
    defiler: ['[虫群低吼：黑暗虫群已就绪...]', '[虫族低语：吞噬一切血肉...]'],
    battlecruiser: ['"Battlecruiser operational."', '"Set a course."', '"Take it slow."', '"All crews reporting."'],
    cc: ['"Command Center online."'],
    barracks: ['"Barracks ready for troop deployment."'],
    factory: ['"Factory online."'],
    starport: ['"Starport flight deck clear."'],
    probe: ['"En Taro Adun!"', '"Warp field stabilized."'],
    zealot: ['"My life for Aiur!"', '"En Taro Adun!"', '"For Adun!"'],
    dragoon: ['"I have returned."', '"Receiving."', '"Commencing."'],
    observer: ['"Observing..."', '"Sensors online."', '"Scanning sector."'],
    carrier: ['"Carrier has arrived."', '"Instructions?"', '"Affirmative."'],
    nexus: ['"En Taro Adun, Executor."'],
    gateway: ['"Gateway online."'],
    vulture: ['"Alright! Bring it on!"', '"I read you, sir."', '"Something you wanted?"'],
    templar: ['"Khassar de templari!"', '"Your thoughts?"', '"Merge complete."'],
    darktemplar: ['"Adun Toridas."', '"From the shadows I come."', '"Zerashk gulida."'],
    archon: ['"Power overwhelming!"', '"We burn!"', '"The merging is complete!"'],
    zergling: ['"*Chittering roar*"', '"*Claw hiss*"'],
    mutalisk: ['"*Wing shriek*"', '"*Acidic screech*"'],
    ultralisk: ['"*Thundering roar*"', '"*Kaiser blade screech*"'],
    lurker: ['"*Subterranean hiss*"']
  };
  let _radioSubTimer = null;
  function showRadioSubtitle(speaker, text) {
    const el = document.getElementById('radio-sub');
    if (!el || !text) return;
    const borderCol = G.race === 'protoss' ? '#58f0ff' : (G.race === 'zerg' ? '#d868ff' : '#48e868');
    el.style.borderColor = borderCol;
    el.innerHTML = `<span class="rs-spk">📻 [${speaker}]</span><span>${text}</span>`;
    el.style.display = 'block';
    if (_radioSubTimer) clearTimeout(_radioSubTimer);
    _radioSubTimer = setTimeout(() => { el.style.display = 'none'; }, 2600);
  }
  let _lastVoiceEntId = null, _voiceClickStreak = 0, _lastVoiceTs = 0;
  function playRadioQuote(ent, category = 'what') {
    if (!ent || ent.team !== TEAM_PLAYER) return;
    let cat = category || 'what';
    const now = performance.now();
    if (cat === 'what') {
      if (_lastVoiceEntId === ent.id && (now - _lastVoiceTs) < 4200) _voiceClickStreak++;
      else { _lastVoiceEntId = ent.id; _voiceClickStreak = 1; }
      _lastVoiceTs = now;
      if (_voiceClickStreak >= 4) cat = 'pissed';
    }
    SFX.playUnitVoice(ent.type, cat, 0.85);
    const list = RADIO_QUOTES[ent.type];
    if (!list) return;
    const q = list[Math.floor(Math.random() * list.length)];
    showRadioSubtitle(ent.def.cn, q);
    addAlert(`[通讯] ${ent.def.cn}: ${q}`, 'info');
  }

  function spawnEntity(typeId, x, y, team, underConstruction = false) {
    const def = DEFS[typeId];
    const ent = {
      id: G.nextId++, type: typeId, def, team, x, y,
      hp: underConstruction ? Math.max(10, def.maxHp * 0.12) : def.maxHp,
      maxHp: def.maxHp, shield: underConstruction ? 0 : (def.maxShield || 0), maxShield: def.maxShield || 0, shieldDelay: 0, mp: def.maxMp ? Math.floor(def.maxMp * 0.6) : 0, maxMp: def.maxMp || 0, minesLeft: def.minesMax || 0, interceptors: typeId === 'carrier' ? 4 : 0, larvaCount: typeId === 'hatchery' ? (underConstruction ? 0 : 3) : 0, larvaTimer: 0, eggs: [], stormCd: 0, recallCd: 0, plagueCd: 0, swarmCd: 0, empCd: 0, matrixTimer: 0, stasisTimer: 0, irradiateTimer: 0, arbiterCloak: false, ensnareTimer: 0, parasited: false, lockdownTimer: 0, blinded: false, isHallucination: false, timedLife: 0,
      angle: team === TEAM_PLAYER ? 0.65 : Math.PI + 0.65,
      turretAngle: team === TEAM_PLAYER ? 0.65 : Math.PI + 0.65,
      state: 'idle', // idle, move, hold, patrol, attack, attackMove, gather, returnCargo, build, repair
      tx: x, ty: y,
      patrolAx: x, patrolAy: y, patrolBx: x, patrolBy: y, patrolDir: 1,
      waypoints: [],
      targetId: null, resId: null,
      cargoType: null, cargoAmt: 0, gatherTimer: 0, cd: 0,
      walkPhase: Math.random() * 6, walkAnimTime: 0, attackAnimTime: 0, kills: 0,
      stimTimer: 0, cloakTimer: 0, sieged: false, siegeTrans: 0, yamatoCd: 0, healTargetId: null, lifted: false, burrowed: false, recoil: 0, cargo: [],
      queue: [], prodProgress: 0,
      rallyX: x + (team === TEAM_PLAYER ? 76 : -76),
      rallyY: y + (team === TEAM_PLAYER ? 64 : -64),
      rallyResId: null,
      underConstruction, buildProgress: underConstruction ? 0 : 1,
      buildTargetId: null, buildOrbit: Math.random() * 6.28, flash: 0, targetFlash: 0, selPulse: 0
    };
    G.entities.push(ent);
    return ent;
  }
  function startEntityAttackAnimation(entity) {
    if (!entity) return;
    entity.recoil = 1;
    entity.attackAnimTime = 0;
    entity.attackAnimActive = true;
  }
  function getEntityAttackClipDuration(e) {
    if (!e) return 0.22;
    const sheetLookupKey = (e.type === 'tank' && e.sieged) ? 'tank_siege' : e.type;
    const sheetBundle = (typeof ART_SHEET !== 'undefined') ? (ART_SHEET[sheetLookupKey] || (sheetLookupKey === 'tank_siege' ? ART_SHEET.tank : null)) : null;
    const attackSheet = sheetBundle && !sheetBundle.img ? sheetBundle.attack : null;
    if (attackSheet && attackSheet.img) {
      const attackFps = (Number.isFinite(attackSheet.fps) && attackSheet.fps > 0) ? attackSheet.fps : 12;
      return Math.max(0.001, (Number(attackSheet.frames) || 1) / attackFps);
    }
    return 0.22;
  }
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function getEntityDeathClipDuration(e) {
    const key = e && e.type ? ((e.type === 'tank' && e.sieged) ? 'tank_siege' : e.type) : null;
    const dSheet = (key && typeof ART_SHEET !== 'undefined') ? ((ART_SHEET[key] && ART_SHEET[key].death) || (key === 'tank_siege' && ART_SHEET.tank ? ART_SHEET.tank.death : null)) : null;
    if (dSheet && dSheet.img) {
      const dFps = (Number.isFinite(dSheet.fps) && dSheet.fps > 0) ? dSheet.fps : 12;
      return Math.max(0.001, (Number(dSheet.frames) || 1) / dFps);
    }
    return 0.56;
  }
  function resolveDeathAnimationFrame(da) {
    const key = da ? (da.sheetKey || da.type || null) : null;
    const dSheet = (key && typeof ART_SHEET !== 'undefined')
      ? ((ART_SHEET[key] && ART_SHEET[key].death) || (key === 'tank_siege' && ART_SHEET.tank ? ART_SHEET.tank.death : null))
      : null;
    if (!dSheet || !dSheet.img) return { hasSheet: false, hasMask: false };
    const dFrames = Math.max(1, dSheet.frames || 1);
    const dFps = (Number.isFinite(dSheet.fps) && dSheet.fps > 0) ? dSheet.fps : 12;
    const frameIdx = Math.min(dFrames - 1, Math.floor((Number(da.t) || 0) * dFps));
    const dRows = Math.max(1, dSheet.rows || 1);
    const dir = (dRows >= 8 && typeof resolveSpriteSheetDirection === 'function')
      ? resolveSpriteSheetDirection(Number.isFinite(da.angle) ? da.angle : 0, dRows)
      : { rowIdx: 0, mirrored: !!da.flip, direction32: 0 };
    const sc = (Number.isFinite(dSheet.scale) && dSheet.scale > 0) ? dSheet.scale : 1;
    const dw = Math.max(1, Math.round(dSheet.fw * sc));
    const dh = Math.max(1, Math.round(dSheet.fh * sc));
    const ox = Number.isFinite(dSheet.offsetX) ? dSheet.offsetX : 0;
    const oy = Number.isFinite(dSheet.offsetY) ? dSheet.offsetY : 0;
    return {
      hasSheet: true, hasMask: !!dSheet.maskImg, sheet: dSheet, frameIdx,
      rowIdx: dir.rowIdx, mirrored: !!dir.mirrored, direction32: dir.direction32,
      scale: sc, offsetX: ox, offsetY: oy,
      dw, dh, drawX: Math.floor(-dw / 2 + ox), drawY: Math.floor(-dh / 2 + oy)
    };
  }
  function resolveUnitAnimationState(e) {
    const sheetLookupKey = (e.type === 'tank' && e.sieged) ? 'tank_siege' : e.type;
    const movingIntent = e.state === 'move' || e.state === 'attackMove' || e.state === 'patrol' || e.state === 'gather' || e.state === 'returnCargo';
    const moving = (e.movedThisTick !== undefined) ? (!!e.movedThisTick || (movingIntent && e.movedThisTick !== false)) : movingIntent;
    const effAng = e.renderAngle !== undefined ? e.renderAngle : (e.angle || 0);
    const dir8 = ((Math.round(effAng / (Math.PI / 4)) % 8) + 8) % 8; // 0:E,1:SE,2:S,3:SW,4:W,5:NW,6:N,7:NE
    const facingNorth = (dir8 === 5 || dir8 === 6 || dir8 === 7);
    const stride = moving && !e.def.flying ? Math.sin(e.walkPhase * 2.4) : 0;
    const flip = (dir8 === 3 || dir8 === 4 || dir8 === 5);
    const fireFrame = e.recoil > 0.45 ? 2 : (e.recoil > 0.08 ? 1 : 0);
    const sheetBundle = (typeof ART_SHEET !== 'undefined') ? (ART_SHEET[sheetLookupKey] || (sheetLookupKey === 'tank_siege' ? ART_SHEET.tank : null)) : null;
    const attackSheet = sheetBundle && !sheetBundle.img ? sheetBundle.attack : null;
    const attackFps = (attackSheet && Number.isFinite(attackSheet.fps) && attackSheet.fps > 0) ? attackSheet.fps : 12;
    const attackDuration = (attackSheet && attackSheet.img) ? Math.max(0.001, (Number(attackSheet.frames) || 1) / attackFps) : 0;
    const attackElapsed = Number(e.attackAnimTime) || 0;
    const attackPlaying = !moving && (fireFrame > 0 || (!!e.attackAnimActive && attackDuration > 0 && attackElapsed < attackDuration));
    const animState = attackPlaying ? 'attack' : (moving ? 'walk' : 'idle');
    const sheet = sheetBundle
      ? (sheetBundle.img ? sheetBundle : (sheetBundle[animState] || sheetBundle.default || sheetBundle.idle || sheetBundle.walk || null))
      : null;
    const hasSpriteSheet = !!(sheet && sheet.img);
    const hasMask = !!(sheet && sheet.maskImg);
    const hasMultiFrameSheet = !!(hasSpriteSheet && sheet.frames >= 2);
    const sheetRows = (sheet && sheet.rows) ? sheet.rows : 1;
    const sheetDirection = resolveSpriteSheetDirection(effAng, sheetRows);
    const sc = (sheet && Number.isFinite(sheet.scale) && sheet.scale > 0) ? sheet.scale : 1;
    const dw = hasSpriteSheet ? Math.max(1, Math.round(sheet.fw * sc)) : 0;
    const dh = hasSpriteSheet ? Math.max(1, Math.round(sheet.fh * sc)) : 0;
    const ox = (sheet && Number.isFinite(sheet.offsetX)) ? sheet.offsetX : 0;
    const oy = (sheet && Number.isFinite(sheet.offsetY)) ? sheet.offsetY : 0;
    const drawX = hasSpriteSheet ? Math.floor(-dw / 2 + ox) : 0;
    const drawY = hasSpriteSheet ? Math.floor(-dh / 2 + oy) : 0;
    let frameIdx = 0;
    if (hasSpriteSheet) {
      const fTotal = Math.max(1, sheet.frames || 1);
      const sheetFps = (Number.isFinite(sheet.fps) && sheet.fps > 0) ? sheet.fps : 12;
      if (animState === 'attack') {
        frameIdx = sheetBundle && sheetBundle.attack
          ? Math.min(fTotal - 1, Math.floor(attackElapsed * sheetFps))
          : (fTotal - 1);
      } else if (animState === 'walk') {
        frameIdx = Math.floor((Number(e.walkAnimTime) || 0) * sheetFps) % fTotal;
      } else {
        frameIdx = fTotal >= 2 ? (Math.floor((G.time || 0) * sheetFps + (e.id || 0)) % fTotal) : 0;
      }
    }
    return {
      animState, sheet, sheetBundle, hasSpriteSheet, hasMultiFrameSheet, hasMask, frameIdx,
      rowIdx: sheetDirection.rowIdx, mirrored: sheetDirection.mirrored, direction32: sheetDirection.direction32,
      scale: sc, offsetX: ox, offsetY: oy, dw, dh, drawX, drawY,
      effAng, dir8, facingNorth, flip, moving, stride, fireFrame
    };
  }
  function resolveBuildingAnimationState(e) {
    const bBundle = (typeof ART_SHEET !== 'undefined' && e && e.type) ? ART_SHEET[e.type] : null;
    const attackSheet = bBundle && !bBundle.img ? bBundle.attack : null;
    const attackFps = (attackSheet && Number.isFinite(attackSheet.fps) && attackSheet.fps > 0) ? attackSheet.fps : 12;
    const attackDuration = (attackSheet && attackSheet.img) ? Math.max(0.001, (Number(attackSheet.frames) || 1) / attackFps) : 0;
    const attackElapsed = Number(e && e.attackAnimTime) || 0;
    const attackPlaying = ((Number(e && e.recoil) || 0) > 0.08) || (!!(e && e.attackAnimActive) && attackDuration > 0 && attackElapsed < attackDuration);
    const animState = attackPlaying ? 'attack' : ((e && e.lifted) ? 'walk' : 'idle');
    const sheet = bBundle ? (bBundle.img ? bBundle : (bBundle[animState] || bBundle.default || bBundle.idle || null)) : null;
    const hasSpriteSheet = !!(sheet && sheet.img);
    const hasMask = !!(sheet && sheet.maskImg);
    const effAng = (e && e.renderAngle !== undefined) ? e.renderAngle : ((e && e.angle) || 0);
    const sheetRows = (sheet && sheet.rows) ? sheet.rows : 1;
    const dir = (sheetRows >= 8 && typeof resolveSpriteSheetDirection === 'function')
      ? resolveSpriteSheetDirection(effAng, sheetRows)
      : { rowIdx: 0, mirrored: false, direction32: 0 };
    const sc = (sheet && Number.isFinite(sheet.scale) && sheet.scale > 0) ? sheet.scale : 1;
    const dw = hasSpriteSheet ? Math.max(1, Math.round(sheet.fw * sc)) : 0;
    const dh = hasSpriteSheet ? Math.max(1, Math.round(sheet.fh * sc)) : 0;
    const ox = (sheet && Number.isFinite(sheet.offsetX)) ? sheet.offsetX : 0;
    const oy = (sheet && Number.isFinite(sheet.offsetY)) ? sheet.offsetY : 0;
    const drawX = hasSpriteSheet ? Math.floor(-dw / 2 + ox) : 0;
    const drawY = hasSpriteSheet ? Math.floor(-dh / 2 + oy) : 0;
    let frameIdx = 0;
    if (hasSpriteSheet) {
      const fTotal = Math.max(1, sheet.frames || 1);
      const bFps = (Number.isFinite(sheet.fps) && sheet.fps > 0) ? sheet.fps : 12;
      if (animState === 'attack') {
        frameIdx = (bBundle && bBundle.attack) ? Math.min(fTotal - 1, Math.floor(attackElapsed * bFps)) : (fTotal - 1);
      } else if (animState === 'walk') {
        frameIdx = Math.floor((Number(e && e.walkAnimTime) || 0) * bFps) % fTotal;
      } else {
        frameIdx = fTotal >= 2 ? (Math.floor((G.time || 0) * bFps + ((e && e.id) || 0)) % fTotal) : 0;
      }
    }
    return {
      animState, sheet, sheetBundle: bBundle, hasSpriteSheet, hasMask, frameIdx,
      rowIdx: dir.rowIdx, mirrored: !!dir.mirrored, direction32: dir.direction32,
      scale: sc, offsetX: ox, offsetY: oy, dw, dh, drawX, drawY, effAng
    };
  }

  function spawnResource(kind, x, y, amount) {
    const res = { id: G.nextId++, kind, x, y, r: kind === 'mineral' ? 19 : 29, amount, maxAmount: amount, refineryId: null };
    G.resources.push(res);
    return res;
  }

  function initMatch(diff) {
    G.difficulty = diff || G.difficulty;
    document.body.dataset.race = G.race || 'terran';
    drawHudIcons();
    G.running = true; G.paused = false; syncPauseBanner(); G.time = 0; G.nextId = 1;
    G.minerals = 100; G.gas = 0; G.upgrades = { atk: 0, arm: 0 }; G.activeResearch = null; G.camBookmarks = {}; syncCamBookmarkBtns();
    G.entities = []; G.resources = []; G.projectiles = []; G.particles = []; G.decals = []; G.floatTexts = []; G.ripples = []; G.miniPings = []; G.deathAnims = []; G.scans = []; G.nukes = []; G.storms = []; G.mines = []; G.plagues = []; G.swarms = []; G.dwebs = []; G.shake = 0; G.scanCd = 0; G.nukeCd = 0; G.macroCd = 0; G.chronoTimer = 0;
    G.selectedIds.clear(); G.selectedResId = null;
    G.controlGroups = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [] };
    G.cmdMode = 'normal'; G.buildSubMenu = false; G.pendingBuild = null;
    G.fog.fill(0);
    G.stats = { trained: 0, lost: 0, killed: 0, mined: 0, gasMined: 0, built: 0, razed: 0, structLost: 0 }; G.alertHistory = []; G.timeline = []; G.lastSampleT = 0; G.allyAiTimer = 3; G.ally2v2Timer = 12;
    G.stats.timeline = []; G.miniOrderLine = null;
    G.weather = [];
    for (let i = 0; i < 42; i++) {
      G.weather.push({ x: Math.random() * 1400, y: Math.random() * 900, spd: 18 + Math.random() * 34, sz: 1 + Math.floor(Math.random() * 2) });
    } G.apmEvents = []; G.peakApm = 0; G.totalActions = 0;

    const diffCfg = { casual: { wave: 44, aiMin: 80 }, standard: { wave: 32, aiMin: 150 }, brutal: { wave: 22, aiMin: 260 } }[G.difficulty];
    G.ai = { minerals: diffCfg.aiMin, waveTimer: diffCfg.wave, waveCount: 0, prodTimer: 3.5, alertCooldown: 0, lastAlertX: 400, lastAlertY: 360, scanCd: 0, detCd: 0 };

    // Resources (BGH Rich Double-Minerals vs Standard 7-patch)
    const minCount = G.mapId === 'bgh' ? 10 : 7;
    if (G.mapId === 'bgh') G.minerals = 250;
    for (let i = 0; i < minCount; i++) {
      const ang = -2.55 + i * (1.9 / (minCount - 1));
      spawnResource('mineral', 225 + Math.cos(ang) * 148, 220 + Math.sin(ang) * 120, G.mapId === 'bgh' ? 5000 : 1500);
    }
    spawnResource('geyser', 130, 325, G.mapId === 'bgh' ? 5000 : 2500);

    for (let i = 0; i < 7; i++) {
      const ang = 0.68 + i * 0.27;
      spawnResource('mineral', MAP_W - 225 + Math.cos(ang) * 148, MAP_H - 220 + Math.sin(ang) * 120, 1500);
    }
    spawnResource('geyser', MAP_W - 130, MAP_H - 325, 2500);

    for (let i = 0; i < 5; i++) spawnResource('mineral', 130 + i * 38, MAP_H - 135 - (i % 2) * 18, 1500);
    spawnResource('geyser', 345, MAP_H - 180, 2500);
    for (let i = 0; i < 5; i++) spawnResource('mineral', MAP_W - 130 - i * 38, 135 + (i % 2) * 18, 1500);
    spawnResource('geyser', MAP_W - 345, 180, 2500);
    // High-Yield Rich Gold Minerals flanking the Central Xel'Naga Temple (+12/trip!)
    for (let i = 0; i < 3; i++) {
      const gm = spawnResource('mineral', MAP_W / 2 - 145 + i * 26, MAP_H / 2 + 105, 3000);
      gm.gold = true;
    }
    for (let i = 0; i < 3; i++) {
      const gm = spawnResource('mineral', MAP_W / 2 + 95 + i * 26, MAP_H / 2 - 105, 3000);
      gm.gold = true;
    }

    // Player Starting Base (Terran / Protoss / Zerg)
    let mainBase;
    if (G.race === 'zerg') {
      mainBase = spawnEntity('hatchery', 300, 265, TEAM_PLAYER);
      spawnEntity('pool', 455, 215, TEAM_PLAYER);
      spawnEntity('hydraden', 485, 330, TEAM_PLAYER);
      spawnEntity('overlord', 370, 210, TEAM_PLAYER);
      for (let i = 0; i < 4; i++) {
        const dr = spawnEntity('drone', 238 + i * 26, 342, TEAM_PLAYER);
        const m = findNearestResource(dr.x, dr.y, 'mineral');
        if (m) { dr.state = 'gather'; dr.resId = m.id; }
      }
      spawnEntity('zergling', 555, 405, TEAM_PLAYER);
      spawnEntity('zergling', 580, 395, TEAM_PLAYER);
      spawnEntity('hydralisk', 535, 365, TEAM_PLAYER);
    } else if (G.race === 'protoss') {
      mainBase = spawnEntity('nexus', 300, 265, TEAM_PLAYER);
      spawnEntity('pylon', 445, 210, TEAM_PLAYER);
      spawnEntity('gateway', 490, 325, TEAM_PLAYER);
      for (let i = 0; i < 4; i++) {
        const pr = spawnEntity('probe', 238 + i * 26, 342, TEAM_PLAYER);
        const m = findNearestResource(pr.x, pr.y, 'mineral');
        if (m) { pr.state = 'gather'; pr.resId = m.id; }
      }
      spawnEntity('zealot', 565, 405, TEAM_PLAYER);
      spawnEntity('dragoon', 540, 368, TEAM_PLAYER);
    } else {
      mainBase = spawnEntity('cc', 300, 265, TEAM_PLAYER);
      spawnEntity('depot', 455, 215, TEAM_PLAYER);
      spawnEntity('barracks', 480, 330, TEAM_PLAYER);
      const mainMins = G.resources.filter(r => r.kind === 'mineral' && r.x < 500 && r.y < 500);
      for (let i = 0; i < 4; i++) {
        const scv = spawnEntity('scv', 238 + i * 26, 342, TEAM_PLAYER);
        const m = mainMins[i] || findNearestResource(scv.x, scv.y, 'mineral');
        if (m) { scv.state = 'gather'; scv.resId = m.id; }
      }
      spawnEntity('marine', 560, 405, TEAM_PLAYER);
      spawnEntity('marine', 595, 385, TEAM_PLAYER);
      spawnEntity('medic', 540, 365, TEAM_PLAYER);
    }
    const cc = mainBase;
    renderConsoleChassis();

    // Enemy Starting Base (Protoss / Terran / Zerg AI)
    if (G.aiRace === 'protoss') {
      spawnEntity('nexus', MAP_W - 300, MAP_H - 265, TEAM_ENEMY);
      spawnEntity('pylon', MAP_W - 465, MAP_H - 225, TEAM_ENEMY);
      spawnEntity('gateway', MAP_W - 415, MAP_H - 385, TEAM_ENEMY);
      spawnEntity('cannon', MAP_W - 555, MAP_H - 420, TEAM_ENEMY);
      spawnEntity('cannon', MAP_W - 455, MAP_H - 505, TEAM_ENEMY);
      for (let i = 0; i < 4; i++) {
        const pr = spawnEntity('probe', MAP_W - 240 - i * 24, MAP_H - 335, TEAM_ENEMY);
        const m = findNearestResource(pr.x, pr.y, 'mineral');
        if (m) { pr.state = 'gather'; pr.resId = m.id; }
      }
      for (let i = 0; i < 3; i++) spawnEntity('zealot', MAP_W - 535 + i * 26, MAP_H - 465, TEAM_ENEMY);
      spawnEntity('dragoon', MAP_W - 585, MAP_H - 490, TEAM_ENEMY);
    } else if (G.aiRace === 'terran') {
      spawnEntity('cc', MAP_W - 300, MAP_H - 265, TEAM_ENEMY);
      spawnEntity('depot', MAP_W - 465, MAP_H - 225, TEAM_ENEMY);
      spawnEntity('barracks', MAP_W - 415, MAP_H - 385, TEAM_ENEMY);
      const eb1 = spawnEntity('bunker', MAP_W - 555, MAP_H - 420, TEAM_ENEMY);
      const eb2 = spawnEntity('bunker', MAP_W - 455, MAP_H - 505, TEAM_ENEMY);
      [eb1, eb2].forEach(eb => { for (let k = 0; k < 2; k++) { const m = spawnEntity('marine', eb.x, eb.y, TEAM_ENEMY); loadUnitIntoBunker(eb, m); } });
      for (let i = 0; i < 4; i++) {
        const s = spawnEntity('scv', MAP_W - 240 - i * 24, MAP_H - 335, TEAM_ENEMY);
        const m = findNearestResource(s.x, s.y, 'mineral');
        if (m) { s.state = 'gather'; s.resId = m.id; }
      }
      for (let i = 0; i < 4; i++) spawnEntity('marine', MAP_W - 535 + (i % 2) * 26, MAP_H - 465 + Math.floor(i / 2) * 26, TEAM_ENEMY);
      spawnEntity('tank', MAP_W - 585, MAP_H - 490, TEAM_ENEMY);
    } else {
      spawnEntity('hatchery', MAP_W - 300, MAP_H - 265, TEAM_ENEMY);
      spawnEntity('pool', MAP_W - 465, MAP_H - 225, TEAM_ENEMY);
      spawnEntity('hydraden', MAP_W - 410, MAP_H - 380, TEAM_ENEMY);
      spawnEntity('sunken', MAP_W - 555, MAP_H - 420, TEAM_ENEMY);
      spawnEntity('sunken', MAP_W - 455, MAP_H - 505, TEAM_ENEMY);
      for (let i = 0; i < 4; i++) {
        const dr = spawnEntity('drone', MAP_W - 240 - i * 24, MAP_H - 335, TEAM_ENEMY);
        const m = findNearestResource(dr.x, dr.y, 'mineral');
        if (m) { dr.state = 'gather'; dr.resId = m.id; }
      }
      for (let i = 0; i < 4; i++) spawnEntity('zergling', MAP_W - 535 + (i % 2) * 26, MAP_H - 465 + Math.floor(i / 2) * 26, TEAM_ENEMY);
      spawnEntity('hydralisk', MAP_W - 580, MAP_H - 485, TEAM_ENEMY);
      spawnEntity('overlord', MAP_W - 360, MAP_H - 360, TEAM_ENEMY);
      spawnEntity('overlord', MAP_W - 520, MAP_H - 290, TEAM_ENEMY);
    }

    // Forward enemy scout outpost past central bridge (state='hold' so Practice stays peaceful unless engaged!)
    {
      let sx = 960, sy = 620;
      if (isCliffBlocked(sx, sy)) { sx = 920; sy = 560; }
      const scoutSpecs = G.aiRace === 'protoss'
        ? [{ t: 'probe', hp: 20, sh: 10, dx: -24, dy: -10 }, { t: 'probe', hp: 20, sh: 10, dx: 24, dy: -8 }, { t: 'zealot', hp: 45, sh: 20, dx: 0, dy: 16 }]
        : G.aiRace === 'zerg'
          ? [{ t: 'zergling', hp: 22, dx: -24, dy: -10 }, { t: 'zergling', hp: 22, dx: 24, dy: -8 }, { t: 'zergling', hp: 24, dx: 0, dy: 16 }]
          : [{ t: 'marine', hp: 28, dx: -24, dy: -10 }, { t: 'marine', hp: 28, dx: 24, dy: -8 }, { t: 'vulture', hp: 40, dx: 0, dy: 16 }];
      scoutSpecs.forEach(sp => {
        const u = spawnEntity(sp.t, sx + sp.dx, sy + sp.dy, TEAM_ENEMY);
        u.hp = Math.min(u.maxHp, sp.hp);
        if (sp.sh !== undefined && u.maxShield > 0) u.shield = Math.min(u.maxShield, sp.sh);
        u.state = 'hold';
      });
    }
    centerCameraOn(410, 315);
    G.selectedIds.add(cc.id);
    { const initMin = findNearestResource(cc.x, cc.y, 'mineral'); if (initMin) { cc.rallyX = initMin.x; cc.rallyY = initMin.y; cc.rallyResId = initMin.id; } }

    G.surviveGoal = 0; G.aiInitBuildings = 0;
    if (G.scenario === 'practice') {
      G.minerals = 900; G.gas = 400;
      addAlert('自由训练模式：开局 900 矿 / 400 气，敌军保持防御不主动进攻，可安全测试人口上限与全兵种技能！', 'ok');
    }
    if (G.scenario === 'marsara') {
      // Mar Sara Holdout: fortify NW ramp with Bunkers, Marines, Medics & 2 Siege Tanks!
      G.minerals = 300; G.gas = 150; G.surviveGoal = 180;
      const msBnk = spawnEntity('bunker', 610, 485, TEAM_PLAYER); for (let k = 0; k < 2; k++) { const m = spawnEntity('marine', msBnk.x, msBnk.y, TEAM_PLAYER); loadUnitIntoBunker(msBnk, m); }
      spawnEntity('turret', 550, 465, TEAM_PLAYER);
      const t1 = spawnEntity('tank', 585, 430, TEAM_PLAYER); t1.sieged = true;
      const t2 = spawnEntity('tank', 520, 495, TEAM_PLAYER); t2.sieged = true;
      for (let i = 0; i < 4; i++) spawnEntity('marine', 630 + i * 16, 515 - i * 10, TEAM_PLAYER);
      spawnEntity('medic', 590, 520, TEAM_PLAYER);
      G.ai.waveTimer = 10; G.ai.minerals = 320;
    } else if (G.scenario === 'nukeops') {
      // Ghost Ops: 2 Ghosts + 2 Battlecruisers + Medic + 450/450 resources for Nuke & Yamato assassination!
      G.minerals = 450; G.gas = 450;
      spawnEntity('ghost', 640, 520, TEAM_PLAYER);
      spawnEntity('ghost', 670, 540, TEAM_PLAYER);
      spawnEntity('battlecruiser', 560, 440, TEAM_PLAYER);
      spawnEntity('battlecruiser', 520, 470, TEAM_PLAYER);
      spawnEntity('medic', 610, 505, TEAM_PLAYER);
      spawnEntity('vulture', 610, 560, TEAM_PLAYER);
      for (let i = 0; i < 3; i++) spawnEntity('marine', 580 + i * 20, 485, TEAM_PLAYER);
    } else if (G.scenario === 'aiur') {
      // Fury of Aiur: Protoss Strike Force!
      G.minerals = 400; G.gas = 300;
      for (let i = 0; i < 4; i++) spawnEntity('zealot', 640 + i * 18, 520 + (i % 2) * 16, TEAM_PLAYER);
      for (let i = 0; i < 3; i++) spawnEntity('dragoon', 595 + i * 22, 485, TEAM_PLAYER);
      spawnEntity('templar', 560, 520, TEAM_PLAYER);
      spawnEntity('templar', 585, 535, TEAM_PLAYER);
      spawnEntity('carrier', 520, 450, TEAM_PLAYER);
    } else if (G.scenario === 'char') {
      // Swarm of Char: Zerg Invasion Force!
      G.minerals = 400; G.gas = 350;
      for (let i = 0; i < 6; i++) spawnEntity('zergling', 630 + (i % 3) * 18, 515 + Math.floor(i / 3) * 18, TEAM_PLAYER);
      for (let i = 0; i < 4; i++) spawnEntity('hydralisk', 585 + i * 20, 485, TEAM_PLAYER);
      spawnEntity('lurker', 610, 460, TEAM_PLAYER);
      spawnEntity('lurker', 645, 480, TEAM_PLAYER);
      for (let i = 0; i < 3; i++) spawnEntity('mutalisk', 520 + i * 28, 430, TEAM_PLAYER);
      spawnEntity('ultralisk', 595, 535, TEAM_PLAYER);
    }
    if (G.scenario === 'nukeops') {
      const eHq = G.entities.find(e => e.team === TEAM_ENEMY && (e.type === 'hatchery' || e.type === 'cc' || e.type === 'nexus'));
      if (eHq) { eHq.isBoss = true; eHq.bossName = '异虫脑虫 (Cerebrate)'; eHq.maxHp = 1500; eHq.hp = 1500; }
    } else if (G.scenario === 'aiur') {
      const eHq = G.entities.find(e => e.team === TEAM_ENEMY && (e.type === 'hatchery' || e.type === 'cc' || e.type === 'nexus'));
      if (eHq) { eHq.isBoss = true; eHq.bossName = 'UED 指挥要塞'; eHq.maxHp = 2200; eHq.hp = 2200; }
      spawnEntity('battlecruiser', MAP_W - 500, MAP_H - 420, TEAM_ENEMY);
    } else if (G.scenario === 'char') {
      const eHq = G.entities.find(e => e.team === TEAM_ENEMY && (e.type === 'hatchery' || e.type === 'cc' || e.type === 'nexus'));
      if (eHq) { eHq.isBoss = true; eHq.bossName = '凯达林星灵枢纽'; eHq.maxHp = 2200; eHq.hp = 2200; }
      spawnEntity('templar', MAP_W - 490, MAP_H - 440, TEAM_ENEMY);
    }
    G.aiInitBuildings = G.entities.filter(e => e.team === TEAM_ENEMY && e.def.isBuilding).length;
    // Spawn 4 Classic Neutral Critters wandering around central Lost Temple (Click 8x Easter Egg!)
    G.critters = [];
    for (let i = 0; i < 4; i++) {
      G.critters.push({
        id: G.nextId++, x: 960 + i * 160, y: 760 + (i % 2) * 240,
        tx: 1100, ty: 900, timer: 1 + Math.random() * 3, pokes: 0, alive: true
      });
    }
    // Optional 2v2 Ally AI (NE Expansion) + 2nd Enemy Outpost (SW Expansion)!
    if (G.mode2v2 && G.scenario === 'melee') {
      spawnEntity('nexus', MAP_W - 260, 250, TEAM_PLAYER);
      spawnEntity('cannon', MAP_W - 360, 320, TEAM_PLAYER);
      for (let i = 0; i < 3; i++) spawnEntity('zealot', MAP_W - 390 + i * 24, 360, TEAM_PLAYER);
      spawnEntity('dragoon', MAP_W - 350, 390, TEAM_PLAYER);

      spawnEntity('hatchery', 260, MAP_H - 250, TEAM_ENEMY);
      spawnEntity('sunken', 380, MAP_H - 330, TEAM_ENEMY);
      for (let i = 0; i < 4; i++) spawnEntity('zergling', 410 + i * 18, MAP_H - 360, TEAM_ENEMY);
      addAlert('2v2 结盟模式已启动：东北星灵友军已就位，西南发现第二虫巢！', 'warn');
    }
    updateSupply(); updateFog(); refreshHud(); SFX.startBgm();
    const startMsg = G.scenario === 'marsara' ? '战役 [玛萨拉防线]：坚守高地 3 分钟（或反推虫巢）！'
      : G.scenario === 'nukeops' ? '战役 [核爆突袭]：用基地 S 扫描敌军，隐身幽灵 N 发射核弹 + 大和炮 Y 轰炸！'
      : G.scenario === 'aiur' ? '战役 [艾尔之怒]：合体执政官 (R) + 灵能风暴 (T) + 航母强攻东南敌阵！'
      : G.scenario === 'char' ? '战役 [虫群崛起]：潜伏者 (U) + 雷兽 + 飞龙群撕碎东南星灵防线！'
      : '任务开始：固守高地隘口，摧毁东南高地的敌方基地！';
    if (G.spectator) {
      G.cheats.fogOff = true; updateFog();
      document.getElementById('obs-panel').classList.add('visible');
      document.getElementById('btn-obs').classList.add('active');
      addAlert('[OSL 观战模式] AI vs AI 自动对战已启动，全图视野已开启！', 'warn');
    } else {
      addAlert('[Battle.net] GL HF! (祝你好运，玩得开心！)', 'warn');
    }
    addAlert(startMsg, 'info');
  }

  function centerCameraOn(wx, wy) {
    G.camX = clamp(wx - G.viewW / 2, 0, Math.max(0, MAP_W - G.viewW));
    const mapH = G.mapViewportH || getMapViewportHeight();
    G.camY = clamp(wy - mapH / 2, 0, Math.max(0, MAP_H - mapH));
  }

  function findNearestResource(x, y, kind) {
    let best = null, bestD = Infinity;
    for (const r of G.resources) {
      if (r.amount <= 0 || (kind && r.kind !== kind)) continue;
      const d = dist(x, y, r.x, r.y);
      if (d < bestD) { bestD = d; best = r; }
    }
    return best;
  }
  function findNearestDropoff(x, y, team) {
    let best = null, bestD = Infinity;
    for (const e of G.entities) {
      if (e.team !== team || e.underConstruction || e.lifted || e.hp <= 0) continue;
      if (e.type === 'cc' || e.type === 'nexus' || e.type === 'hatchery') {
        const d = dist(x, y, e.x, e.y);
        if (d < bestD) { bestD = d; best = e; }
      }
    }
    return best;
  }
  function getWorkerSaturation(b) {
    if (!b || b.team !== TEAM_PLAYER || b.underConstruction) return null;
    if (b.type === 'cc' || b.type === 'nexus' || b.type === 'hatchery') {
      const cnt = G.entities.filter(u => u.team === TEAM_PLAYER && u.def.worker && u.hp > 0 && (u.state === 'gather' || u.state === 'returnCargo') && u.cargoType !== 'gas' && dist(u.x, u.y, b.x, b.y) <= 340).length;
      return { kind: 'min', count: cnt, max: 16, label: `⛏ ${cnt}/16`, badge: `采矿 ${cnt}/16` };
    }
    if (b.type === 'refinery') {
      const cnt = G.entities.filter(u => u.team === TEAM_PLAYER && u.def.worker && u.hp > 0 && (u.state === 'gather' || u.state === 'returnCargo') && (u.cargoType === 'gas' || (u.resId && getResource(u.resId)?.kind === 'geyser')) && dist(u.x, u.y, b.x, b.y) <= 260).length;
      return { kind: 'gas', count: cnt, max: 3, label: `⛽ ${cnt}/3`, badge: `采气 ${cnt}/3` };
    }
    return null;
  }
  function hasCompletedBuilding(typeId, team) {
    return G.entities.some(e => e.team === team && e.type === typeId && !e.underConstruction);
  }
  function recordTechMilestone(label) {
    if (!G.stats) return;
    if (!G.stats.timeline) G.stats.timeline = [];
    const mm = String(Math.floor((G.time || 0) / 60)).padStart(2, '0');
    const ss = String(Math.floor((G.time || 0) % 60)).padStart(2, '0');
    G.stats.timeline.push(`[${mm}:${ss}] ${label}`);
    if (G.stats.timeline.length > 14) G.stats.timeline.shift();
  }
  function hasActiveBuilder(b) {
    if (!b || !b.underConstruction) return false;
    return G.entities.some(w => w.team === b.team && w.hp > 0 && w.def.worker && w.state === 'build' && w.buildTargetId === b.id);
  }
  const ADDON_DEFS = {
    comsat: { id: 'comsat', cn: '雷达站', en: 'Comsat Station', minCost: 50, gasCost: 50, buildTime: 5.5, icon: '📡', bonusTxt: '扫描冷却12s', tip: '雷达站 (Comsat Station)：附着于指挥中心右侧，卫星雷达扫描冷却由 20s 缩短至 12s！（50矿 / 50气）' },
    silo: { id: 'silo', cn: '核弹发射井', en: 'Nuclear Silo', minCost: 100, gasCost: 100, buildTime: 7.0, icon: '☢', bonusTxt: '可装填核弹', tip: '核弹发射井 (Nuclear Silo)：附着于指挥中心右侧，可预装战术核弹供幽灵免费发射并缩短冷却至 10s！（100矿 / 100气）' },
    machineshop: { id: 'machineshop', cn: '机械车间', en: 'Machine Shop', minCost: 50, gasCost: 50, buildTime: 5.5, icon: '⚙', bonusTxt: '+25%产速', tip: '机械车间 (Machine Shop)：附着于重工厂右侧，机械单位训练速度提升 +25%！（50矿 / 50气）' }
  };
  function startNukeArming(b) {
    if (!b || b.hp <= 0 || b.underConstruction || b.lifted || b.stasisTimer > 0 || !b.addon || b.addon.id !== 'silo' || !b.addon.done || b.addon.nukeReady || b.addon.nukeArming) return false;
    if (G.minerals < 100) { SFX.error(); flashResourceHud('res-minerals'); addAlert('晶体矿不足！装填核弹需要 100 矿', 'warn'); return false; }
    if (G.gas < 100) { SFX.error(); flashResourceHud('res-gas'); addAlert('高能瓦斯不足！装填核弹需要 100 气', 'warn'); return false; }
    G.minerals -= 100; G.gas -= 100;
    b.addon.nukeArming = true; b.addon.nukeProgress = 0; b.addon.nukeTime = 6.5;
    SFX.click(); recordAction();
    addAlert('☢ 核弹发射井开始装填战术核弹（100矿 / 100气 · 6.5s）...', 'warn');
    updateTopHud(); refreshHud();
    return true;
  }
  function findArmedSilo(team = TEAM_PLAYER) {
    return G.entities.find(e => e.team === team && e.hp > 0 && e.def.isBuilding && !e.underConstruction && !e.lifted && e.addon && e.addon.id === 'silo' && e.addon.done && e.addon.nukeReady);
  }
  function hasCompletedAddon(addonId, team = TEAM_PLAYER) {
    return G.entities.some(e => e.team === team && e.hp > 0 && e.def.isBuilding && !e.underConstruction && !e.lifted && e.addon && e.addon.id === addonId && e.addon.done);
  }
  function getBuildingProdSpeed(b) {
    if (!b) return 1;
    const cBoost = (b.team === TEAM_PLAYER && b.def.protoss && G.chronoTimer > 0) ? 2.2 : 1;
    const aBoost = (b.addon && b.addon.done && b.addon.id === 'machineshop') ? 1.25 : 1;
    const fBoost = (G.cheats.fast && b.team === TEAM_PLAYER) ? 5 : 1;
    return cBoost * aBoost * fBoost;
  }
  function getUnitKillRank(u) {
    const k = u.kills || 0;
    if (u.def.protoss) return k >= 10 ? '★★★执行官 Executor' : k >= 6 ? '★★裁决官 Judicator' : k >= 3 ? '★圣堂武士 Templar' : k >= 1 ? '老兵武士 Veteran' : '初阶武士 Initiate';
    if (u.def.zerg) return k >= 10 ? '★★★脑虫亲卫 Cerebrate' : k >= 6 ? '★★虫巢卫队 Matriarch' : k >= 3 ? '★猎杀者 Hunter Killer' : k >= 1 ? '异变先锋 Evolved' : '虫群幼体 Brood';
    return k >= 10 ? '★★★将军 General' : k >= 6 ? '★★上尉 Captain' : k >= 3 ? '★中士 Sergeant' : k >= 1 ? '下士 Corporal' : (u.def.rank === 'Private' ? '列兵 Private' : (u.def.rank || '列兵 Private'));
  }
  function getRaceUpgradeLore(kind, race = G.race) {
    if (race === 'protoss') return kind === 'atk' ? { cn: '星灵武器', en: 'Protoss Weapons' } : { cn: '星灵护甲', en: 'Protoss Armor' };
    if (race === 'zerg') return kind === 'atk' ? { cn: '异虫利爪演化', en: 'Zerg Attacks' } : { cn: '异虫甲壳演化', en: 'Zerg Carapace' };
    return kind === 'atk' ? { cn: '人族武器', en: 'Terran Weapons' } : { cn: '人族装甲', en: 'Terran Plating' };
  }
  function startAddonBuild(b, addonId) {
    const ad = ADDON_DEFS[addonId];
    if (!b || !ad || b.hp <= 0 || b.underConstruction || b.lifted || b.stasisTimer > 0 || b.addon || (b.queue && b.queue.length > 0)) return false;
    if (G.minerals < ad.minCost) { SFX.error(); flashResourceHud('res-minerals'); addAlert(`晶体矿不足！建造 ${ad.cn} 需要 ${ad.minCost} 矿`, 'warn'); return false; }
    if (G.gas < ad.gasCost) { SFX.error(); flashResourceHud('res-gas'); addAlert(`高能瓦斯不足！建造 ${ad.cn} 需要 ${ad.gasCost} 气`, 'warn'); return false; }
    G.minerals -= ad.minCost; G.gas -= ad.gasCost;
    b.addon = { id: addonId, progress: 0, buildTime: ad.buildTime, done: false };
    SFX.click(); recordAction();
    addAlert(`🔧 正在为 ${b.def.cn} 加建附件：${ad.cn}（${ad.minCost}矿 / ${ad.gasCost}气）`, 'info');
    updateTopHud(); refreshHud();
    return true;
  }
  function updateSupply() {
    let used = 0, pending = 0, max = 0;
    for (const e of G.entities) {
      if (e.team !== TEAM_PLAYER || e.hp <= 0) continue;
      if (!e.def.isBuilding && !e.isHallucination && e.def.supply) used += e.def.supply;
      if (e.cargo && e.cargo.length > 0) for (const cu of e.cargo) if (cu && cu.def && !cu.isHallucination && cu.def.supply) used += cu.def.supply;
      if (!e.underConstruction && e.def.supplyAdd) max += e.def.supplyAdd;
      if (e.def.isBuilding) {
        if (e.queue) for (const q of e.queue) pending += (DEFS[q]?.supply || 0) * (DEFS[q]?.pairSpawn ? 2 : 1);
        if (e.eggs) for (const eg of e.eggs) pending += (DEFS[eg.type]?.supply || 0) * (DEFS[eg.type]?.pairSpawn ? 2 : 1);
      }
    }
    G.supplyActive = used;
    G.supplyPending = pending;
    G.supplyUsed = used + pending;
    G.supplyMax = G.cheats.noSupply ? 200 : Math.min(200, max);
  }
  function updateFog() {
    if (G.cheats.fogOff) { G.fog.fill(2); return; }
    for (let i = 0; i < G.fog.length; i++) if (G.fog[i] === 2) G.fog[i] = 1;
    for (const e of G.entities) {
      if ((e.team !== TEAM_PLAYER && !e.parasited) || e.hp <= 0) continue;
      const sight = e.blinded ? 52 : (e.def.sight || 220);
      const c0 = clamp(Math.floor((e.x - sight) / FOG_TILE), 0, FOG_COLS - 1);
      const c1 = clamp(Math.floor((e.x + sight) / FOG_TILE), 0, FOG_COLS - 1);
      const r0 = clamp(Math.floor((e.y - sight) / FOG_TILE), 0, FOG_ROWS - 1);
      const r1 = clamp(Math.floor((e.y + sight) / FOG_TILE), 0, FOG_ROWS - 1);
      const s2 = sight * sight;
      for (let r = r0; r <= r1; r++) {
        const cy = (r + 0.5) * FOG_TILE;
        for (let c = c0; c <= c1; c++) {
          const cx = (c + 0.5) * FOG_TILE;
          if ((cx - e.x) ** 2 + (cy - e.y) ** 2 <= s2) G.fog[r * FOG_COLS + c] = 2;
        }
      }
    }
    G.templeActive = G.entities.some(e => e.team === TEAM_PLAYER && !e.def.isBuilding && dist(e.x, e.y, MAP_W / 2, MAP_H / 2) <= 135);
    if (G.templeActive) {
      const tx = MAP_W / 2, ty = MAP_H / 2, sight = 430;
      const c0 = clamp(Math.floor((tx - sight) / FOG_TILE), 0, FOG_COLS - 1);
      const c1 = clamp(Math.floor((tx + sight) / FOG_TILE), 0, FOG_COLS - 1);
      const r0 = clamp(Math.floor((ty - sight) / FOG_TILE), 0, FOG_ROWS - 1);
      const r1 = clamp(Math.floor((ty + sight) / FOG_TILE), 0, FOG_ROWS - 1);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        if (((c+0.5)*FOG_TILE - tx)**2 + ((r+0.5)*FOG_TILE - ty)**2 <= sight*sight) G.fog[r * FOG_COLS + c] = 2;
      }
    }
    for (const sc of G.scans) {
      if (sc.team === TEAM_ENEMY) continue;
      const sight = 285;
      const c0 = clamp(Math.floor((sc.x - sight) / FOG_TILE), 0, FOG_COLS - 1);
      const c1 = clamp(Math.floor((sc.x + sight) / FOG_TILE), 0, FOG_COLS - 1);
      const r0 = clamp(Math.floor((sc.y - sight) / FOG_TILE), 0, FOG_ROWS - 1);
      const r1 = clamp(Math.floor((sc.y + sight) / FOG_TILE), 0, FOG_ROWS - 1);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (((c+0.5)*FOG_TILE - sc.x)**2 + ((r+0.5)*FOG_TILE - sc.y)**2 <= sight*sight) G.fog[r * FOG_COLS + c] = 2;
        }
      }
    }
    for (const sid of [...G.selectedIds]) { const se = getEntity(sid); if (se && se.team === TEAM_ENEMY && (!isVisibleAt(se.x, se.y) || !isDetectedBy(se, TEAM_PLAYER))) G.selectedIds.delete(sid); }
  }
  function isVisibleAt(x, y) {
    return G.fog[clamp(Math.floor(y / FOG_TILE), 0, FOG_ROWS - 1) * FOG_COLS + clamp(Math.floor(x / FOG_TILE), 0, FOG_COLS - 1)] === 2;
  }

  /* ============================================================
     8. SIMULATION (STIMPACK, REPAIR, SHIFT-QUEUE, HIGH-GROUND MISS)
     ============================================================ */
  function updateSimulation(dt, realDt = dt) {
    G.time += dt; updateActiveResearch(dt);
    G.portraitTick += dt;
    if (G.portraitTalk > 0) G.portraitTalk = Math.max(0, G.portraitTalk - dt);
    if (G.scanCd > 0) G.scanCd = Math.max(0, G.scanCd - dt);
    if (G.nukeCd > 0) G.nukeCd = Math.max(0, G.nukeCd - dt);
    if (G.macroCd > 0) G.macroCd = Math.max(0, G.macroCd - dt);
    if (G.chronoTimer > 0) G.chronoTimer = Math.max(0, G.chronoTimer - dt);
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 28);
    const nb = document.getElementById('nuke-banner');
    if (nb) {
      if (G.nukes.length > 0) {
        const rem = Math.max(0, G.nukes[0].maxT - G.nukes[0].t).toFixed(1);
        nb.textContent = `☢ NUCLEAR LAUNCH DETECTED — 命中倒计时 ${rem}s`;
        nb.classList.add('visible');
      } else nb.classList.remove('visible');
    }
    if (G.followId) {
      const fu = getEntity(G.followId);
      if (fu && fu.hp > 0) centerCameraOn(fu.x, fu.y);
      else G.followId = null;
    }
    for (let i = G.scans.length - 1; i >= 0; i--) {
      G.scans[i].t += dt;
      if (G.scans[i].t >= G.scans[i].maxT) G.scans.splice(i, 1);
    }
    for (const cr of G.critters) {
      if (!cr.alive) continue;
      cr.timer -= dt;
      if (cr.timer <= 0) {
        cr.timer = 2.5 + Math.random() * 4;
        cr.tx = clamp(cr.x + (Math.random() - 0.5) * 220, 420, MAP_W - 420);
        cr.ty = clamp(cr.y + (Math.random() - 0.5) * 220, 360, MAP_H - 360);
      }
      const dx = cr.tx - cr.x, dy = cr.ty - cr.y, d = Math.hypot(dx, dy);
      if (d > 4) { cr.x += (dx / d) * 28 * dt; cr.y += (dy / d) * 28 * dt; }
    }
    for (let i = G.mines.length - 1; i >= 0; i--) {
      const m = G.mines[i];
      if (!m.triggered) {
        const prey = G.entities.find(e => e.team !== m.team && !e.def.isBuilding && !e.def.flying && !e.lifted && !e.burrowed && !(e.stasisTimer > 0) && !['vulture','scv','probe','drone','archon','darkarchon'].includes(e.type) && e.hp > 0 && isDetectedBy(e, m.team) && dist(m.x, m.y, e.x, e.y) <= 125);
        if (prey) { m.triggered = true; m.targetId = prey.id; }
      } else {
        const prey = getEntity(m.targetId);
        if (!prey || prey.hp <= 0 || prey.burrowed || prey.lifted || prey.stasisTimer > 0 || !isDetectedBy(prey, m.team)) { m.triggered = false; m.targetId = null; continue; }
        const dx = prey.x - m.x, dy = prey.y - m.y, d = Math.hypot(dx, dy);
        if (d <= prey.def.r + 14) {
          SFX.explode(); G.shake = Math.max(G.shake, 7);
          spawnExplosion(m.x, m.y, 20, '#ff8820');
          G.decals.push({ x: m.x, y: m.y, r: 16, color: 'rgba(20,16,12,0.55)' });
          for (const e of G.entities) {
            if (e.team !== m.team && !e.def.flying && !e.lifted && !(e.stasisTimer > 0) && e.hp > 0 && dist(m.x, m.y, e.x, e.y) <= 68) {
              dealDamage(null, e, 110, 0);
            }
          }
          G.mines.splice(i, 1);
        } else {
          m.x += (dx / d) * 195 * dt; m.y += (dy / d) * 195 * dt;
        }
      }
    }
    for (let i = G.dwebs.length - 1; i >= 0; i--) {
      const dw = G.dwebs[i]; dw.t += dt;
      if (Math.random() < 0.35) {
        G.particles.push({ x: dw.x + (Math.random()-0.5)*140, y: dw.y + (Math.random()-0.5)*140, vx: (Math.random()-0.5)*14, vy: -8, life: 0.4, maxLife: 0.4, color: '#9878ff', size: 2.5 });
      }
      if (dw.t >= dw.maxT) G.dwebs.splice(i, 1);
    }
    for (let i = G.swarms.length - 1; i >= 0; i--) {
      const sw = G.swarms[i]; sw.t += dt;
      if (Math.random() < 0.45) {
        G.particles.push({ x: sw.x + (Math.random()-0.5)*150, y: sw.y + (Math.random()-0.5)*115, vx: (Math.random()-0.5)*16, vy: -12, life: 0.4, maxLife: 0.4, color: '#e89838', size: 5 });
      }
      if (sw.t >= sw.maxT) G.swarms.splice(i, 1);
    }
    for (let i = G.plagues.length - 1; i >= 0; i--) {
      const pl = G.plagues[i]; pl.t += dt;
      if (Math.random() < 0.55) {
        G.particles.push({ x: pl.x + (Math.random()-0.5)*140, y: pl.y + (Math.random()-0.5)*110, vx: (Math.random()-0.5)*22, vy: -18 - Math.random()*20, life: 0.35, maxLife: 0.35, color: Math.random()>0.4 ? '#ff3828' : '#d86818', size: 4 });
      }
      for (const e of G.entities) {
        if (e.team !== (pl.team ?? TEAM_PLAYER) && !(e.team === TEAM_PLAYER && G.cheats.god) && e.hp > 1 && !(e.stasisTimer > 0) && dist(pl.x, pl.y, e.x, e.y) <= 95) {
          e.hp = Math.max(1, e.hp - 26 * dt); e.flash = 0.08;
          if (e.cloakTimer > 0) e.cloakTimer = 0;
        }
      }
      if (pl.t >= pl.maxT) G.plagues.splice(i, 1);
    }
    for (let i = G.storms.length - 1; i >= 0; i--) {
      const st = G.storms[i]; st.t += dt;
      if (Math.random() < 0.65) {
        G.particles.push({ x: st.x + (Math.random()-0.5)*130, y: st.y + (Math.random()-0.5)*110, vx: (Math.random()-0.5)*40, vy: -40 - Math.random()*30, life: 0.25, maxLife: 0.25, color: Math.random()>0.4 ? '#78f8ff' : '#ffffff', size: 3 });
      }
      for (const e of G.entities) {
        if (e.team !== (st.team ?? TEAM_PLAYER) && !(e.team === TEAM_PLAYER && G.cheats.god) && e.hp > 0 && !(e.stasisTimer > 0) && dist(st.x, st.y, e.x, e.y) <= 88) {
          let sDmg = 38 * dt;
          if (e.shield > 0) {
            e.shieldDelay = 3.2; e.shieldFlash = 0.18;
            const abs = Math.min(e.shield, sDmg);
            e.shield -= abs; sDmg -= abs;
          }
          if (sDmg > 0) e.hp -= sDmg;
          e.flash = 0.08;
        }
      }
      if (st.t >= st.maxT) G.storms.splice(i, 1);
    }
    for (let i = G.nukes.length - 1; i >= 0; i--) {
      const nk = G.nukes[i];
      if (nk.ghostId) {
        const gh = getEntity(nk.ghostId);
        if (!gh || gh.hp <= 0 || gh.stasisTimer > 0) {
          G.nukes.splice(i, 1);
          addAlert('⚠ 引导幽灵已阵亡或被冰封，核打击中止！', 'warn');
          continue;
        }
      }
      nk.t += dt;
      if (nk.t >= nk.maxT) {
        detonateNuke(nk);
        G.nukes.splice(i, 1);
      }
    }

    const panSpd = 600 * dt;
    if (G.keys['ArrowLeft'] || G.keys['KeyJ']) G.camX -= panSpd;
    if (G.keys['ArrowRight'] || G.keys['KeyL'] || G.keys['KeyD']) G.camX += panSpd;
    if (G.keys['ArrowUp'] || G.keys['KeyI'] || G.keys['KeyW']) G.camY -= panSpd;
    if (G.keys['ArrowDown'] || G.keys['KeyK']) G.camY += panSpd;
    const _ovEl = document.getElementById('overlay-screen');
    const _modalOpen = !!(_ovEl && _ovEl.classList && !_ovEl.classList.contains('hidden')) ||
      ['modal-start', 'modal-menu', 'modal-end', 'modal-help', 'modal-objectives', 'modal-log', 'modal-assets'].some(id => {
        const el = document.getElementById(id); return !!(el && el.style && el.style.display === 'block');
      });
    const _cheatOpen = !!(document.getElementById('cheat-bar')?.classList?.contains('visible'));
    const _aeTag = (document.activeElement && document.activeElement.tagName) ? document.activeElement.tagName.toUpperCase() : '';
    const _inputFocused = (_aeTag === 'INPUT' || _aeTag === 'TEXTAREA' || _aeTag === 'SELECT');
    const _mapViewH = G.mapViewportH = getMapViewportHeight();
    let _edx = 0, _edy = 0;
    const _canEdge = !!(G.edgeScroll && G.running && !G.paused && !_modalOpen && !_cheatOpen && !_inputFocused && !G.drag.active && !G.miniDragging && G.mouseInViewport);
    const _candidate = _canEdge ? getEdgeScrollCandidate(_mapViewH) : null;
    const _candidateKey = _candidate ? `${_candidate.dx},${_candidate.dy}` : '';
    const _edgeNow = performance.now();
    const _edgeHoldMs = getEdgeScrollHoldMs(_candidateKey, _edgeNow);
    const _prevCamX = G.camX, _prevCamY = G.camY;
    if (_candidate) {
      _edx = _candidate.dx;
      // Require brief dwell at bottom map-edge strip so sweeping downward into #cmd-panel never jerks the map
      _edy = (_candidate.dy === 1 && _edgeHoldMs < EDGE_SCROLL_BOTTOM_DWELL_MS) ? 0 : _candidate.dy;
      if (_edx !== 0 || _edy !== 0) {
        G.followId = null;
        const diag = (_edx !== 0 && _edy !== 0) ? Math.SQRT1_2 : 1;
        const holdEff = (_candidate.dy === 1) ? Math.max(0, _edgeHoldMs - EDGE_SCROLL_BOTTOM_DWELL_MS) : _edgeHoldMs;
        const ramp = 0.65 + 0.35 * clamp(holdEff / EDGE_SCROLL_RAMP_MS, 0, 1);
        const edgePanSpd = EDGE_SCROLL_SPEED_PX_PER_SEC * ramp * Math.min(0.05, Math.max(0, realDt));
        G.camX = clamp(G.camX + _edx * edgePanSpd * diag, 0, Math.max(0, MAP_W - G.viewW));
        G.camY = clamp(G.camY + _edy * edgePanSpd * diag, 0, Math.max(0, MAP_H - _mapViewH));
      }
    }
    try {
      const _cr = canvas.getBoundingClientRect();
      const _mmW = 138, _mmH = 134;
      const _miniBox = {
        x: Math.round((G.camX / MAP_W) * _mmW),
        y: Math.round((G.camY / MAP_H) * _mmH),
        w: Math.round((G.viewW / MAP_W) * _mmW),
        h: Math.round((_mapViewH / MAP_H) * _mmH)
      };
      const _maxCamX = Math.max(0, MAP_W - G.viewW);
      const _maxCamY = Math.max(0, MAP_H - _mapViewH);
      const _scX = _cr.width ? Number((G.viewW / _cr.width).toFixed(3)) : 1;
      const _scY = _cr.height ? Number((G.viewH / _cr.height).toFixed(3)) : 1;
      const _blockedBy = !G.edgeScroll ? 'disabled' : !G.running ? 'not-running' : G.paused ? 'paused' : _modalOpen ? 'modal' : _cheatOpen ? 'cheat-bar' : _inputFocused ? 'input-focus' : G.drag.active ? 'drag' : G.miniDragging ? 'minimap-drag' : !G.mouseInViewport ? 'outside-viewport' : !_candidate ? 'interior-or-hud-ctrl' : 'none';
      window.__SC_EDGE_DIAG__ = {
        edgeScroll: !!G.edgeScroll, canEdge: _canEdge, blockedBy: _blockedBy,
        modalOpen: _modalOpen, inputFocused: _inputFocused,
        inVp: !!G.mouseInViewport,
        clientX: Math.round(G.mouseClient.x), clientY: Math.round(G.mouseClient.y),
        sx: Math.round(G.mouseScreen.x), sy: Math.round(G.mouseScreen.y),
        viewW: Math.round(G.viewW), viewH: Math.round(G.viewH), mapViewH: Math.round(_mapViewH),
        rectLeft: Math.round(_cr.left || 0), rectTop: Math.round(_cr.top || 0),
        rectW: Math.round(_cr.width || 0), rectH: Math.round(_cr.height || 0),
        scaleX: _scX, scaleY: _scY, dpr: Number((window.devicePixelRatio || 1).toFixed(2)),
        lastPointer: G.lastPointerInfo || null,
        candidate: _candidateKey || null, holdMs: Math.round(_edgeHoldMs),
        edx: _edx, edy: _edy,
        camX: Math.round(G.camX), camY: Math.round(G.camY),
        maxCamX: Math.round(_maxCamX), maxCamY: Math.round(_maxCamY),
        minimapBox: _miniBox,
        synthResults: G.lastEdgeSynthResults || null
      };
      const _edEl = document.getElementById('edge-diag');
      if (_edEl) {
        if (_edx !== 0 || _edy !== 0 || G.edgeDiagPinned) {
          const dirTxt = (_edx !== 0 || _edy !== 0) ? `${_edy < 0 ? 'T' : _edy > 0 ? 'B' : ''}${_edx < 0 ? 'L' : _edx > 0 ? 'R' : ''}` : 'IDLE';
          _edEl.style.display = 'block';
          _edEl.textContent = `EDGE[${dirTxt}] CAM(${Math.round(G.camX)},${Math.round(G.camY)})/${Math.round(_maxCamX)}x${Math.round(_maxCamY)} MINI(${_miniBox.x},${_miniBox.y},${_miniBox.w}x${_miniBox.h}) PTR(${Math.round(G.mouseScreen.x)},${Math.round(G.mouseScreen.y)})`;
        } else {
          _edEl.style.display = 'none';
        }
      }
      const _liveEl = document.getElementById('edge-diag-live');
      const _panEl = document.getElementById('edge-diag-panel');
      if (_liveEl && _panEl && _panEl.style.display === 'block') {
        const lp = G.lastPointerInfo || {};
        const dirTxt = (_edx !== 0 || _edy !== 0) ? `${_edy < 0 ? 'T' : _edy > 0 ? 'B' : ''}${_edx < 0 ? 'L' : _edx > 0 ? 'R' : ''}` : 'NONE';
        _liveEl.textContent =
          `CanvasRect: (${Math.round(_cr.left||0)},${Math.round(_cr.top||0)}) ${Math.round(_cr.width||0)}x${Math.round(_cr.height||0)} | View: ${Math.round(G.viewW)}x${Math.round(G.viewH)} | Scale: ${_scX}x${_scY} | DPR: ${Number((window.devicePixelRatio||1).toFixed(2))}\n` +
          `ConsoleTop(mapViewH): ${Math.round(_mapViewH)} | Cam: (${Math.round(G.camX)},${Math.round(G.camY)}) / Max(${Math.round(_maxCamX)},${Math.round(_maxCamY)})\n` +
          `MinimapBox: (${_miniBox.x},${_miniBox.y}) ${_miniBox.w}x${_miniBox.h} | Edge: [${dirTxt}] | BlockedBy: ${_blockedBy}\n` +
          `LastPtr: ${lp.type||'none'} isTrusted=${!!lp.isTrusted} btn=${lp.buttons||0} client(${Math.round(G.mouseClient.x)},${Math.round(G.mouseClient.y)}) -> scr(${Math.round(G.mouseScreen.x)},${Math.round(G.mouseScreen.y)}) hit=${lp.hitTag||'none'}`;
      }
      const _lpT = G.lastPointerInfo;
      if (_lpT && _lpT.isTrusted && _lpT.buttons === 0 && (_lpT.type === 'pointermove' || _lpT.type === 'mousemove')) {
        if (!G.trustedHoverLog) G.trustedHoverLog = { dirs: {}, consoleZeroDrift: false };
        const moved = Math.abs(G.camX - _prevCamX) > 0.05 || Math.abs(G.camY - _prevCamY) > 0.05;
        if (moved && (_edx !== 0 || _edy !== 0)) {
          const dk = `${_edy < 0 ? 'T' : _edy > 0 ? 'B' : ''}${_edx < 0 ? 'L' : _edx > 0 ? 'R' : ''}`;
          if (!G.trustedHoverLog.dirs[dk]) G.trustedHoverLog.dirs[dk] = { startCam: [Math.round(_prevCamX), Math.round(_prevCamY)], endCam: [Math.round(G.camX), Math.round(G.camY)] };
          else G.trustedHoverLog.dirs[dk].endCam = [Math.round(G.camX), Math.round(G.camY)];
        } else if (!moved && _lpT.hitTag && (/cmd-btn|info-panel|minimap/.test(_lpT.hitTag))) {
          G.trustedHoverLog.consoleZeroDrift = true;
        }
        window.__SC_EDGE_DIAG__.trustedHoverLog = G.trustedHoverLog;
      }
      const _trEl = document.getElementById('edge-diag-trusted');
      if (_trEl && _panEl && _panEl.style.display === 'block') {
        const th = G.trustedHoverLog || { dirs: {}, consoleZeroDrift: false };
        const allDirs = ['L','R','T','B','TL','TR','BL','BR'];
        const done = allDirs.filter(k => !!th.dirs[k]);
        _trEl.textContent = done.length === 0 && !th.consoleZeroDrift
          ? '人手物理悬停验证 (isTrusted=true & buttons=0): 0/8 方向 — 点“🎯居中镜头”后用物理鼠标轻扫四边/四角与底栏按钮即可自动记录真实位移。'
          : `人手物理悬停已验证 (${done.length}/8): ${allDirs.map(k => (th.dirs[k] ? '✓' : '·') + k).join(' ')} | 底栏零漂移:${th.consoleZeroDrift ? '✓' : '·'}`;
      }
    } catch (_) {}
    G.camX = clamp(G.camX, 0, Math.max(0, MAP_W - G.viewW));
    G.camY = clamp(G.camY, 0, Math.max(0, MAP_H - _mapViewH));
    if (G.mouseInViewport && G.mouseScreen.x >= 0 && G.mouseScreen.y >= 0) {
      G.mouseWorld.x = G.mouseScreen.x + G.camX;
      G.mouseWorld.y = G.mouseScreen.y + G.camY;
    }

    // Reset and apply Arbiter passive cloak field (160px)
    for (const u of G.entities) u.arbiterCloak = false;
    for (const arb of G.entities) {
      if (arb.type === 'arbiter' && arb.hp > 0 && arb.stasisTimer <= 0 && !(arb.lockdownTimer > 0)) {
        for (const ally of G.entities) {
          if (ally !== arb && ally.team === arb.team && ally.hp > 0 && !ally.def.isBuilding && ally.type !== 'arbiter' && dist(arb.x, arb.y, ally.x, ally.y) <= 160) {
            ally.arbiterCloak = true;
          }
        }
      }
    }
    for (const e of G.entities) {
      if (e.hp <= 0) continue;
      e.movedThisTick = false;
      e.isHarvesting = false;
      if (e.cd > 0) e.cd -= dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.shieldFlash > 0) e.shieldFlash = Math.max(0, e.shieldFlash - dt);
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (!e.def.isBuilding) {
        if (e.renderAngle === undefined) e.renderAngle = e.angle || 0;
        let da = (e.angle || 0) - e.renderAngle;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        const turnRate = ['battlecruiser','carrier','arbiter','dropship','overlord','vessel'].includes(e.type) ? 5.5 : (['shuttle','tank','goliath','reaver','ultralisk','dragoon','archon'].includes(e.type) ? 9.0 : 15.0);
        e.renderAngle += da * Math.min(1, dt * turnRate);
        if ((e.state === 'idle' || e.state === 'hold') && !e.def.flying) {
          e.walkPhase = 0;
          e.walkAnimTime = 0;
        }
      }
      if (e.ensnareTimer > 0) e.ensnareTimer = Math.max(0, e.ensnareTimer - dt);
      if (e.lockdownTimer > 0) e.lockdownTimer = Math.max(0, e.lockdownTimer - dt);
      if (e.timedLife > 0) { e.timedLife -= dt; if (e.timedLife <= 0) { e.hp = 0; G.selectedIds.delete(e.id); } }
      if (e.def.zerg && !e.underConstruction && e.hp > 0 && e.hp < e.maxHp && !(e.stasisTimer > 0)) e.hp = Math.min(e.maxHp, e.hp + (e.burrowed ? 3.0 : 0.8) * dt);
      if (e.targetFlash > 0) e.targetFlash = Math.max(0, e.targetFlash - dt);
      if (e.selPulse > 0) e.selPulse = Math.max(0, e.selPulse - dt);
      if (e.stimTimer > 0) e.stimTimer = Math.max(0, e.stimTimer - dt);
      if (e.yamatoCd > 0) e.yamatoCd = Math.max(0, e.yamatoCd - dt);
      if (e.yamatoBeamTimer > 0) e.yamatoBeamTimer = Math.max(0, e.yamatoBeamTimer - dt);
      if (e.mineDeployTimer > 0) e.mineDeployTimer = Math.max(0, e.mineDeployTimer - dt);
      if (e.unloadFlash > 0) e.unloadFlash = Math.max(0, e.unloadFlash - dt);
      if (e.cloakTimer > 0) e.cloakTimer = Math.max(0, e.cloakTimer - dt);
      if (e.stormCd > 0) e.stormCd = Math.max(0, e.stormCd - dt);
      if (e.recallCd > 0) e.recallCd = Math.max(0, e.recallCd - dt);
      if (e.plagueCd > 0) e.plagueCd = Math.max(0, e.plagueCd - dt);
      if (e.matrixTimer > 0) e.matrixTimer = Math.max(0, e.matrixTimer - dt);
      if (e.swarmCd > 0) e.swarmCd = Math.max(0, e.swarmCd - dt);
      if (e.empCd > 0) e.empCd = Math.max(0, e.empCd - dt);
      if (e.stasisTimer > 0) e.stasisTimer = Math.max(0, e.stasisTimer - dt);
      if (e.irradiateTimer > 0) {
        e.irradiateTimer = Math.max(0, e.irradiateTimer - dt);
        const radDmg = 24 * dt;
        if ((e.def.bio || e.def.zerg) && !e.def.isBuilding && e.hp > 0 && !(e.stasisTimer > 0)) {
          e.hp = Math.max(0, e.hp - radDmg);
        }
        for (const o of G.entities) {
          if (o !== e && o.hp > 0 && !(o.stasisTimer > 0) && !o.def.isBuilding && (o.def.bio || o.def.zerg) && dist(e.x, e.y, o.x, o.y) <= 65) {
            o.hp = Math.max(0, o.hp - radDmg);
          }
        }
        if (Math.random() < 0.45) {
          G.particles.push({
            x: e.x + (Math.random() - 0.5) * 28, y: e.y + (Math.random() - 0.5) * 24,
            vx: (Math.random() - 0.5) * 22, vy: -18 - Math.random() * 16,
            life: 0.36, maxLife: 0.36, color: Math.random() < 0.6 ? '#58ff48' : '#a8ff78', size: 3
          });
        }
      }
      if (e.cloakTimer > 0 && e.maxMp > 0 && !(e.stasisTimer > 0)) {
        e.mp = Math.max(0, (e.mp || 0) - 3.2 * dt);
        if (e.mp <= 0) e.cloakTimer = 0;
      } else if (e.maxMp > 0 && e.mp < e.maxMp && !(e.stasisTimer > 0)) {
        e.mp = Math.min(e.maxMp, e.mp + 4.5 * dt);
      }
      if (e.maxShield > 0 && !e.underConstruction && !(e.stasisTimer > 0)) {
        if (e.shieldDelay > 0) e.shieldDelay -= dt;
        else if (e.shield < e.maxShield) {
          const nearBat = e.team === TEAM_PLAYER && G.entities.some(b => b.team === TEAM_PLAYER && (b.type === 'pylon' || b.type === 'nexus') && !b.underConstruction && dist(e.x, e.y, b.x, b.y) <= 185);
          e.shield = Math.min(e.maxShield, e.shield + (nearBat ? 11.0 : 4.0) * dt);
          if (nearBat && Math.random() < 0.28) {
            G.particles.push({ x: e.x + (Math.random() - 0.5) * 18, y: e.y + 4, vx: 0, vy: -22 - Math.random() * 14, life: 0.36, maxLife: 0.36, color: '#58f4ff', size: 2.5 });
          }
        }
      }

      // Authentic Zerg HP Regeneration (2.5x faster while Burrowed!)
      if (e.def.zerg && e.hp < e.maxHp && !(e.stasisTimer > 0)) {
        const onCreepRegen = !e.def.flying && G.entities.some(b => b.def.creep && !b.underConstruction && dist(e.x, e.y, b.x, b.y) <= b.def.creep);
        e.hp = Math.min(e.maxHp, e.hp + (e.burrowed ? 1.15 : (onCreepRegen ? 0.95 : 0.45)) * dt);
        if (e.burrowed && Math.random() < 0.16) {
          G.particles.push({ x: e.x + (Math.random() - 0.5) * 14, y: e.y + 2, vx: 0, vy: -14, life: 0.4, maxLife: 0.4, color: '#68ff78', size: 2.5 });
        }
      }

      // Authentic Racial Red-HP Building Physics (<33% HP): Terran burns down, Protoss sparks plasma, Zerg bleeds ichor
      if (!e.def.isBuilding && e.hp > 0 && e.hp / e.maxHp < 0.34 && ['scv','vulture','tank','wraith','dropship','battlecruiser','probe','dragoon','shuttle','carrier'].includes(e.type) && Math.random() < 0.12) {
        G.particles.push({ x: e.x + (Math.random() - 0.5) * 10, y: e.y - 4, vx: (Math.random() - 0.5) * 8, vy: -16 - Math.random() * 10, life: 0.42, maxLife: 0.42, color: Math.random() < 0.35 ? '#ffe060' : '#4a4e54', size: 3 });
      }
      if (e.def.isBuilding && !e.underConstruction && e.hp / e.maxHp < 0.33) {
        if (!e.def.protoss && !e.def.zerg) {
          // Terran burn-down (-1.875 HP/s, 20/256 HP/frame) & fire/smoke particles handled in updateTerranBuildingBurn()
        } else if (e.def.protoss && Math.random() < 0.28) {
          G.particles.push({
            x: e.x + (Math.random() - 0.5) * e.def.w * 0.55,
            y: e.y + (Math.random() - 0.5) * e.def.h * 0.45,
            vx: (Math.random() - 0.5) * 26, vy: -18 - Math.random() * 20,
            life: 0.32, maxLife: 0.32,
            color: Math.random() > 0.4 ? '#58e8ff' : '#d8ffff', size: 3
          });
        } else if (e.def.zerg && Math.random() < 0.25) {
          G.particles.push({
            x: e.x + (Math.random() - 0.5) * e.def.w * 0.5,
            y: e.y + (Math.random() - 0.5) * e.def.h * 0.35,
            vx: (Math.random() - 0.5) * 12, vy: 8 + Math.random() * 14,
            life: 0.4, maxLife: 0.4,
            color: Math.random() > 0.4 ? '#c03888' : '#801858', size: 3.5
          });
        }
      }

      if (e.recoil > 0) e.recoil = Math.max(0, e.recoil - dt * 5);
      if (e.attackAnimActive || e.recoil > 0) {
        e.attackAnimTime = (Number(e.attackAnimTime) || 0) + dt;
        const _atkDur = getEntityAttackClipDuration(e);
        if (e.recoil <= 0 && e.attackAnimTime >= _atkDur) {
          e.attackAnimActive = false;
          e.attackAnimTime = 0;
        }
      }
      // Damaged Heavy Mech/Capital Units (<38% HP) trail authentic battle smoke!
      if (!e.def.isBuilding && e.def.maxHp >= 140 && e.hp / e.maxHp < 0.38 && Math.random() < 0.28) {
        G.particles.push({ x: e.x + (Math.random()-0.5)*14, y: e.y - 6, vx: (Math.random()-0.5)*12, vy: -22 - Math.random()*16, life: 0.4, maxLife: 0.4, color: e.def.protoss ? '#58e8ff' : '#40444a', size: 3 });
      }
      if (e.def.isBuilding && !e.lifted) updateBuilding(e, dt);
      else {
        if (e.def.isBuilding && e.lifted) updateTerranBuildingBurn(e, dt);
        updateUnit(e, dt);
      }
    }

    // Soft separation
    for (let i = 0; i < G.entities.length; i++) {
      const a = G.entities[i];
      if (a.hp <= 0 || a.def.isBuilding || a.sieged) continue;
      for (let j = i + 1; j < G.entities.length; j++) {
        const b = G.entities[j];
        if (b.hp <= 0 || b.def.isBuilding || (!!a.def.flying !== !!b.def.flying)) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        const minD = a.def.r + b.def.r + 2;
        if (d < minD) {
          const ang = d > 0.01 ? 0 : (((a.id * 7 + b.id * 13) % 360) * Math.PI / 180);
          const push = (minD - d) * 0.42, nx = d > 0.01 ? (dx / d) : Math.cos(ang), ny = d > 0.01 ? (dy / d) : Math.sin(ang);
          if (!b.sieged) { tryNudge(a, -nx * push * 0.5, -ny * push * 0.5); tryNudge(b, nx * push * 0.5, ny * push * 0.5); }
          else tryNudge(a, -nx * push, -ny * push);
        }
      }
      a.x = clamp(a.x, a.def.r + 8, MAP_W - a.def.r - 8);
      a.y = clamp(a.y, a.def.r + 8, MAP_H - a.def.r - 8);
    }

    // Projectiles
    for (let i = G.projectiles.length - 1; i >= 0; i--) {
      const p = G.projectiles[i];
      p.t += dt;
      const target = getEntity(p.targetId);
      if (target && target.hp > 0) { p.tx = target.x; p.ty = target.y; }
      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
      const step = p.speed * dt;
      if (d <= step + 6 || p.t > 2.5) { applyProjectileHit(p); G.projectiles.splice(i, 1); }
      else { p.x += (dx / d) * step; p.y += (dy / d) * step; }
    }

    for (let i = G.particles.length - 1; i >= 0; i--) {
      const pt = G.particles[i]; pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.life <= 0) G.particles.splice(i, 1);
    }
    if (G.boxBadge) { G.boxBadge.t -= dt; if (G.boxBadge.t <= 0) G.boxBadge = null; }
    if (G.miniOrderLine) { G.miniOrderLine.t -= dt; if (G.miniOrderLine.t <= 0) G.miniOrderLine = null; }
    if (G.deathAnims) {
      for (let i = G.deathAnims.length - 1; i >= 0; i--) {
        G.deathAnims[i].t += dt;
        if (G.deathAnims[i].t >= G.deathAnims[i].maxT) G.deathAnims.splice(i, 1);
      }
    }
    for (let i = G.floatTexts.length - 1; i >= 0; i--) {
      const ft = G.floatTexts[i]; ft.life -= dt; ft.y -= 24 * dt;
      if (ft.life <= 0) G.floatTexts.splice(i, 1);
    }
    if (G.decals.length > 120) G.decals.splice(0, G.decals.length - 120);
    if (G.particles.length > 600) G.particles.splice(0, G.particles.length - 600);
    if (G.floatTexts.length > 80) G.floatTexts.splice(0, G.floatTexts.length - 80);
    if (G.ripples.length > 80) G.ripples.splice(0, G.ripples.length - 80);
    for (let i = G.ripples.length - 1; i >= 0; i--) {
      G.ripples[i].t += dt;
      if (G.ripples[i].t >= G.ripples[i].maxT) G.ripples.splice(i, 1);
    }
    for (let i = G.miniPings.length - 1; i >= 0; i--) {
      G.miniPings[i].t += dt;
      if (G.miniPings[i].t >= (G.miniPings[i].maxT || 2.2)) G.miniPings.splice(i, 1);
    }

    let anyDied = false;
    for (let i = G.entities.length - 1; i >= 0; i--) {
      const e = G.entities[i];
      if (e.hp <= 0) {
        anyDied = true;
        spawnExplosion(e.x, e.y, e.def.isBuilding ? 28 : 12, e.team === TEAM_ENEMY ? '#78f058' : '#ff9830');
        G.decals.push({ x: e.x, y: e.y, r: e.def.isBuilding ? 34 : 11, color: e.team === TEAM_ENEMY ? 'rgba(62,148,42,0.55)' : (e.def.isBuilding ? 'rgba(22,18,14,0.65)' : 'rgba(138,22,22,0.52)') });
        if (G.decals.length > 90) G.decals.shift();
        if (isVisibleAt(e.x, e.y) || e.team === TEAM_PLAYER) SFX.explode();
        if (e.team === TEAM_PLAYER) { G.stats.lost++; if (e.def.isBuilding) G.stats.structLost = (G.stats.structLost || 0) + 1; G.selectedIds.delete(e.id); }
        else {
          G.stats.killed++; if (e.def.isBuilding) G.stats.razed = (G.stats.razed || 0) + 1;
          if (['cc', 'nexus', 'hatchery', 'battlecruiser', 'carrier', 'archon', 'ultralisk'].includes(e.type)) {
            G.shake = Math.max(G.shake, 11);
            G.ripples.push({ x: e.x, y: e.y, t: 0, maxT: 1.0, color: '#ffae30', maxR: 72 });
            addAlert(`⚔️ 敌方重型目标 [${e.def.cn}] 已被彻底摧毁！`, 'warn');
          }
        }
        if (e.type === 'bunker' && e.cargo && e.cargo.length > 0) unloadBunker(e);
        else if (e.def.transportCap && e.cargo && e.cargo.length > 0) {
          const lostN = e.cargo.length;
          if (e.team === TEAM_PLAYER) { G.stats.lost += lostN; addAlert(`💥 运输机坠毁，舱内 ${lostN} 名士兵全部阵亡！`, 'warn'); }
          else G.stats.killed += lostN;
          e.cargo = [];
        }
        if (e.type === 'refinery') { const g = G.resources.find(r => r.refineryId === e.id); if (g) g.refineryId = null; }
        if (e.team === TEAM_PLAYER && e.def.isBuilding && e.queue && e.queue.length > 0) {
          let refM = 0, refG = 0;
          for (const qi of e.queue) {
            const qd = DEFS[typeof qi === "string" ? qi : (qi && (qi.unitType || qi.type))];
            if (qd) { refM += (qd.minCost || 0); refG += (qd.gasCost || 0); }
          }
          e.queue = [];
          if (refM > 0 || refG > 0) {
            G.minerals += refM; G.gas += refG;
            addAlert(`💥 ${e.def.cn} 被摧毁，全额退还队列资源 ${refM}矿${refG ? '/' + refG + '气' : ''}`, 'warn');
          }
          updateSupply(); updateTopHud();
        }
        if (G.activeResearch && G.activeResearch.bldId === e.id) {
          const r = G.activeResearch;
          const rM = Math.floor((r.costM || 0) * 0.75), rG = Math.floor((r.costG || 0) * 0.75);
          G.minerals += rM; G.gas += rG;
          G.activeResearch = null;
          updateTopHud();
          addAlert(`⚠ 研发建筑已被摧毁，科技研发中断（按原作规则退还 75%：${rM}矿${rG ? '/' + rG + '气' : ''}）！`, 'warn');
        }
        for (let k = 1; k <= 9; k++) if (G.controlGroups[k] && G.controlGroups[k].includes(e.id)) G.controlGroups[k] = G.controlGroups[k].filter(id => id !== e.id);
        G.entities.splice(i, 1);
      }
    }

    if (G.time - G.lastSampleT >= 4) {
      G.lastSampleT = G.time;
      const pA = G.entities.filter(e => e.team === TEAM_PLAYER && !e.def.isBuilding && !e.def.worker).length;
      const eA = G.entities.filter(e => e.team === TEAM_ENEMY && !e.def.isBuilding && !e.def.worker).length;
      const pB = G.entities.filter(e => e.team === TEAM_PLAYER && e.def.isBuilding && e.hp > 0).length;
      const eB = G.entities.filter(e => e.team === TEAM_ENEMY && e.def.isBuilding && e.hp > 0).length;
      G.timeline.push({ t: G.time, pA, eA, pB, eB, min: Math.floor(G.stats.mined || 0) });
      if (G.timeline.length > 120) G.timeline.shift();
    }
    if (G.mode2v2 && G.scenario === 'melee' && !G.spectator) {
      G.ally2v2Timer -= dt;
      if (G.ally2v2Timer <= 0) {
        G.ally2v2Timer = 13.5;
        const allyNx = G.entities.find(e => e.team === TEAM_PLAYER && e.type === 'nexus' && e.hp > 0 && !e.underConstruction && e.x > MAP_W / 2);
        if (allyNx) {
          const uType = G.time > 70 && Math.random() < 0.45 ? 'dragoon' : 'zealot';
          const u = spawnEntity(uType, allyNx.x - 75, allyNx.y + 65, TEAM_PLAYER);
          updateSupply();
          const eTgt = G.entities.find(e => e.team === TEAM_ENEMY && e.def.isBuilding && e.hp > 0);
          if (eTgt) { u.state = 'attackMove'; u.tx = eTgt.x + (Math.random()-0.5)*70; u.ty = eTgt.y + (Math.random()-0.5)*70; }
        }
      }
    }
    if (G.spectator) {
      G.allyAiTimer -= dt;
      if (G.allyAiTimer <= 0) {
        G.allyAiTimer = 3.8;
        const pBase = G.entities.find(e => e.team === TEAM_PLAYER && e.hp > 0 && !e.underConstruction && !e.lifted && (e.type === 'cc' || e.type === 'nexus' || e.type === 'hatchery'));
        if (pBase) {
          const sx = pBase.x + 85 + (Math.random()-0.5)*40, sy = pBase.y + 75 + (Math.random()-0.5)*40;
          const unitType = G.race === 'protoss' ? (G.time > 60 && Math.random() < 0.4 ? 'dragoon' : 'zealot')
            : G.race === 'zerg' ? (G.time > 60 && Math.random() < 0.45 ? 'hydralisk' : 'zergling')
            : (G.time > 75 && Math.random() < 0.35 ? 'tank' : 'marine');
          const u = spawnEntity(unitType, sx, sy, TEAM_PLAYER);
          G.stats.trained++; updateSupply();
          const eBld = G.entities.find(e => e.team === TEAM_ENEMY && e.def.isBuilding && e.hp > 0);
          if (eBld) { u.state = 'attackMove'; u.tx = eBld.x; u.ty = eBld.y; }
        }
      }
    }
    updateZergAI(dt);

    if (anyDied) { updateSupply(); refreshHud(); checkWinLoss(); }
    else if (Math.floor(G.time * 4) !== Math.floor((G.time - dt) * 4)) {
      updateFog(); updateTopHud(); updateCgTabs(); updateSelectionHudLive();
    }
  }

  function tryNudge(u, dx, dy) {
    const isFly = u.def.flying || u.lifted;
    const nx = clamp(u.x + dx, u.def.r + 8, MAP_W - u.def.r - 8);
    const ny = clamp(u.y + dy, u.def.r + 8, MAP_H - u.def.r - 8);
    if (isFly || !isCliffBlocked(nx, ny)) { u.x = nx; u.y = ny; }
  }

  function moveToward(u, tx, ty, dt) {
    let gx = tx, gy = ty;
    const isFly = u.def.flying || u.lifted;
    if (!isFly && getElevation(u.x, u.y) !== getElevation(tx, ty) && !isOnRamp(u.x, u.y)) {
      const r1x = 675, r1y = 560, r2x = MAP_W - 675, r2y = MAP_H - 560;
      const useR1 = getElevation(u.x, u.y) > 0
        ? (dist(u.x, u.y, r1x, r1y) < dist(u.x, u.y, r2x, r2y))
        : (dist(tx, ty, r1x, r1y) < dist(tx, ty, r2x, r2y));
      gx = useR1 ? r1x : r2x; gy = useR1 ? r1y : r2y;
    }
    const dx = gx - u.x, dy = gy - u.y, d = Math.hypot(dx, dy);
    if (d < 1) return;
    u.angle = Math.atan2(dy, dx); u.turretAngle = u.angle;
    const ensnareMult = u.ensnareTimer > 0 ? 0.5 : 1.0;
    const techSpd = (u.team === TEAM_PLAYER && G.upgrades.atk >= 1 && (u.type === 'zergling' || u.type === 'zealot')) ? 1.34 : 1.0;
    const onCreep = u.def.zerg && !isFly && G.entities.some(b => b.def.creep && !b.underConstruction && dist(u.x, u.y, b.x, b.y) <= b.def.creep);
    const decel = (!u.landTarget && u.state === 'move' && d < 18) ? Math.max(0.42, d / 18) : 1.0;
    const spd = (u.lifted ? 58 : u.def.speed) * (u.stimTimer > 0 ? 1.55 : 1.0) * techSpd * (onCreep ? 1.18 : 1.0) * ensnareMult * decel;
    const step = Math.min(d, spd * dt);
    const prevX = u.x, prevY = u.y;
    const nx = u.x + (dx / d) * step, ny = u.y + (dy / d) * step;
    if (isFly || !isCliffBlocked(nx, ny)) { u.x = nx; u.y = ny; }
    else if (!isCliffBlocked(nx, u.y)) u.x = nx;
    else if (!isCliffBlocked(u.x, ny)) u.y = ny;
    const _movedDist = Math.hypot(u.x - prevX, u.y - prevY);
    u.movedThisTick = _movedDist > 0.01;
    if (u.movedThisTick) {
      u.walkPhase += dt * Math.max(6, spd / 10);
      u.walkAnimTime = (Number(u.walkAnimTime) || 0) + dt;
      if (u.attackAnimActive || u.attackAnimTime > 0 || u.recoil > 0) {
        u.attackAnimActive = false;
        u.attackAnimTime = 0;
        u.recoil = 0;
      }
    }
    if ((u.stimTimer > 0 || techSpd > 1) && Math.random() < 0.25) {
      G.particles.push({ x: u.x, y: u.y + 4, vx: 0, vy: 0, life: 0.16, maxLife: 0.16, color: u.def.protoss ? '#58f0ff' : u.def.zerg ? '#ff5868' : '#ff9848', size: 3 });
    }
  }

  function isBuildingPowered(b) {
    if (!b || !b.def || !b.def.protoss || !['gateway','robotics','stargate','cannon','battery'].includes(b.type)) return true;
    return G.entities.some(py => py.team === b.team && py.type === 'pylon' && !py.underConstruction && py.hp > 0 && dist(b.x, b.y, py.x, py.y) <= 215);
  }

  function loadUnitIntoBunker(b, u) {
    if (!b || b.type !== 'bunker' || b.underConstruction || b.hp <= 0 || b.stasisTimer > 0 || !u || u.hp <= 0 || u.stasisTimer > 0 || u.isHallucination) return false;
    if (u.team !== b.team || !['marine','firebat','ghost','medic'].includes(u.type)) return false;
    if (b.cargo.length >= (b.def.transportCap || 4)) return false;
    const idx = G.entities.indexOf(u);
    if (idx !== -1) G.entities.splice(idx, 1);
    G.selectedIds.delete(u.id);
    u.bunkerTargetId = null; u.state = 'idle';
    b.cargo.push(u);
    return true;
  }
  function unloadBunker(b) {
    if (!b || !b.cargo || b.cargo.length === 0) return 0;
    if (b.hp > 0 && b.stasisTimer > 0) return 0;
    const cnt = b.cargo.length;
    b.cargo.forEach((u, idx) => {
      const ang = (idx / Math.max(1, cnt)) * Math.PI * 2;
      u.x = clamp(b.x + Math.cos(ang) * (b.def.r + 14), 24, MAP_W - 24);
      u.y = clamp(b.y + Math.sin(ang) * (b.def.r + 14), 24, MAP_H - 24);
      u.state = 'idle'; u.bunkerTargetId = null;
      G.entities.push(u);
    });
    b.cargo = [];
    return cnt;
  }

  const TERRAN_BURN_THRESHOLD = 0.33;
  const TERRAN_BURN_DPS = 1.875; // Brood War: 20/256 HP per frame at 24 fps = 1.875 HP/s

  function updateTerranBuildingBurn(b, dt) {
    if (!b || !b.def || !b.def.isBuilding || b.def.protoss || b.def.zerg || b.underConstruction || (b.stasisTimer > 0)) {
      if (b) b.burning = false;
      return;
    }
    if (b.hp > 0 && b.hp < b.maxHp * TERRAN_BURN_THRESHOLD) {
      b.burning = true;
      b.hp = Math.max(0, b.hp - TERRAN_BURN_DPS * dt);
      if (Math.random() < 0.48) {
        G.particles.push({
          x: b.x + (Math.random() - 0.5) * b.def.w * 0.58,
          y: b.y + (Math.random() - 0.5) * b.def.h * 0.48,
          vx: (Math.random() - 0.5) * 14, vy: -24 - Math.random() * 22,
          life: 0.42, maxLife: 0.42,
          color: Math.random() < 0.55 ? '#ff5820' : (Math.random() < 0.7 ? '#ffa828' : '#3a3e44'),
          size: 3 + Math.floor(Math.random() * 3)
        });
      }
    } else {
      b.burning = false;
    }
  }

  function updateBuilding(b, dt) {
    if (b.underConstruction) {
      if (b.def.protoss || b.def.zerg) {
        if (b.def.zerg && Math.random() < 0.25) {
          G.particles.push({ x: b.x + (Math.random() - 0.5) * b.def.w * 0.55, y: b.y + (Math.random() - 0.5) * b.def.h * 0.45, vx: 0, vy: -18, life: 0.35, maxLife: 0.35, color: '#d868ff', size: 3 });
        }
        const step = dt / b.def.buildTime;
        b.buildProgress = Math.min(1, b.buildProgress + step);
        b.hp = Math.min(b.maxHp, b.hp + b.maxHp * step);
        b.shield = Math.min(b.maxShield, b.shield + b.maxShield * step);
        if (Math.random() < 0.35) {
          G.particles.push({ x: b.x + (Math.random()-0.5)*b.def.w*0.6, y: b.y + (Math.random()-0.5)*b.def.h*0.6, vx: 0, vy: -26, life: 0.3, maxLife: 0.3, color: '#68f4ff', size: 3 });
        }
        if (b.buildProgress >= 1) {
          b.underConstruction = false; if (b.team === TEAM_PLAYER) { const bMsg = b.def.protoss ? '折跃完成 (Warp-in complete)' : (b.def.zerg ? '变异完成 (Mutation complete)' : '建造完成 (Job finished)'); recordTechMilestone(`${b.def.cn} 完工`); addAlert(`${b.def.cn} ${bMsg}！`, 'ok'); } b.hp = b.maxHp; b.shield = b.maxShield;
          if (b.type === 'hatchery') { b.larvaCount = 3; b.eggs = []; }
          if (b.def.zerg) { SFX.burrow(); addAlert(`${b.def.cn} 孵化完成！(Mutation Complete)`, 'info'); }
          else {
            SFX.warp();
            if (b.type === 'pylon' && b.team === TEAM_PLAYER) {
              const pw = G.entities.filter(o => o.team === b.team && o.hp > 0 && !o.underConstruction && (o.type === 'gateway' || o.type === 'cannon' || o.type === 'battery') && dist(b.x, b.y, o.x, o.y) <= 215).length;
              G.ripples.push({ x: b.x, y: b.y, t: 0, maxT: 0.75, color: '#58f4ff', maxR: 210 });
              addAlert(`⚡ ${b.def.cn} 折跃完成！灵能场已覆盖 ${pw} 栋星灵建筑`, 'info');
            } else addAlert(`${b.def.cn} 折跃完成！(Warp-In Complete)`, 'info');
          }
          updateSupply(); refreshHud();
        }
      }
      return;
    }
    if (b.addon && !b.addon.done) {
      const ad = ADDON_DEFS[b.addon.id];
      const spd = (G.cheats.fast && b.team === TEAM_PLAYER) ? 5 : 1;
      b.addon.progress = Math.min(1, b.addon.progress + (dt * spd) / (b.addon.buildTime || 5.5));
      if (Math.random() < 0.32) {
        G.particles.push({ x: b.x + b.def.w * 0.54 + (Math.random() - 0.5) * 18, y: b.y + 8 + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * 32, vy: -22 - Math.random() * 20, life: 0.24, maxLife: 0.24, color: Math.random() > 0.4 ? '#88f4ff' : '#ffe878', size: 2 });
      }
      if (b.addon.progress >= 1) {
        b.addon.done = true;
        if (b.team === TEAM_PLAYER) {
          SFX.ready();
          G.floatTexts.push({ x: b.x + b.def.w * 0.52, y: b.y - 12, text: `${ad.icon} ${ad.cn}完成!`, color: '#78f4ff', life: 1.2 });
          recordTechMilestone(`${ad.icon} ${ad.cn} 完工`); addAlert(`✅ ${b.def.cn} 附件 ${ad.cn} 建造完成！（${ad.bonusTxt}）`, 'ok');
          refreshHud();
        }
      }
    } else if (b.addon && b.addon.done && b.addon.id === 'silo' && b.addon.nukeArming) {
      const spd = (G.cheats.fast && b.team === TEAM_PLAYER) ? 5 : 1;
      b.addon.nukeProgress = Math.min(1, (b.addon.nukeProgress || 0) + (dt * spd) / (b.addon.nukeTime || 6.5));
      if (b.addon.nukeProgress >= 1) {
        b.addon.nukeArming = false; b.addon.nukeReady = true;
        if (b.team === TEAM_PLAYER) {
          G.nukeCd = 0; SFX.ready();
          G.floatTexts.push({ x: b.x + b.def.w * 0.52, y: b.y - 14, text: '☢ 核弹就绪!', color: '#ff6858', life: 1.4 });
          addAlert('☢ 核弹发射井装填完毕！幽灵可直接引导免费核打击（冷却 10s）！', 'warn');
          refreshHud();
        }
      }
    }
    if (b.type === 'battery') {
      b.batteryTargetId = null;
      if (isBuildingPowered(b) && !(b.stasisTimer > 0)) {
        b.mp = Math.min(b.maxMp || 200, (b.mp || 0) + 2.2 * dt);
        if (b.mp >= 2) {
          let best = null, bestD = 175;
          for (const ally of G.entities) {
            if (ally.team !== b.team || ally.def.isBuilding || !ally.def.protoss || ally.hp <= 0 || ally.stasisTimer > 0 || ally.shield >= (ally.maxShield || 0)) continue;
            const d = dist(b.x, b.y, ally.x, ally.y);
            if (d < bestD) { bestD = d; best = ally; }
          }
          if (best) {
            const gain = Math.min((best.maxShield || 0) - best.shield, 24 * dt, b.mp * 2);
            best.shield += gain; b.mp = Math.max(0, b.mp - gain * 0.5);
            b.batteryTargetId = best.id;
            if (Math.random() < 0.3) G.particles.push({ x: best.x, y: best.y - 6, vx: (Math.random()-0.5)*14, vy: -18, life: 0.28, maxLife: 0.28, color: '#64f4ff', size: 2.5 });
          }
        }
      }
      return;
    }
    // Brood War Terran Low-HP Building Burn-Down (<33% HP burns at 1.875 HP/s until repaired >=33% HP)
    updateTerranBuildingBurn(b, dt);
    if (!isBuildingPowered(b) || b.stasisTimer > 0) return;
    if (b.def.dmg && b.cd <= 0) {
      if (b.type === 'bunker') {
        const webbed = G.dwebs.some(dw => dist(b.x, b.y, dw.x, dw.y) <= (dw.r || 95));
        const shooters = webbed ? [] : (b.cargo || []).filter(c => c.type !== 'medic');
        if (shooters.length > 0) {
          const enemy = findNearestEnemy(b, b.def.range);
          if (enemy) {
            const tgtFly = !!(enemy.def.flying || enemy.lifted);
            const eligible = tgtFly ? shooters.filter(c => !c.def.groundOnly) : shooters;
            if (eligible.length > 0) {
              const totalDmg = eligible.reduce((acc, c) => acc + (c.def.dmg || 7), 0);
              b.cd = b.def.cooldown; startEntityAttackAnimation(b);
              const audible = isVisibleAt(b.x, b.y) || b.team === TEAM_PLAYER;
              if (audible) SFX.rifle();
              G.particles.push({ x: b.x - 12, y: b.y + 4, vx: 0, vy: 0, life: 0.09, maxLife: 0.09, color: '#fff488', size: 5 });
              G.particles.push({ x: b.x + 12, y: b.y + 4, vx: 0, vy: 0, life: 0.09, maxLife: 0.09, color: '#fff488', size: 5 });
              const atkBonus = (b.team === TEAM_PLAYER ? G.upgrades.atk : 0) * eligible.length * 2;
              G.projectiles.push({ x: b.x, y: b.y, tx: enemy.x, ty: enemy.y, targetId: enemy.id, attackerId: b.id, team: b.team, dmg: totalDmg + atkBonus, splash: 0, speed: 820, kind: 'bullet', t: 0 });
            }
          }
        }
      } else {
        const enemy = findNearestEnemy(b, b.def.range);
        if (enemy) fireWeapon(b, enemy);
      }
    }
    if (b.type === 'hatchery') {
      if ((b.larvaCount || 0) < 3) {
        b.larvaTimer = (b.larvaTimer || 0) + dt;
        if (b.larvaTimer >= 9.0) {
          b.larvaTimer -= 9.0;
          b.larvaCount = Math.min(3, (b.larvaCount || 0) + 1);
          if (b.team === TEAM_PLAYER && G.selectedIds.has(b.id)) refreshHud();
        }
      } else b.larvaTimer = 0;
      if (b.eggs && b.eggs.length > 0) {
        const fastM = (G.cheats.fast && b.team === TEAM_PLAYER) ? 5 : 1;
        for (let i = b.eggs.length - 1; i >= 0; i--) {
          const egg = b.eggs[i], uDef = DEFS[egg.type];
          const supNeed = (uDef.supply ?? 1) * (uDef.pairSpawn ? 2 : 1);
          if (b.team === TEAM_PLAYER && supNeed > 0 && (G.supplyActive ?? G.supplyUsed) + supNeed > G.supplyMax && egg.progress >= egg.buildTime * 0.95) continue;
          egg.progress += dt * fastM;
          if (egg.progress >= egg.buildTime) {
            b.eggs.splice(i, 1);
            const ang = Math.atan2(b.rallyY - b.y, b.rallyX - b.x);
            const u = spawnEntity(egg.type, b.x + Math.cos(ang) * (b.def.r + uDef.r + 8), b.y + Math.sin(ang) * (b.def.r + uDef.r + 8), b.team);
            if (uDef.pairSpawn) { const u2 = spawnEntity(egg.type, u.x + 14, u.y + 10, b.team); u2.state = 'attackMove'; u2.tx = b.rallyX; u2.ty = b.rallyY; }
            if (b.team === TEAM_PLAYER) {
              G.stats.trained++; SFX.ready(); SFX.playUnitVoice(egg.type, 'ready', 0.85);
              if (u.def.worker) {
                const g = findNearestResource(b.rallyX, b.rallyY, 'geyser');
                const m = findNearestResource(b.rallyX, b.rallyY, 'mineral');
                const rRes = b.rallyResId ? G.resources.find(r => r.id === b.rallyResId && r.amount > 0) : null;
                if (rRes && (rRes.kind === 'mineral' || rRes.refineryId)) { u.state = 'gather'; u.resId = rRes.id; G.floatTexts.push({ x: u.x, y: u.y - 18, text: rRes.kind === 'mineral' ? '⛏ 自动采矿' : '⛽ 自动采气', color: rRes.kind === 'mineral' ? '#48e8ff' : '#58ff78', life: 1.1 }); }
                else if (g && g.refineryId && dist(b.rallyX, b.rallyY, g.x, g.y) < 120) { u.state = 'gather'; u.resId = g.id; }
                else if (m && dist(b.rallyX, b.rallyY, m.x, m.y) < 130) { u.state = 'gather'; u.resId = m.id; }
                else { u.state = 'move'; u.tx = b.rallyX; u.ty = b.rallyY; }
              } else { u.state = 'attackMove'; u.tx = b.rallyX; u.ty = b.rallyY; }
              updateSupply(); refreshHud();
            }
          }
        }
      }
    }
    if (b.queue.length > 0) {
      const nextType = b.queue[0], uDef = DEFS[nextType];
      const supNeed = (uDef.supply ?? 1) * (uDef.pairSpawn ? 2 : 1);
      if (b.team === TEAM_PLAYER && supNeed > 0 && (G.supplyActive ?? G.supplyUsed) + supNeed > G.supplyMax && b.prodProgress >= uDef.buildTime * 0.95) return;
      b.prodProgress += dt * getBuildingProdSpeed(b);
      if (b.prodProgress >= uDef.buildTime) {
        b.queue.shift(); b.prodProgress = 0;
        const ang = Math.atan2(b.rallyY - b.y, b.rallyX - b.x);
        const u = spawnEntity(nextType, b.x + Math.cos(ang) * (b.def.r + uDef.r + 8), b.y + Math.sin(ang) * (b.def.r + uDef.r + 8), b.team);
        if (uDef.pairSpawn) { const u2 = spawnEntity(nextType, u.x + 14, u.y + 10, b.team); u2.state = 'attackMove'; u2.tx = b.rallyX; u2.ty = b.rallyY; }
        if (b.team === TEAM_PLAYER) {
          G.stats.trained++; SFX.ready(); SFX.playUnitVoice(nextType, 'ready', 0.85);
          if (u.type === 'battlecruiser') SFX.speak('Battlecruiser operational');
          else if (u.type === 'carrier') SFX.speak('Carrier has arrived');
          if (u.def.worker) {
            const g = findNearestResource(b.rallyX, b.rallyY, 'geyser');
            const m = findNearestResource(b.rallyX, b.rallyY, 'mineral');
            const rRes = b.rallyResId ? G.resources.find(r => r.id === b.rallyResId && r.amount > 0) : null;
                if (rRes && (rRes.kind === 'mineral' || rRes.refineryId)) { u.state = 'gather'; u.resId = rRes.id; G.floatTexts.push({ x: u.x, y: u.y - 18, text: rRes.kind === 'mineral' ? '⛏ 自动采矿' : '⛽ 自动采气', color: rRes.kind === 'mineral' ? '#48e8ff' : '#58ff78', life: 1.1 }); }
                else if (g && g.refineryId && dist(b.rallyX, b.rallyY, g.x, g.y) < 120) { u.state = 'gather'; u.resId = g.id; }
            else if (m && dist(b.rallyX, b.rallyY, m.x, m.y) < 130) { u.state = 'gather'; u.resId = m.id; }
            else { u.state = 'move'; u.tx = b.rallyX; u.ty = b.rallyY; }
          } else { u.state = 'attackMove'; u.tx = b.rallyX; u.ty = b.rallyY; }
          updateSupply(); refreshHud();
        }
      }
    }
  }

  function updateUnit(u, dt) {
    if (u.lifted && u.landTarget) {
      if (dist(u.x, u.y, u.landTarget.x, u.landTarget.y) <= 18) {
        completeBuildingLanding(u, u.landTarget.x, u.landTarget.y);
        return;
      }
      if (u.state !== 'move') {
        u.state = 'move'; u.tx = u.landTarget.x; u.ty = u.landTarget.y; u.waypoints = [];
      }
    }
    if (u.siegeTrans > 0 || u.stasisTimer > 0 || u.lockdownTimer > 0 || (u.burrowed && u.type !== 'lurker')) { if (u.siegeTrans > 0) u.siegeTrans -= dt; return; }
    if (u.transportTargetId) {
      const tr = getEntity(u.transportTargetId);
      if (!tr || tr.hp <= 0 || tr.stasisTimer > 0 || tr.lockdownTimer > 0 || u.isHallucination || tr.cargo.length >= (tr.def.transportCap || 6)) { u.transportTargetId = null; u.state = 'idle'; }
      else if (dist(u.x, u.y, tr.x, tr.y) <= tr.def.r + u.def.r + 30) {
        tr.cargo.push(u); G.selectedIds.delete(u.id);
        const idxU = G.entities.indexOf(u); if (idxU !== -1) G.entities.splice(idxU, 1);
        u.transportTargetId = null; refreshHud(); return;
      } else { moveToward(u, tr.x, tr.y, dt); return; }
    }
    if (u.bunkerTargetId) {
      const bnk = getEntity(u.bunkerTargetId);
      if (!bnk || bnk.hp <= 0 || bnk.underConstruction || bnk.stasisTimer > 0 || u.isHallucination || bnk.cargo.length >= (bnk.def.transportCap || 4)) { u.bunkerTargetId = null; u.state = 'idle'; }
      else if (dist(u.x, u.y, bnk.x, bnk.y) <= bnk.def.r + u.def.r + 18) {
        if (loadUnitIntoBunker(bnk, u)) { if (bnk.team === TEAM_PLAYER) { SFX.click(); refreshHud(); } return; }
      } else { moveToward(u, bnk.x, bnk.y, dt); return; }
    }
    if (u.def.zerg && !u.def.isBuilding && !u.burrowed && u.hp > 0 && u.hp < u.maxHp) {
      const onCr = !u.def.flying && isOnFriendlyCreep(u.x, u.y, u.team);
      u.hp = Math.min(u.maxHp, u.hp + (onCr ? 1.8 : 0.45) * dt);
      if (onCr && Math.random() < 0.06) G.particles.push({ x: u.x + (Math.random()-0.5)*12, y: u.y - 4, vx: 0, vy: -14, life: 0.35, maxLife: 0.35, color: '#d878ff', size: 2 });
    }
    if (u.burrowed) {
      u.hp = Math.min(u.maxHp, u.hp + 2.2 * dt);
      if (u.type === 'lurker' && u.cd <= 0) {
        const enemy = findNearestEnemy(u, u.def.range);
        if (enemy && !enemy.def.flying) {
          u.cd = u.def.cooldown;
          const ang = Math.atan2(enemy.y - u.y, enemy.x - u.x);
          u.angle = ang; u.renderAngle = ang; startEntityAttackAnimation(u); u.targetId = enemy.id;
          SFX.burrow();
          // Piercing line of 6 erupting subterranean spikes!
          for (let k = 1; k <= 6; k++) {
            const sx = u.x + Math.cos(ang) * (k * 34), sy = u.y + Math.sin(ang) * (k * 34);
            G.particles.push({ x: sx, y: sy, vx: 0, vy: -28, life: 0.34, maxLife: 0.34, color: '#e8d080', size: 6 });
            G.ripples.push({ x: sx, y: sy, t: 0, maxT: 0.28, color: '#c88848', maxR: 16 });
            for (const e of G.entities) {
              if (e.team !== u.team && !e.def.flying && e.hp > 0 && dist(sx, sy, e.x, e.y) <= e.def.r + 18) {
                dealDamage(u, e, u.def.dmg, 0);
              }
            }
          }
        }
      }
      return;
    }

    // SCV Building (circles around construction site with welding sparks!)
    if (u.state === 'build' && u.buildTargetId) {
      const site = getEntity(u.buildTargetId);
      if (!site || site.hp <= 0 || !site.underConstruction) { u.state = 'idle'; u.buildTargetId = null; return; }
      const d = dist(u.x, u.y, site.x, site.y);
      if (d > site.def.r + u.def.r + 16) { moveToward(u, site.x, site.y, dt); }
      else {
        u.buildOrbit += dt * 0.85;
        const ox = site.x + Math.cos(u.buildOrbit) * (site.def.r + 10);
        const oy = site.y + Math.sin(u.buildOrbit) * (site.def.r + 10);
        if (!isCliffBlocked(ox, oy)) { u.x += (ox - u.x) * 4 * dt; u.y += (oy - u.y) * 4 * dt; }
        u.angle = Math.atan2(site.y - u.y, site.x - u.x);
        const step = dt / site.def.buildTime;
        site.buildProgress = Math.min(1, site.buildProgress + step);
        site.hp = Math.min(site.maxHp, site.hp + site.maxHp * step);
        if (Math.random() < 0.45) {
          G.particles.push({
            x: u.x + Math.cos(u.angle) * 12, y: u.y + Math.sin(u.angle) * 12,
            vx: (Math.random() - 0.5) * 48, vy: -22 - Math.random() * 34,
            life: 0.22, maxLife: 0.22, color: Math.random() > 0.4 ? '#88f4ff' : '#ffe878', size: 2
          });
        }
        if (site.buildProgress >= 1) {
          site.underConstruction = false; site.hp = site.maxHp;
          u.state = 'idle'; u.buildTargetId = null;
          if (site.type === 'refinery') {
            const gys = G.resources.find(r => r.kind === 'geyser' && r.refineryId === site.id);
            if (gys) { u.state = 'gather'; u.resId = gys.id; }
          } else {
            const nearMin = findNearestResource(u.x, u.y, 'mineral');
            if (nearMin && dist(u.x, u.y, nearMin.x, nearMin.y) < 420) { u.state = 'gather'; u.resId = nearMin.id; }
          }
          if (u.team === TEAM_PLAYER) {
            SFX.ready();
            G.ai.lastAlertX = site.x; G.ai.lastAlertY = site.y;
            recordTechMilestone(`${site.def.cn} 完工`); addAlert(`${site.def.cn} 建造完成！(SCV good to go)`, 'info');
            updateSupply(); refreshHud();
            if (site.type === 'refinery') {
              const g = G.resources.find(r => r.refineryId === site.id);
              if (g) { u.state = 'gather'; u.resId = g.id; }
            }
          }
        }
      }
      return;
    }

    // SCV Repair (Repairs damaged Terran Buildings & Mech units!)
    if (u.state === 'repair' && u.targetId) {
      const tgt = getEntity(u.targetId);
      if (!tgt || tgt.hp <= 0 || tgt.hp >= tgt.maxHp || tgt.underConstruction || tgt.def.protoss || tgt.def.zerg || tgt.lifted || tgt.stasisTimer > 0) { u.state = 'idle'; u.targetId = null; return; }
      const d = dist(u.x, u.y, tgt.x, tgt.y);
      if (d > tgt.def.r + u.def.r + 14) { moveToward(u, tgt.x, tgt.y, dt); }
      else {
        u.angle = Math.atan2(tgt.y - u.y, tgt.x - u.x);
        if (G.minerals >= 1) {
          tgt.hp = Math.min(tgt.maxHp, tgt.hp + 26 * dt);
          if (tgt.burning && tgt.hp >= tgt.maxHp * TERRAN_BURN_THRESHOLD) tgt.burning = false;
          G.minerals = Math.max(0, G.minerals - 2.5 * dt);
          if (Math.random() < 0.4) {
            G.particles.push({
              x: u.x + Math.cos(u.angle) * 12, y: u.y + Math.sin(u.angle) * 12,
              vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 26,
              life: 0.2, maxLife: 0.2, color: '#78f4ff', size: 2
            });
          }
        } else {
          u.state = 'idle'; u.targetId = null;
        }
      }
      return;
    }

    // Idle SCV Auto-Repair nearby damaged grounded Terran structures or mechs!
    if (u.type === 'scv' && u.state === 'idle' && G.minerals >= 2) {
      const hurt = G.entities.find(e => e.team === TEAM_PLAYER && (e.def.isBuilding || e.def.mech) && !e.def.protoss && !e.def.zerg && !e.underConstruction && !e.lifted && !e.def.flying && !(e.stasisTimer > 0) && e.hp > 0 && e.hp < e.maxHp && dist(u.x, u.y, e.x, e.y) < 175);
      if (hurt) { u.state = 'repair'; u.targetId = hurt.id; return; }
    }
    // Worker Gathering
    if (u.def.worker && (u.state === 'gather' || u.state === 'returnCargo')) {
      if (u.state === 'gather') {
        let res = getResource(u.resId);
        const refEnt = (res && res.kind === 'geyser' && res.refineryId) ? getEntity(res.refineryId) : null;
        if (!res || (res.kind === 'mineral' && res.amount <= 0) || (res.kind === 'geyser' && (!refEnt || refEnt.hp <= 0 || refEnt.underConstruction))) {
          if (res && res.kind === 'mineral' && res.amount <= 0 && u.team === TEAM_PLAYER && !res.announced) {
            res.announced = true; addAlert('晶体矿脉已枯竭！(Mineral field depleted)', 'warn'); SFX.speak('Mineral field depleted');
          }
          res = findNearestResource(u.x, u.y, 'mineral');
          if (!res) { u.state = 'idle'; return; }
          u.resId = res.id;
        }
        if (res.kind === 'geyser' && res.amount <= 0 && u.team === TEAM_PLAYER && !res.announced) {
          res.announced = true; addAlert('高能瓦斯泉已枯竭（转为每次 2 气低产）', 'warn');
        }
        if (dist(u.x, u.y, res.x, res.y) > res.r + u.def.r + 8) moveToward(u, res.x, res.y, dt);
        else {
          u.angle = Math.atan2(res.y - u.y, res.x - u.x);
          u.gatherTimer += dt;
          if (Math.random() < 0.3) {
            G.particles.push({
              x: res.x + (Math.random() - 0.5) * 14, y: res.y + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 32, vy: -20 - Math.random() * 20,
              life: 0.2, maxLife: 0.2, color: res.kind === 'mineral' ? '#90f8ff' : '#70ff70', size: 2
            });
          }
          if (u.gatherTimer >= 1.95) {
            u.gatherTimer = 0;
            const amt = (res.kind === 'geyser' && res.amount <= 0) ? 2 : Math.min(res.gold ? 12 : 8, res.amount);
            res.amount = Math.max(0, res.amount - amt); u.cargoType = res.kind; u.cargoAmt = amt; u.state = 'returnCargo';
          }
        }
      } else {
        const drop = findNearestDropoff(u.x, u.y, u.team);
        if (!drop) { u.state = 'idle'; return; }
        if (dist(u.x, u.y, drop.x, drop.y) > drop.def.r + u.def.r + 10) moveToward(u, drop.x, drop.y, dt);
        else {
          if (u.team === TEAM_PLAYER) {
            if (u.cargoType === 'mineral') {
              G.minerals += u.cargoAmt; G.stats.mined += u.cargoAmt;
              G.floatTexts.push({ x: drop.x, y: drop.y - 24, text: `+${u.cargoAmt}`, color: '#68f4ff', life: 0.75 });
            } else {
              G.gas += u.cargoAmt; G.stats.mined += u.cargoAmt; G.stats.gasMined = (G.stats.gasMined || 0) + u.cargoAmt;
              G.floatTexts.push({ x: drop.x, y: drop.y - 24, text: `+${u.cargoAmt}`, color: '#68ff78', life: 0.75 });
            }
          } else G.ai.minerals += u.cargoAmt;
          u.cargoAmt = 0; u.cargoType = null; u.state = 'gather';
        }
      }
      return;
    }

    const techRng = (u.team === TEAM_PLAYER && G.upgrades.atk >= 1 && (u.type === 'marine' || u.type === 'dragoon' || u.type === 'hydralisk')) ? 34 : 0;
    const range = (u.sieged ? u.def.siegeRange : u.def.range) + techRng;
    const minRange = u.sieged ? u.def.siegeMinRange : 0;

    // Terran Medic Auto-Heal Bio Units!
    if (u.def.healer) {
      u.healTargetId = null;
      let patient = null, bestD = 180;
      for (const ally of G.entities) {
        if (ally.team !== u.team || !ally.def.bio || ally.id === u.id || ally.hp <= 0 || ally.hp >= ally.maxHp || ally.stasisTimer > 0) continue;
        const d = dist(u.x, u.y, ally.x, ally.y);
        if (d < bestD) { bestD = d; patient = ally; }
      }
      if (patient) {
        if (bestD <= u.def.range) {
          u.angle = Math.atan2(patient.y - u.y, patient.x - u.x);
          u.healTargetId = patient.id;
          if (u.cd <= 0) {
            u.cd = u.def.cooldown;
            patient.hp = Math.min(patient.maxHp, patient.hp + u.def.heal);
            SFX.heal();
            G.particles.push({ x: patient.x, y: patient.y - 8, vx: (Math.random()-0.5)*16, vy: -22, life: 0.35, maxLife: 0.35, color: '#70ff98', size: 3 });
          }
          return;
        } else if (u.state !== 'move' && u.state !== 'hold') {
          moveToward(u, patient.x, patient.y, dt);
          return;
        }
      }
    }

    const maxWepRange = u.sieged ? range : Math.max(range, u.def.airRange || 0);

    // Hold Position (fires at enemies in range without chasing!)
    if (u.state === 'hold') {
      if (u.type === 'lurker' && !u.burrowed) return;
      const enemy = findNearestEnemy(u, maxWepRange, minRange);
      if (enemy) {
        const eFly = !!(enemy.def.flying || enemy.lifted);
        const effHoldRange = (!u.sieged && eFly && u.def.airRange) ? u.def.airRange : range;
        const hd = Math.max(0, dist(u.x, u.y, enemy.x, enemy.y) - enemy.def.r);
        if (hd <= effHoldRange && hd >= minRange) {
          u.turretAngle = Math.atan2(enemy.y - u.y, enemy.x - u.x);
          if (!u.sieged) u.angle = u.turretAngle;
          if (u.cd <= 0) fireWeapon(u, enemy);
        }
      }
      return;
    }

    if (u.state === 'attack' && u.targetId) {
      const target = getEntity(u.targetId);
      const tgtFly = target ? !!(target.def.flying || target.lifted) : false;
      const invalidDomain = target && (target.team === u.team || target.stasisTimer > 0 || (u.type === 'lurker' && !u.burrowed) || (u.def.dmg <= 0 && !u.sieged) || (u.def.groundOnly && tgtFly) || (u.def.antiAirOnly && !tgtFly) || !isDetectedBy(target, u.team));
      if (!target || target.hp <= 0 || invalidDomain) { u.targetId = null; if (u.waypoints && u.waypoints.length > 0) { const nxt = u.waypoints.shift(); u.tx = nxt.x; u.ty = nxt.y; u.state = nxt.mode; } else u.state = 'idle'; }
      else {
        const d = Math.max(0, dist(u.x, u.y, target.x, target.y) - target.def.r);
        const effRange = (!u.sieged && tgtFly && u.def.airRange) ? u.def.airRange : range;
        if (d <= effRange && d >= minRange) {
          u.turretAngle = Math.atan2(target.y - u.y, target.x - u.x);
          if (!u.sieged) u.angle = u.turretAngle;
          if (u.cd <= 0) fireWeapon(u, target);
        } else if (!u.sieged) moveToward(u, target.x, target.y, dt);
        return;
      }
    }

    if (u.state === 'move') {
      if (u.sieged) { u.state = 'idle'; return; }
      if (dist(u.x, u.y, u.tx, u.ty) <= 12) {
        if (u.lifted && u.landTarget) {
          completeBuildingLanding(u, u.landTarget.x, u.landTarget.y);
          return;
        }
        if (u.waypoints.length > 0) {
          const nxt = u.waypoints.shift();
          u.tx = nxt.x; u.ty = nxt.y; u.state = nxt.mode;
        } else u.state = 'idle';
      } else moveToward(u, u.tx, u.ty, dt);
      return;
    }

    // Patrol / Attack-Move / Idle auto-engagement
    const aggroRange = u.sieged ? range : Math.max(maxWepRange + 80, 195);
    const enemy = (u.type === 'lurker' && !u.burrowed) ? null : findNearestEnemy(u, aggroRange, minRange);
    if (enemy) {
      const eFly = !!(enemy.def.flying || enemy.lifted);
      const effAutoRange = (!u.sieged && eFly && u.def.airRange) ? u.def.airRange : range;
      const d = Math.max(0, dist(u.x, u.y, enemy.x, enemy.y) - enemy.def.r);
      if (d <= effAutoRange && d >= minRange) {
        u.turretAngle = Math.atan2(enemy.y - u.y, enemy.x - u.x);
        if (!u.sieged) u.angle = u.turretAngle;
        if (u.cd <= 0) fireWeapon(u, enemy);
        return;
      } else if (!u.sieged && u.def.dmg > 0 && (u.state === 'attackMove' || u.state === 'patrol' || !u.def.worker)) {
        moveToward(u, enemy.x, enemy.y, dt);
        return;
      }
    }

    if (u.state === 'patrol' && !u.sieged) {
      const px = u.patrolDir === 1 ? u.patrolBx : u.patrolAx;
      const py = u.patrolDir === 1 ? u.patrolBy : u.patrolAy;
      if (dist(u.x, u.y, px, py) <= 14) u.patrolDir *= -1;
      else moveToward(u, px, py, dt);
    } else if (u.state === 'attackMove' && !u.sieged) {
      if (dist(u.x, u.y, u.tx, u.ty) <= 15) {
        if (u.waypoints.length > 0) {
          const nxt = u.waypoints.shift();
          u.tx = nxt.x; u.ty = nxt.y; u.state = nxt.mode;
        } else u.state = 'idle';
      } else moveToward(u, u.tx, u.ty, dt);
    }
  }

  function isDetectedBy(target, viewerTeam) {
    if (!(target.cloakTimer > 0 || target.def.permCloak || target.burrowed || target.arbiterCloak)) return true;
    if (target.ensnareTimer > 0) return true;
    for (const d of G.entities) {
      if (d.team === viewerTeam && !d.underConstruction && d.def.detector && !d.blinded && !(d.stasisTimer > 0) && !(d.lockdownTimer > 0) && d.hp > 0 && isBuildingPowered(d) && dist(d.x, d.y, target.x, target.y) <= 245) return true;
    }
    for (const sc of G.scans) {
      if ((sc.team ?? TEAM_PLAYER) === viewerTeam && dist(sc.x, sc.y, target.x, target.y) <= 260) return true;
    }
    return false;
  }

  function findNearestEnemy(unit, maxRange, minRange = 0) {
    let best = null, bestD = Infinity;
    for (const e of G.entities) {
      if (e.team === unit.team || e.hp <= 0 || e.stasisTimer > 0) continue;
      if (unit.def.antiAirOnly && !e.def.flying && !e.lifted) continue;
      if (unit.def.groundOnly && (e.def.flying || e.lifted)) continue;
      if (!isDetectedBy(e, unit.team)) continue; // Stealth vs Detection!
      if (unit.team === TEAM_PLAYER && !isVisibleAt(e.x, e.y)) continue;
      const d = dist(unit.x, unit.y, e.x, e.y) - e.def.r;
      if (d <= maxRange && d >= minRange && d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  function fireWeapon(attacker, target) {
    if (attacker.type === 'carrier' && (attacker.interceptors || 0) <= 0) return;
    if (attacker.isHallucination) { attacker.cd = attacker.def.cooldown; startEntityAttackAnimation(attacker); return; }
    const isSiege = attacker.sieged;
    const tgtFly = target.def.flying || target.lifted;
    const baseDmg = attacker.type === 'carrier' ? (attacker.interceptors || 0) * 6 : (isSiege ? attacker.def.siegeDmg : ((tgtFly && attacker.def.airDmg) ? attacker.def.airDmg : attacker.def.dmg));
    const bonus = attacker.team === TEAM_PLAYER ? G.upgrades.atk * (isSiege ? 5 : 2) : 0;
    const vetBonus = (attacker.kills >= 10 ? 3 : (attacker.kills >= 6 ? 2 : (attacker.kills >= 3 ? 1 : 0)));
    const dmg = baseDmg + bonus + vetBonus;
    const baseCd = isSiege ? attacker.def.siegeCooldown : attacker.def.cooldown;
    attacker.cd = baseCd / (attacker.stimTimer > 0 ? 1.6 : 1.0);
    const muzzleAng = Math.atan2(target.y - attacker.y, target.x - attacker.x);
    attacker.angle = muzzleAng;
    attacker.turretAngle = muzzleAng;
    attacker.renderAngle = muzzleAng;
    startEntityAttackAnimation(attacker);
    const mx = attacker.x + Math.cos(muzzleAng) * (attacker.def.r + 5);
    const my = attacker.y + Math.sin(muzzleAng) * (attacker.def.r + 5);
    const muzCol = attacker.def.protoss ? '#78f4ff' : (attacker.def.zerg ? '#98ff58' : '#ffe878');
    G.particles.push({ x: mx, y: my, vx: Math.cos(muzzleAng) * 24, vy: Math.sin(muzzleAng) * 24, life: 0.12, maxLife: 0.12, color: muzCol, size: isSiege ? 5.5 : 3.5 });
    G.particles.push({ x: mx, y: my, vx: Math.cos(muzzleAng + 0.5) * 16, vy: Math.sin(muzzleAng + 0.5) * 16, life: 0.10, maxLife: 0.10, color: '#ffffff', size: 2 });
    const splash = isSiege ? attacker.def.siegeSplash : (attacker.def.splash || 0);
    const projType = isSiege ? 'siegeShell' : ((tgtFly && attacker.def.airProj) ? attacker.def.airProj : attacker.def.proj);
    const audible = isVisibleAt(attacker.x, attacker.y) || attacker.team === TEAM_PLAYER;

    // Protoss Disruption Web disables attacks from ground units/buildings inside the web
    if (!attacker.def.flying && !attacker.lifted && G.dwebs.some(dw => dist(attacker.x, attacker.y, dw.x, dw.y) <= (dw.r || 95))) {
      G.floatTexts.push({ x: attacker.x, y: attacker.y - 16, text: 'WEB!', color: '#b488ff', life: 0.6 });
      return;
    }
    // Zerg Dark Swarm blocks all non-melee ranged fire against targets inside the cloud!
    if (projType !== 'melee' && !isSiege && splash <= 0 && !target.def.flying && !target.lifted && G.swarms.some(sw => dist(target.x, target.y, sw.x, sw.y) <= (sw.r || 102))) {
      G.floatTexts.push({ x: target.x, y: target.y - 16, text: 'SWARM!', color: '#f8a838', life: 0.65 });
      return;
    }
    // Classic SC1 Low-Ground to High-Ground 30% Miss Mechanic!
    const uphillMiss = !isSiege && projType !== 'melee' && !attacker.def.flying && !attacker.lifted && !target.def.flying && !target.lifted && getElevation(attacker.x, attacker.y) < getElevation(target.x, target.y) && Math.random() < 0.30;
    if (uphillMiss) {
      if (audible) { if (projType === 'bullet') SFX.rifle(); else SFX.acid(); }
      G.floatTexts.push({ x: target.x, y: target.y - 16, text: 'MISS', color: '#d0d8e0', life: 0.7 });
      return;
    }

    if (attacker.def.suicide) {
      if (audible) SFX.explode();
      dealDamage(attacker, target, dmg, splash);
      spawnExplosion(attacker.x, attacker.y - 6, splash > 0 ? 44 : 22, splash > 0 ? '#88ff38' : '#ff6830');
      if (splash > 0) { G.ripples.push({ x: attacker.x, y: attacker.y, t: 0, maxT: 0.75, color: '#78ff48', maxR: splash }); G.shake = Math.max(G.shake, 7); }
      attacker.hp = 0; G.selectedIds.delete(attacker.id);
      return;
    }
    if (projType === 'melee') {
      dealDamage(attacker, target, dmg, splash);
      if (audible) SFX.slash();
      // Visible Psi-Blade / Claw Slash Arc VFX!
      G.ripples.push({ x: target.x, y: target.y, t: 0, maxT: 0.24, color: attacker.type === 'zealot' ? '#58f4ff' : attacker.type === 'ultralisk' ? '#f8e498' : '#ff6848', maxR: attacker.type === 'ultralisk' ? 38 : 18 });
      if (attacker.type === 'ultralisk') {
        for (let k = 0; k < 4; k++) G.particles.push({ x: target.x + (Math.random()-0.5)*22, y: target.y + (Math.random()-0.5)*22, vx: (Math.random()-0.5)*60, vy: -24, life: 0.24, maxLife: 0.24, color: '#fff2b0', size: 4 });
      }
      G.particles.push({ x: target.x + (Math.random() - 0.5) * 10, y: target.y + (Math.random() - 0.5) * 10, vx: 0, vy: -14, life: 0.16, maxLife: 0.16, color: target.team === TEAM_ENEMY ? '#78ff58' : '#ff5848', size: 4 });
      return;
    }
    if (projType === 'spine') {
      if (audible) SFX.burrow();
      for (let k = 1; k <= 3; k++) {
        const sx = attacker.x + (target.x - attacker.x) * (k / 3.2), sy = attacker.y + (target.y - attacker.y) * (k / 3.2);
        G.particles.push({ x: sx, y: sy, vx: 0, vy: -14, life: 0.2, maxLife: 0.2, color: '#4a3222', size: 4 });
      }
      G.particles.push({ x: target.x, y: target.y - 6, vx: 0, vy: -36, life: 0.28, maxLife: 0.28, color: '#f4e098', size: 7 });
      G.ripples.push({ x: target.x, y: target.y, t: 0, maxT: 0.25, color: '#d83848', maxR: 20 });
      dealDamage(attacker, target, dmg, 0);
      return;
    }
    if (projType === 'bullet') {
      if (audible) SFX.rifle();
      if (attacker.type === 'bunker') {
        G.particles.push({ x: attacker.x - 12, y: attacker.y + 4, vx: 0, vy: 0, life: 0.09, maxLife: 0.09, color: '#fff488', size: 5 });
        G.particles.push({ x: attacker.x + 12, y: attacker.y + 4, vx: 0, vy: 0, life: 0.09, maxLife: 0.09, color: '#fff488', size: 5 });
      } else {
        G.particles.push({ x: attacker.x + Math.cos(attacker.turretAngle) * 14, y: attacker.y + Math.sin(attacker.turretAngle) * 14, vx: 0, vy: 0, life: 0.08, maxLife: 0.08, color: '#fff488', size: 6 });
      }
      G.particles.push({ x: attacker.x, y: attacker.y - 2, vx: (Math.random() - 0.5) * 35, vy: -22 - Math.random() * 15, life: 0.25, maxLife: 0.25, color: '#e8c040', size: 2 });
      G.projectiles.push({ x: attacker.x, y: attacker.y, tx: target.x, ty: target.y, targetId: target.id, attackerId: attacker.id, team: attacker.team, dmg, splash: 0, speed: 820, kind: 'bullet', t: 0 });
      return;
    }
    if (projType === 'flame') {
      if (audible) SFX.flame();
      const ang = Math.atan2(target.y - attacker.y, target.x - attacker.x);
      for (let i = 0; i < 11; i++) {
        const sp = ang + (Math.random() - 0.5) * 0.48, spd = 95 + Math.random() * 120;
        G.particles.push({ x: attacker.x + Math.cos(ang) * 12, y: attacker.y + Math.sin(ang) * 12, vx: Math.cos(sp) * spd, vy: Math.sin(sp) * spd, life: 0.34, maxLife: 0.34, color: i % 2 === 0 ? '#ff6414' : '#ffe848', size: 5 });
      }
      dealDamage(attacker, target, dmg, splash);
      return;
    }
    if (projType === 'shell' || projType === 'siegeShell') {
      if (audible) SFX.cannon();
      G.particles.push({ x: attacker.x + Math.cos(attacker.turretAngle) * 22, y: attacker.y + Math.sin(attacker.turretAngle) * 22, vx: 0, vy: 0, life: 0.14, maxLife: 0.14, color: '#ffae38', size: 10 });
      for (let s = 0; s < 5; s++) G.particles.push({ x: attacker.x + Math.cos(attacker.turretAngle)*20, y: attacker.y + Math.sin(attacker.turretAngle)*20, vx: (Math.random()-0.5)*28, vy: -18 - Math.random()*22, life: 0.42, maxLife: 0.42, color: '#9ca4ac', size: 4 });
      G.projectiles.push({ x: attacker.x + Math.cos(attacker.turretAngle) * 20, y: attacker.y + Math.sin(attacker.turretAngle) * 20, tx: target.x, ty: target.y, targetId: target.id, attackerId: attacker.id, team: attacker.team, dmg, splash, speed: isSiege ? 540 : 480, kind: projType, t: 0 });
      return;
    }
    if (projType === 'archonBolt') {
      if (audible) SFX.storm();
      G.ripples.push({ x: target.x, y: target.y, t: 0, maxT: 0.28, color: '#68f8ff', maxR: 48 });
      // Jagged Psionic Lightning Arc from Archon to Target!
      G.projectiles.push({ x: attacker.x, y: attacker.y - 6, tx: target.x, ty: target.y, targetId: target.id, attackerId: attacker.id, team: attacker.team, dmg, splash: attacker.def.splash || 48, speed: 960, kind: 'archonBolt', t: 0 });
      return;
    }
    if (projType === 'photon' || projType === 'interceptor') {
      if (audible) SFX.photon();
      G.projectiles.push({ x: attacker.x, y: attacker.y - 6, tx: target.x, ty: target.y, targetId: target.id, attackerId: attacker.id, team: attacker.team, dmg, splash: 0, speed: projType === 'interceptor' ? 700 : 540, kind: projType, t: 0 });
      return;
    }
    if (projType === 'missile') {
      if (audible) SFX.missile();
      G.projectiles.push({ x: attacker.x, y: attacker.y - 10, tx: target.x, ty: target.y, targetId: target.id, attackerId: attacker.id, team: attacker.team, dmg, splash: attacker.def.splash || 0, airOnly: (attacker.type === 'valkyrie' || attacker.type === 'corsair'), speed: 600, kind: 'missile', t: 0 });
      if (attacker.type === 'valkyrie') { for (let k = -1; k <= 1; k += 2) G.particles.push({ x: attacker.x + k * 8, y: attacker.y - 12, vx: (target.x - attacker.x) * 1.4, vy: (target.y - attacker.y) * 1.4, life: 0.22, maxLife: 0.22, color: '#ffae42', size: 3 }); }
      return;
    }
    if (projType === 'laser') {
      if (audible) SFX.laser();
      G.projectiles.push({ x: attacker.x, y: attacker.y, tx: target.x, ty: target.y, targetId: target.id, attackerId: attacker.id, team: attacker.team, dmg, splash: 0, speed: 640, kind: 'laser', t: 0 });
      return;
    }
    if (audible) SFX.acid();
    G.projectiles.push({ x: attacker.x, y: attacker.y, tx: target.x, ty: target.y, targetId: target.id, attackerId: attacker.id, team: attacker.team, dmg, splash: 0, bounce: attacker.type === 'mutalisk' ? 2 : 0, speed: attacker.type === 'mutalisk' ? 500 : 420, kind: projType, t: 0 });
  }

  function applyProjectileHit(p) {
    const attacker = getEntity(p.attackerId), target = getEntity(p.targetId);
    if (p.splash > 0) {
      spawnExplosion(p.tx, p.ty, p.kind === 'yamato' ? 32 : p.kind === 'siegeShell' ? 18 : 10, '#ff9828');
      if (p.kind === 'yamato') {
        G.shake = Math.max(G.shake, 10);
        G.ripples.push({ x: p.tx, y: p.ty, t: 0, maxT: 0.52, color: '#ffe458', maxR: 62 });
        G.decals.push({ x: p.tx, y: p.ty, r: 22, color: 'rgba(28,18,10,0.58)' });
      } else if (p.kind === 'siegeShell') {
        G.shake = Math.max(G.shake, 4.5);
        G.ripples.push({ x: p.tx, y: p.ty, t: 0, maxT: 0.34, color: '#ff9838', maxR: 34 });
      }
      if (p.kind === 'siegeShell') { G.decals.push({ x: p.tx, y: p.ty, r: 16, color: 'rgba(24,18,12,0.52)' }); if (G.decals.length > 90) G.decals.shift(); }
      const groundOnlySplash = (p.kind === 'siegeShell' || p.kind === 'scarab');
      const airOnlySplash = !!(p.airOnly || (p.kind === 'missile' && attacker && (attacker.type === 'valkyrie' || attacker.type === 'corsair')));
      for (const e of G.entities) {
        if (e.team === p.team || e.hp <= 0) continue;
        const eFly = !!(e.def.flying || e.lifted);
        if (groundOnlySplash && eFly) continue;
        if (airOnlySplash && !eFly) continue;
        const d = dist(p.tx, p.ty, e.x, e.y) - e.def.r;
        if (d <= p.splash) dealDamage(attacker, e, Math.round(p.dmg * (d <= p.splash * 0.45 ? 1 : 0.55)), 0);
      }
    } else if (target && target.hp > 0) {
      dealDamage(attacker, target, p.dmg, 0);
      G.particles.push({ x: p.tx, y: p.ty, vx: (Math.random() - 0.5) * 32, vy: (Math.random() - 0.5) * 32, life: 0.18, maxLife: 0.18, color: p.kind === 'acid' || p.kind === 'spine' ? '#68ff48' : '#ffe878', size: 3 });
      if (p.bounce > 0) {
        const nextTgt = G.entities.find(e => e.team !== p.team && e.id !== target.id && e.hp > 0 && !(e.stasisTimer > 0) && isDetectedBy(e, p.team) && dist(target.x, target.y, e.x, e.y) <= 135);
        if (nextTgt) {
          G.projectiles.push({ x: target.x, y: target.y, tx: nextTgt.x, ty: nextTgt.y, targetId: nextTgt.id, attackerId: p.attackerId, team: p.team, dmg: Math.max(2, Math.round(p.dmg * 0.5)), splash: 0, bounce: p.bounce - 1, speed: 520, kind: 'acid', t: 0 });
        }
      }
    }
  }

  function getUnitSize(e) {
    if (e.def.isBuilding) return 'large';
    if (['scv','probe','drone','marine','firebat','medic','ghost','zealot','templar','darktemplar','observer','zergling','broodling','infested','mutalisk','scourge'].includes(e.type)) return 'small';
    if (['vulture','corsair','hydralisk','lurker','queen','defiler'].includes(e.type)) return 'medium';
    return 'large';
  }
  function getDamageType(attacker, target) {
    if (!attacker) return 'normal';
    if (['firebat','vulture','ghost'].includes(attacker.type)) return 'concussive';
    if (['wraith','goliath','scout'].includes(attacker.type)) {
      return (target && (target.def.flying || target.lifted)) ? 'explosive' : 'normal';
    }
    if (['tank','dragoon','hydralisk','turret','sunken','valkyrie','corsair','arbiter','devourer','infested'].includes(attacker.type)) return 'explosive';
    return 'normal';
  }
  function dealDamage(attacker, target, dmg, splash) {
    const dType = getDamageType(attacker, target);
    const applyOne = (e, amount) => {
      const arm = (e.def.armor || 0) + (e.team === TEAM_PLAYER ? G.upgrades.arm : 0);
      if ((e.team === TEAM_PLAYER && G.cheats.god) || e.stasisTimer > 0) return;
      let rem = Math.max(1, e.isHallucination ? amount * 2 : amount);
      if (e.matrixTimer > 0) {
        if (e.matrixHp === undefined) e.matrixHp = 250;
        const mAbs = Math.min(e.matrixHp, rem);
        e.matrixHp -= mAbs;
        rem -= mAbs;
        if (e.matrixHp <= 0) { e.matrixTimer = 0; e.matrixHp = 0; }
        else if (rem <= 0) { e.hp -= 0.5; e.hitFlash = 0.10; e.flash = 0.12; return; }
      }
      if (e.shield > 0) {
        e.shieldDelay = 3.2; e.shieldFlash = 0.22;
        const shArm = (e.team === TEAM_PLAYER && G.race === 'protoss') ? (G.upgrades.arm || 0) : 0;
        const effShDmg = Math.max(0.5, rem - shArm);
        const absorbed = Math.min(e.shield, effShDmg);
        e.shield -= absorbed;
        rem = Math.max(0, effShDmg - absorbed);
        G.particles.push({ x: e.x + (Math.random()-0.5)*14, y: e.y + (Math.random()-0.5)*14, vx: 0, vy: -12, life: 0.16, maxLife: 0.16, color: '#64f4ff', size: 4 });
      }
      if (rem > 0) {
        const uSize = getUnitSize(e);
        let mult = 1.0;
        if (dType === 'explosive') mult = uSize === 'small' ? 0.5 : (uSize === 'medium' ? 0.75 : 1.0);
        else if (dType === 'concussive') mult = uSize === 'small' ? 1.0 : (uSize === 'medium' ? 0.5 : 0.25);
        rem = Math.max(0.5, (rem - arm) * mult);
        e.hp -= rem;
        e.hitFlash = 0.14;
        const impCol = attacker && attacker.def.protoss ? '#68f4ff' : (attacker && attacker.def.zerg ? '#90ff58' : '#ffd868');
        G.particles.push({ x: e.x + (Math.random()-0.5)*10, y: e.y + (Math.random()-0.5)*10, vx: (Math.random()-0.5)*40, vy: -18 - Math.random()*18, life: 0.16, maxLife: 0.16, color: impCol, size: 2.5 });
      }
      e.flash = 0.12;
      if (e.team === TEAM_PLAYER && rem > 0 && G.ai.alertCooldown <= 0) {
        const inView = (e.x >= G.camX && e.x <= G.camX + G.viewW && e.y >= G.camY && e.y <= G.camY + G.viewH);
        if (!inView) {
          G.ai.alertCooldown = 6;
          G.ai.lastAlertX = e.x; G.ai.lastAlertY = e.y;
          G.miniPings.push({ x: e.x, y: e.y, t: 0, maxT: 4.0, color: '#ff3838', tactical: true });
          addAlert(`⚠ ${e.def.isBuilding ? '基地建筑' : '部队'}正在屏外遇袭！(按 Space 迅速跳转)`, 'warn');
        }
      }
      if (rem > 0 && Math.random() < 0.65) {
        const hitCol = e.def.zerg ? '#c83078' : (e.def.mech || e.def.isBuilding ? '#ffe060' : '#ff4848');
        G.particles.push({ x: e.x + (Math.random() - 0.5) * 10, y: e.y - 2, vx: (Math.random() - 0.5) * 44, vy: -14 - Math.random() * 20, life: 0.2, maxLife: 0.2, color: hitCol, size: 2.5 });
      }
      if (e.hp <= 0 && !e._deadFx) {
        e._deadFx = true;
        if (!e.def.flying && G.decals.length < 180) {
          const dCol = e.def.zerg ? 'rgba(136,24,72,0.52)' : (e.def.protoss ? 'rgba(56,168,210,0.42)' : 'rgba(28,24,20,0.55)');
          G.decals.push({ x: e.x, y: e.y, r: e.def.isBuilding ? 24 : 11, color: dCol });
        }
        const _hasBldgDeathSheet = !!(e.def.isBuilding && typeof ART_SHEET !== 'undefined' && ART_SHEET[e.type] && ART_SHEET[e.type].death && ART_SHEET[e.type].death.img);
        if ((!e.def.isBuilding || _hasBldgDeathSheet) && G.deathAnims) {
          G.deathAnims.push({ type: e.type, sheetKey: (e.type === 'tank' && e.sieged) ? 'tank_siege' : e.type, team: e.team, x: e.x, y: e.y, r: e.def.r || 14, race: e.def.protoss ? 'protoss' : (e.def.zerg ? 'zerg' : (e.def.mech || e.def.flying ? 'mech' : 'bio')), angle: (e.renderAngle !== undefined ? e.renderAngle : (e.angle || 0)), flip: Math.cos(e.angle || 0) < 0, t: 0, maxT: getEntityDeathClipDuration(e) });
        }
        if (!e.def.isBuilding) {
          if (e.def.protoss) {
            G.ripples.push({ x: e.x, y: e.y, t: 0, maxT: 0.55, color: '#58f4ff', maxR: 26 });
            for (let k = 0; k < 6; k++) G.particles.push({ x: e.x + (Math.random()-0.5)*14, y: e.y + (Math.random()-0.5)*10, vx: (Math.random()-0.5)*18, vy: -34 - Math.random()*28, life: 0.45, maxLife: 0.45, color: k % 2 ? '#a8fcff' : '#48c8ff', size: 2.5 });
          } else if (e.def.zerg) {
            for (let k = 0; k < 6; k++) G.particles.push({ x: e.x + (Math.random()-0.5)*10, y: e.y + (Math.random()-0.5)*10, vx: (Math.random()-0.5)*58, vy: (Math.random()-0.5)*46 - 10, life: 0.36, maxLife: 0.36, color: k % 2 ? '#d83878' : '#8a1848', size: 3 });
          } else if (e.def.mech || e.def.flying) {
            G.ripples.push({ x: e.x, y: e.y, t: 0, maxT: 0.48, color: '#ff9830', maxR: 28 });
            for (let k = 0; k < 7; k++) G.particles.push({ x: e.x, y: e.y, vx: (Math.random()-0.5)*76, vy: (Math.random()-0.5)*64 - 16, life: 0.42, maxLife: 0.42, color: k % 2 ? '#ffe068' : '#ff6828', size: 3 });
          }
        }
        if (attacker) {
          attacker.kills++;
          if (attacker.team === TEAM_PLAYER && !attacker.def.isBuilding && (attacker.kills === 1 || attacker.kills === 3 || attacker.kills === 6 || attacker.kills === 10)) {
            const newRank = getUnitKillRank(attacker);
            G.floatTexts.push({ x: attacker.x, y: attacker.y - 22, text: `★晋升 ${newRank.split(' ')[0]}!`, color: '#ffe850', life: 2.4 });
            G.ripples.push({ x: attacker.x, y: attacker.y, t: 0, maxT: 1.1, color: '#ffe458', maxR: 40 });
            addAlert(`🎖 ${attacker.def.cn} 击杀 ${attacker.kills} 敌，晋升为【${newRank}】！`, 'ok');
            SFX.ready();
            if (G.selectedIds.has(attacker.id)) refreshHud();
            if (typeof updateCgTabs === 'function') updateCgTabs();
          }
        }
        if (e.team === TEAM_ENEMY && e.def.isBuilding && !e._scouted && isVisibleAt(e.x, e.y)) {
      e._scouted = true;
      if (['barracks','factory','starport','gateway','pool','hydraden'].includes(e.type) && !G.spectator) {
        G.ripples.push({ x: e.x, y: e.y, t: 0, maxT: 0.85, color: '#ffe050', maxR: 48 });
        addAlert(`侦察发现敌方科技建筑：${e.def.cn}！`, 'info');
      }
    }
    if (e.def.isBuilding) {
          G.ripples.push({ x: e.x, y: e.y, t: 0, maxT: 0.55, color: e.def.protoss ? '#58f4ff' : (e.def.zerg ? '#d84898' : '#ff9830'), maxR: Math.max(46, e.def.r * 1.45) });
          G.decals.push({ x: e.x, y: e.y, r: Math.max(22, e.def.r * 0.78), color: e.def.zerg ? 'rgba(108,20,64,0.52)' : 'rgba(18,14,12,0.56)' });
          G.shake = Math.max(G.shake, 7);
          if (['cc', 'nexus', 'hatchery'].includes(e.type)) {
            addAlert(e.team === TEAM_PLAYER ? `紧急战报：我方${e.def.cn}已被摧毁！` : `重大战果：敌方${e.def.cn}已被夷平！`, e.team === TEAM_PLAYER ? 'danger' : 'info');
          }
        } else if (['battlecruiser', 'carrier', 'ultralisk'].includes(e.type)) {
          addAlert(e.team === TEAM_PLAYER ? `战损报告：我方主力${e.def.cn}阵亡！` : `重大战果：击毁敌方重型单位 ${e.def.cn}！`, e.team === TEAM_PLAYER ? 'danger' : 'info');
        } else if (e.def.protoss) {
          G.ripples.push({ x: e.x, y: e.y, t: 0, maxT: 0.36, color: '#58f4ff', maxR: 24 });
        } else if (e.def.zerg && !e.def.flying) {
          G.decals.push({ x: e.x, y: e.y, r: Math.max(9, e.def.r * 0.65), color: 'rgba(116,20,66,0.46)' });
        } else if (e.def.mech && !e.def.flying) {
          G.decals.push({ x: e.x, y: e.y, r: Math.max(10, e.def.r * 0.7), color: 'rgba(22,18,14,0.48)' });
        }
        if (G.decals.length > 90) G.decals.shift();
      }
      if (e.team === TEAM_PLAYER && G.ai.alertCooldown <= 0) {
        G.ai.alertCooldown = 8;
        G.ai.lastAlertX = e.x; G.ai.lastAlertY = e.y;
        SFX.alert();
        addAlert('警报：我方部队或基地正遭受攻击！(按 Space 定位)', 'danger'); SFX.speak('Our forces are under attack');
        G.ripples.push({ x: e.x, y: e.y, t: 0, maxT: 1.5, color: '#ff3838', maxR: 58 });
        G.miniPings.push({ x: e.x, y: e.y, t: 0 });
        const mf = document.getElementById('minimap-frame'); if (mf) { mf.classList.add('under-attack'); setTimeout(() => mf.classList.remove('under-attack'), 1400); }
      }
    };
    if (splash > 0) {
      for (const e of G.entities) {
        if ((attacker && e.team === attacker.team) || e.hp <= 0) continue;
        const d = Math.max(0, dist(target.x, target.y, e.x, e.y) - e.def.r);
        if (e.id === target.id || d <= splash * 0.35) applyOne(e, dmg);
        else if (d <= splash * 0.7) applyOne(e, dmg * 0.5);
        else if (d <= splash) applyOne(e, dmg * 0.25);
      }
    } else applyOne(target, dmg);
  }

  function spawnExplosion(x, y, count, mainColor) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, spd = 25 + Math.random() * 105;
      G.particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.25 + Math.random() * 0.3, maxLife: 0.55, color: i % 2 === 0 ? mainColor : '#fff080', size: 2 + Math.floor(Math.random() * 4) });
    }
  }

  function detonateNuke(nk) {
    SFX.nukeBoom();
    G.shake = 22;
    spawnExplosion(nk.x, nk.y, 75, '#ff7818');
    spawnExplosion(nk.x, nk.y, 45, '#fff8a0');
    G.ripples.push({ x: nk.x, y: nk.y, t: 0, maxT: 1.4, color: '#ffae30', maxR: 195 });
    G.ripples.push({ x: nk.x, y: nk.y, t: 0, maxT: 0.9, color: '#ffffff', maxR: 130 });
    G.decals.push({ x: nk.x, y: nk.y, r: 82, color: 'rgba(14, 10, 8, 0.72)' });
    for (const e of G.entities) {
      if (e.hp <= 0 || e.stasisTimer > 0 || (e.team === TEAM_PLAYER && G.cheats.god)) continue;
      const d = dist(nk.x, nk.y, e.x, e.y) - e.def.r;
      if (d <= 185) {
        const dmg = d <= 90 ? 500 : 280;
        dealDamage(null, e, dmg, 0);
        e.flash = 0.25;
      }
    }
    addAlert('[核打击完成] 战术核弹已引爆！(500 范围毁灭伤害)', 'danger');
  }

  function updateZergAI(dt) {
    if (G.scenario === 'practice') return;
    if (G.surviveGoal > 0 && G.time >= G.surviveGoal) { finishMatch(true); return; }
    if (G.ai.alertCooldown > 0) G.ai.alertCooldown -= dt;
    const hatch = G.entities.find(e => e.team === TEAM_ENEMY && e.hp > 0 && !e.underConstruction && (e.type === 'hatchery' || e.type === 'cc' || e.type === 'nexus'));
    if (!hatch) return;
    const rate = G.difficulty === 'casual' ? 0.65 : G.difficulty === 'brutal' ? 1.55 : 1.0;
    G.ai.minerals += 14 * rate * dt; G.ai.prodTimer -= dt;
    G.ai.scanCd = Math.max(0, (G.ai.scanCd || 0) - dt);
    G.ai.detCd = Math.max(0, (G.ai.detCd || 0) - dt);

    // v164 Enemy AI Cloak-Detection Counter-Play (Comsat Scan / Overlord / Photon Cannon)
    const cloakedThreat = G.entities.find(p =>
      p.team === TEAM_PLAYER && p.hp > 0 &&
      (p.cloakTimer > 0 || p.def.permCloak || p.burrowed || p.arbiterCloak) &&
      !isDetectedBy(p, TEAM_ENEMY) &&
      G.entities.some(e => e.team === TEAM_ENEMY && e.hp > 0 && dist(e.x, e.y, p.x, p.y) <= 280)
    );
    if (cloakedThreat) {
      if (hatch.type === 'cc' && G.ai.scanCd <= 0) {
        G.ai.scanCd = 18;
        G.scans.push({ x: cloakedThreat.x, y: cloakedThreat.y, t: 0, maxT: 9, team: TEAM_ENEMY });
        if (isVisibleAt(cloakedThreat.x, cloakedThreat.y)) SFX.scan();
        addAlert('📡 敌方人族启动雷达扫描反隐！', 'warn');
      } else if (hatch.type === 'hatchery') {
        let ov = G.entities.find(e => e.team === TEAM_ENEMY && e.type === 'overlord' && e.hp > 0);
        if (!ov && G.ai.detCd <= 0) {
          G.ai.detCd = 16;
          ov = spawnEntity('overlord', hatch.x - 40, hatch.y - 40, TEAM_ENEMY);
        }
        if (ov) { ov.state = 'move'; ov.tx = cloakedThreat.x; ov.ty = cloakedThreat.y; }
      } else if (hatch.type === 'nexus') {
        let obs = G.entities.find(e => e.team === TEAM_ENEMY && e.type === 'observer' && e.hp > 0);
        if (!obs && G.ai.detCd <= 0 && G.entities.some(e => e.team === TEAM_ENEMY && e.type === 'gateway' && !e.underConstruction && e.hp > 0)) {
          G.ai.detCd = 18;
          obs = spawnEntity('observer', hatch.x - 36, hatch.y - 36, TEAM_ENEMY);
          const cx = clamp((hatch.x + cloakedThreat.x) * 0.5, 80, MAP_W - 80);
          const cy = clamp((hatch.y + cloakedThreat.y) * 0.5, 80, MAP_H - 80);
          if (!G.entities.some(e => e.team === TEAM_ENEMY && e.type === 'cannon' && e.hp > 0 && dist(e.x, e.y, cloakedThreat.x, cloakedThreat.y) <= 245)) {
            spawnEntity('cannon', cx, cy, TEAM_ENEMY, true);
          }
        }
        if (obs) { obs.state = 'move'; obs.tx = cloakedThreat.x; obs.ty = cloakedThreat.y; }
      }
    }
    const prevWaveT = G.ai.waveTimer;
    G.ai.waveTimer -= dt;
    if (prevWaveT > 6 && G.ai.waveTimer <= 6 && !G.spectator) {
      const eCnt = G.entities.filter(e => e.team === TEAM_ENEMY && !e.def.isBuilding && !e.def.worker && e.hp > 0).length;
      if (eCnt >= 4) { SFX.scan(); addAlert(`📡 雷达预警：侦测到敌军主力（约 ${eCnt} 单位）正在集结推进！`, 'warn'); }
    }

    if (!G.ai.expanded && G.time > 95 && G.ai.minerals >= 260 && G.scenario === 'melee') {
      G.ai.expanded = true; G.ai.minerals -= 260;
      const expType = hatch.type === 'cc' ? 'cc' : hatch.type === 'nexus' ? 'nexus' : 'hatchery';
      const defType = hatch.type === 'cc' ? 'bunker' : hatch.type === 'nexus' ? 'cannon' : 'sunken';
      spawnEntity(expType, 260, MAP_H - 250, TEAM_ENEMY);
      if (expType === 'nexus') spawnEntity('pylon', 330, MAP_H - 285, TEAM_ENEMY);
      spawnEntity(defType, 375, MAP_H - 320, TEAM_ENEMY);
    }
    const enemyArmy = G.entities.filter(e => e.team === TEAM_ENEMY && !e.def.isBuilding && !e.def.worker);
    if (G.difficulty !== 'casual') {
      for (const au of enemyArmy) {
        if (au.hp <= 0 || au.stasisTimer > 0 || au.lockdownTimer > 0) continue;
        if ((au.type === 'marine' || au.type === 'firebat') && au.stimTimer <= 0 && au.hp > au.maxHp * 0.65 && au.cd > 0) {
          au.hp -= 10; au.stimTimer = 9;
        } else if (au.type === 'tank' && au.siegeTrans <= 0) {
          const foe = findNearestEnemy(au, 300);
          if (foe && !au.sieged && dist(au.x, au.y, foe.x, foe.y) > 135) { au.sieged = true; au.siegeTrans = 1.0; }
          else if (!foe && au.sieged && au.state === 'attackMove') { au.sieged = false; au.siegeTrans = 1.0; }
        } else if (au.type === 'templar' && au.mp >= 75) {
          const foe = findNearestEnemy(au, 240);
          if (foe && G.entities.filter(p => p.team === TEAM_PLAYER && !p.def.isBuilding && dist(p.x, p.y, foe.x, foe.y) <= 80).length >= 2) {
            au.mp -= 75;
            G.storms.push({ x: foe.x, y: foe.y, t: 0, maxT: 4.0, team: au.team });
            G.ripples.push({ x: foe.x, y: foe.y, t: 0, maxT: 0.7, color: '#68f4ff', maxR: 80 });
            if (isVisibleAt(foe.x, foe.y)) SFX.storm();
          }
        } else if (au.type === 'battlecruiser' && au.yamatoCd <= 0) {
          const heavyTargets = G.entities.filter(e => e.team !== au.team && e.hp > 0 && !(e.stasisTimer > 0) && isDetectedBy(e, au.team) && dist(au.x, au.y, e.x, e.y) <= 290 && (e.def.isBuilding || (e.def.maxHp + (e.def.maxShield || 0)) >= 140));
          heavyTargets.sort((a, b) => (b.hp + (b.shield || 0)) - (a.hp + (a.shield || 0)));
          const foe = heavyTargets[0];
          if (foe) {
            au.yamatoCd = 16; au.yamatoBeamTimer = 1.1;
            G.projectiles.push({ x: au.x, y: au.y, tx: foe.x, ty: foe.y, targetId: foe.id, attackerId: au.id, team: au.team, dmg: 220, splash: 45, speed: 520, kind: 'yamato', t: 0 });
            if (isVisibleAt(au.x, au.y)) SFX.yamato();
          }
        }
      }
    }
    if (G.ai.prodTimer <= 0 && enemyArmy.length < (G.difficulty === 'brutal' ? 28 : 20)) {
      G.ai.prodTimer = G.difficulty === 'brutal' ? 3.2 : G.difficulty === 'casual' ? 6.2 : 4.5;
      const sx = hatch.x - 68 + (Math.random() - 0.5) * 40, sy = hatch.y - 58 + (Math.random() - 0.5) * 40;
      const playerHasAir = G.entities.some(u => u.team === TEAM_PLAYER && u.def.flying && u.hp > 0);
      if (playerHasAir && G.ai.minerals >= 85 && Math.random() < 0.45) {
        G.ai.minerals -= 85;
        spawnEntity(hatch.type === 'cc' ? 'marine' : hatch.type === 'nexus' ? 'dragoon' : 'hydralisk', sx, sy, TEAM_ENEMY);
      } else if (hatch.type === 'nexus') {
        if (G.time > 125 && G.ai.minerals >= 260 && Math.random() < 0.25) { G.ai.minerals -= 260; spawnEntity('carrier', sx, sy, TEAM_ENEMY); }
        else if (G.time > 85 && G.ai.minerals >= 180 && Math.random() < 0.25) { G.ai.minerals -= 180; spawnEntity('archon', sx, sy, TEAM_ENEMY); }
        else if (G.time > 45 && G.ai.minerals >= 110 && Math.random() < 0.45) { G.ai.minerals -= 110; spawnEntity('dragoon', sx, sy, TEAM_ENEMY); }
        else if (G.ai.minerals >= 80) { G.ai.minerals -= 80; spawnEntity('zealot', sx, sy, TEAM_ENEMY); }
      } else if (hatch.type === 'cc') {
        if (G.time > 110 && G.ai.minerals >= 180 && Math.random() < 0.28) { G.ai.minerals -= 180; spawnEntity('tank', sx, sy, TEAM_ENEMY); }
        else if (G.time > 70 && G.ai.minerals >= 90 && Math.random() < 0.3) { G.ai.minerals -= 90; spawnEntity('vulture', sx, sy, TEAM_ENEMY); }
        else if (G.time > 50 && G.ai.minerals >= 75 && Math.random() < 0.4) { G.ai.minerals -= 75; spawnEntity('firebat', sx, sy, TEAM_ENEMY); }
        else if (G.ai.minerals >= 50) { G.ai.minerals -= 50; spawnEntity('marine', sx, sy, TEAM_ENEMY); }
      } else {
        if (G.time > 135 && G.ai.minerals >= 220 && Math.random() < 0.25) { G.ai.minerals -= 220; spawnEntity('ultralisk', sx, sy, TEAM_ENEMY); }
        else if (G.time > 75 && G.ai.minerals >= 130 && Math.random() < 0.30) { G.ai.minerals -= 130; spawnEntity('mutalisk', sx, sy, TEAM_ENEMY); }
        else if (G.time > 50 && G.ai.minerals >= 85 && Math.random() < 0.45) { G.ai.minerals -= 85; spawnEntity('hydralisk', sx, sy, TEAM_ENEMY); }
        else if (G.ai.minerals >= 50) { G.ai.minerals -= 50; spawnEntity('zergling', sx, sy, TEAM_ENEMY); spawnEntity('zergling', sx + 14, sy + 10, TEAM_ENEMY); }
      }
    }
    if (G.ai.waveTimer <= 0) {
      G.ai.waveCount++;
      G.ai.waveTimer = G.difficulty === 'brutal' ? 24 : G.difficulty === 'casual' ? 40 : 32;
      const pB = G.entities.filter(e => e.team === TEAM_PLAYER && e.def.isBuilding && e.hp > 0);
      const waveFighters = enemyArmy.filter(z => z.hp > 0 && !(z.stasisTimer > 0) && !(z.lockdownTimer > 0) && z.type !== 'overlord' && z.type !== 'observer');
      if (pB.length > 0 && waveFighters.length >= 3) {
        const tgt = pB[Math.floor(Math.random() * pB.length)];
        if (G.ai.waveCount >= 2) addAlert(`[侦察警报] 敌方第 ${G.ai.waveCount} 波主力集群正朝我方推进！`, 'warn');
        waveFighters.slice(0, Math.min(waveFighters.length, 4 + G.ai.waveCount * 2)).forEach(z => {
          z.state = 'attackMove'; z.tx = tgt.x + (Math.random() - 0.5) * 60; z.ty = tgt.y + (Math.random() - 0.5) * 60;
        });
      }
    }
  }

  function checkWinLoss() {
    if (!G.running || G.scenario === 'practice') return;
    if (G.surviveGoal > 0 && G.time >= G.surviveGoal) { finishMatch(true); return; }
    if (['nukeops','aiur','char'].includes(G.scenario) && !G.entities.some(e => e.team === TEAM_ENEMY && e.isBoss && e.hp > 0)) { finishMatch(true); return; }
    if (!G.entities.some(e => e.team === TEAM_ENEMY && e.def.isBuilding && e.hp > 0)) finishMatch(true);
    else if (!G.entities.some(e => e.team === TEAM_PLAYER && e.def.isBuilding && e.hp > 0)) finishMatch(false);
  }

  function getLadderRank(wins) {
    return wins >= 10 ? 'S 宗师' : wins >= 5 ? 'A+' : wins >= 3 ? 'B+' : wins >= 1 ? 'C' : 'D-';
  }

  function finishMatch(victory) {
    G.running = false; G.paused = false; syncPauseBanner(); SFX.stopBgm();
    if (victory) { SFX.victoryFanfare(); SFX.speak('Victory'); for (let f = 0; f < 5; f++) spawnExplosion(G.camX + G.viewW * (0.2 + f * 0.15), G.camY + G.viewH * 0.35, 22, f % 2 === 0 ? '#58f4ff' : '#ffe048'); for (let f = 0; f < 3; f++) G.ripples.push({ x: G.camX + G.viewW * (0.25 + f * 0.25), y: G.camY + G.viewH * 0.35, t: 0, maxT: 1.1, color: f === 1 ? '#ffe048' : '#58f4ff', maxR: 95 }); } else { SFX.defeatFanfare(); SFX.speak('Defeat'); }
    document.getElementById('modal-start').style.display = 'none';
    document.getElementById('modal-menu').style.display = 'none';
    document.getElementById('overlay-screen').classList.remove('hidden');
    document.getElementById('modal-end').style.display = 'block';
    document.getElementById('end-title').textContent = victory ? 'VICTORY!' : 'DEFEAT';
    document.getElementById('end-title').style.color = victory ? '#72ff72' : '#ff5858';
    const campOrder = ['marsara', 'nukeops', 'aiur', 'char'];
    const campIdx = campOrder.indexOf(G.scenario);
    const hasNextCamp = victory && campIdx >= 0 && campIdx < campOrder.length - 1;
    const nextBtn = document.getElementById('btn-next-camp');
    if (nextBtn) nextBtn.style.display = hasNextCamp ? 'block' : 'none';
    const winTxt = G.scenario === 'marsara' ? '玛萨拉防线坚守成功！救援舰队已抵达' : G.scenario === 'nukeops' ? '核爆突袭成功！敌方核心基地已摧毁' : G.scenario === 'aiur' ? '艾尔之怒：星灵主力收复圣地' : G.scenario === 'char' ? '虫群崛起：查尔主巢吞噬防线' : '敌方全部建筑已被彻底摧毁';
    const mins = Math.floor(G.time / 60), secs = Math.floor(G.time % 60).toString().padStart(2, '0');
    const avgApm = Math.round(G.totalActions / Math.max(0.25, G.time / 60));
    const score = G.stats.mined * 2 + G.stats.killed * 180 + G.stats.trained * 90 + (victory ? 5000 : 0);
    saveCareer(victory, score, G.peakApm);
    document.getElementById('end-sub').textContent = (victory ? winTxt : '我方基地与防线已失守') + ` · 战网天梯 [${getLadderRank(loadCareer().wins)}]`;
    const mvp = G.entities.filter(u => u.team === TEAM_PLAYER && u.kills > 0).sort((a, b) => b.kills - a.kills)[0];
    const mvpTxt = mvp ? `${mvp.def.cn} (${mvp.kills}杀)` : '无';
    const pUnitsAlive = G.entities.filter(u => u.team === TEAM_PLAYER && !u.def.isBuilding && u.hp > 0).length;
    const eUnitsAlive = G.entities.filter(u => u.team === TEAM_ENEMY && !u.def.isBuilding && u.hp > 0).length;
    const pBldAlive = G.entities.filter(u => u.team === TEAM_PLAYER && u.def.isBuilding && u.hp > 0).length;
    const eBldAlive = G.entities.filter(u => u.team === TEAM_ENEMY && u.def.isBuilding && u.hp > 0).length;
    const pWorkersAlive = G.entities.filter(u => u.team === TEAM_PLAYER && u.def.worker && u.hp > 0).length;
    const gasMined = G.stats.gasMined || 0;
    const minOnlyMined = Math.max(0, G.stats.mined - gasMined);
    const mpmRate = Math.round(G.stats.mined / Math.max(0.25, G.time / 60));
    const unitScore = G.stats.killed * 180 + G.stats.trained * 90;
    const structScore = (pBldAlive * 120) + ((G.stats.razed || 0) * 350);
    const resScore = G.stats.mined * 2;
    const uPct = Math.round((pUnitsAlive / Math.max(1, pUnitsAlive + eUnitsAlive)) * 100);
    const bPct = Math.round((pBldAlive / Math.max(1, pBldAlive + eBldAlive)) * 100);

    G._endScoreTabs = {
      overall: `
        <div class="stat-card"><div class="stat-k">战网总分 · MVP 王牌</div><div class="stat-v" style="color:#ffe050;">${score.toLocaleString()} · ${mvpTxt}</div></div>
        <div class="stat-card"><div class="stat-k">分项评分 (军/建/资)</div><div class="stat-v">${unitScore} / ${structScore} / ${resScore}</div></div>
        <div class="stat-card"><div class="stat-k">平均 / 峰值 APM</div><div class="stat-v">${avgApm} / ${G.peakApm}</div></div>
        <div class="stat-card"><div class="stat-k">战役耗时 · 采集总量</div><div class="stat-v">${mins}:${secs} · ${G.stats.mined}</div></div>
      `,
      units: `
        <div class="stat-card"><div class="stat-k">已训练单位 (Produced)</div><div class="stat-v">${G.stats.trained}</div></div>
        <div class="stat-card"><div class="stat-k">消灭敌军 (Killed)</div><div class="stat-v" style="color:#ffe050;">${G.stats.killed}</div></div>
        <div class="stat-card"><div class="stat-k">阵亡损失 (Lost)</div><div class="stat-v" style="color:#ff8878;">${G.stats.lost}</div></div>
        <div class="stat-card"><div class="stat-k">当前存活 (我方 / 敌方)</div><div class="stat-v">${pUnitsAlive} / ${eUnitsAlive}</div></div>
        <div class="score-bar-card"><div class="stat-k">存活兵力对比 · 我方 ${uPct}% vs 敌方 ${100 - uPct}%</div><div class="score-bar-track"><div class="score-bar-p" style="width:${uPct}%;"></div></div></div>
      `,
      structures: `
        <div class="stat-card"><div class="stat-k">完好建筑 (Structures)</div><div class="stat-v">${pBldAlive}</div></div>
        <div class="stat-card"><div class="stat-k">摧毁敌方建筑 (Razed)</div><div class="stat-v" style="color:#ffe050;">${G.stats.razed || 0}</div></div>
        <div class="stat-card"><div class="stat-k">我方建筑损失 (Lost)</div><div class="stat-v" style="color:#ff8878;">${G.stats.structLost || 0}</div></div>
        <div class="stat-card"><div class="stat-k">最终科技等级 (攻 / 防)</div><div class="stat-v" style="color:#78f0ff;">攻Lv.${G.upgrades.atk} / 防Lv.${G.upgrades.arm}</div></div>
        <div class="score-bar-card"><div class="stat-k">基地建筑占比 · 我方 ${pBldAlive} 栋 (${bPct}%) vs 敌方 ${eBldAlive} 栋</div><div class="score-bar-track"><div class="score-bar-p" style="width:${bPct}%;"></div></div></div>
        <div class="score-bar-card" style="text-align:left;"><div class="stat-k" style="margin-bottom:4px;">科技与建筑时间线 (BUILD &amp; TECH TIMELINE)</div><div style="font:10.5px/1.5 monospace;color:#a8f0c0;max-height:76px;overflow-y:auto;">${(G.stats.timeline && G.stats.timeline.length) ? G.stats.timeline.join(' · ') : '本局暂无新增建筑或科技升级记录'}</div></div>
      `,
      resources: `
        <div class="stat-card"><div class="stat-k">累计采矿 (Minerals)</div><div class="stat-v" style="color:#70f0ff;">${minOnlyMined}</div></div>
        <div class="stat-card"><div class="stat-k">累计采气 (Vespene)</div><div class="stat-v" style="color:#78ff98;">${gasMined}</div></div>
        <div class="stat-card"><div class="stat-k">采集效率 · 在岗农民</div><div class="stat-v">${mpmRate}/分 · ${pWorkersAlive} 名</div></div>
        <div class="stat-card"><div class="stat-k">当前资源结余 (矿 / 气)</div><div class="stat-v">${Math.floor(G.minerals)} / ${Math.floor(G.gas)}</div></div>
      `
    };
    const renderScoreTab = (tabKey) => {
      const k = G._endScoreTabs[tabKey] ? tabKey : 'overall';
      document.getElementById('end-stats').innerHTML = G._endScoreTabs[k];
      document.querySelectorAll('#score-tabs .score-tab').forEach(btn => {
        const act = btn.dataset.tab === k;
        btn.classList.toggle('active', act);
        btn.setAttribute('aria-selected', act ? 'true' : 'false');
      });
      const gc = document.getElementById('end-graph');
      if (gc) {
        gc.style.display = 'block';
        const gctx = gc.getContext('2d');
        const gw = gc.width, gh = gc.height;
        gctx.fillStyle = '#050c08'; gctx.fillRect(0, 0, gw, gh);
        gctx.strokeStyle = '#14321c'; gctx.lineWidth = 1;
        for (let y = 20; y < gh; y += 20) { gctx.beginPath(); gctx.moveTo(0, y); gctx.lineTo(gw, y); gctx.stroke(); }
        const pts = G.timeline.length >= 2 ? G.timeline : [
          { t: 0, pA: 3, eA: 5, pB: 3, eB: 5, min: 0 },
          { t: Math.max(1, G.time), pA: Math.max(1, pUnitsAlive), eA: Math.max(0, eUnitsAlive), pB: pBldAlive, eB: eBldAlive, min: Math.floor(G.stats.mined || 0) }
        ];
        const cfg = k === 'structures'
          ? { l1: '■ 我方建筑', c1: '#58f888', k1: 'pB', l2: '■ 敌方建筑', c2: '#ff7868', k2: 'eB' }
          : k === 'resources'
            ? { l1: '■ 累计采集 (矿+气)', c1: '#68f4ff', k1: 'min', l2: '', c2: '', k2: '' }
            : { l1: '■ 我方战力', c1: '#58b8ff', k1: 'pA', l2: '■ 敌方战力', c2: '#ff5858', k2: 'eA' };
        gctx.font = 'bold 10px monospace'; gctx.textAlign = 'left';
        gctx.fillStyle = cfg.c1; gctx.fillText(cfg.l1, 8, 13);
        if (cfg.l2) { gctx.fillStyle = cfg.c2; gctx.fillText(cfg.l2, 104, 13); }
        const maxVal = Math.max(6, ...pts.map(p => Math.max(p[cfg.k1] || 0, cfg.k2 ? (p[cfg.k2] || 0) : 0)));
        const drawSeries = (key, col) => {
          if (!key) return;
          gctx.strokeStyle = col; gctx.lineWidth = 2; gctx.beginPath();
          pts.forEach((pt, idx) => {
            const x = (idx / Math.max(1, pts.length - 1)) * (gw - 16) + 8;
            const y = gh - 10 - ((pt[key] || 0) / maxVal) * (gh - 26);
            if (idx === 0) gctx.moveTo(x, y); else gctx.lineTo(x, y);
          });
          gctx.stroke();
        };
        if (cfg.k2) drawSeries(cfg.k2, cfg.c2);
        drawSeries(cfg.k1, cfg.c1);
      }
    };
    G._renderScoreTab = renderScoreTab;
    renderScoreTab('overall');
    document.getElementById('overlay-screen').classList.remove('hidden');
    syncPauseBanner();
  }

  /* ============================================================
     9. BATTLEFIELD, PIXEL CURSOR, WIREFRAMES & PORTRAITS
     ============================================================ */
  function renderGame() {
    ctx.clearRect(0, 0, G.viewW, G.viewH);
    ctx.drawImage(terrainCanvas, G.camX, G.camY, G.viewW, G.viewH, 0, 0, G.viewW, G.viewH);

    ctx.save();
    const shX = G.shake > 0.2 ? (Math.random() - 0.5) * G.shake : 0;
    const shY = G.shake > 0.2 ? (Math.random() - 0.5) * G.shake : 0;
    ctx.translate(-Math.floor(G.camX) + shX, -Math.floor(G.camY) + shY);

    // Ambient Water Shimmer & High-Ground Cliff Slope Rim Layer (v251)
    {
      ctx.save();
      const t = G.time || 0;
      // Subtle animated water/chasm shimmer highlights along central river band
      ctx.strokeStyle = 'rgba(92, 196, 255, 0.22)'; ctx.lineWidth = 1.2;
      for (let i = 0; i < 12; i++) {
        const wx = 180 + i * 190 + Math.sin(t * 1.4 + i) * 14;
        const wy = 720 + ((i % 3) - 1) * 34;
        if (wx + 40 < G.camX || wx - 40 > G.camX + G.viewW || wy + 20 < G.camY || wy - 20 > G.camY + G.viewH) continue;
        ctx.beginPath(); ctx.moveTo(wx - 14, wy); ctx.lineTo(wx + 14, wy); ctx.stroke();
      }
      // Subtle high-ground elevation slope rim accents around base plateau ramps
      ctx.strokeStyle = 'rgba(232, 200, 120, 0.16)'; ctx.lineWidth = 1.4;
      for (const [rx, ry] of [[680, 480], [MAP_W - 680, MAP_H - 480]]) {
        if (rx + 90 < G.camX || rx - 90 > G.camX + G.viewW || ry + 90 < G.camY || ry - 90 > G.camY + G.viewH) continue;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath(); ctx.moveTo(rx - 22 + k * 14, ry + 12 + k * 8); ctx.lineTo(rx - 8 + k * 14, ry - 4 + k * 8); ctx.stroke();
        }
      }
      ctx.restore();
    }
    // Zerg Creep
    for (const e of G.entities) {
      if (e.def.creep) {
        const rad = e.def.creep;
        const grad = ctx.createRadialGradient(e.x, e.y, 18, e.x, e.y, rad);
        grad.addColorStop(0, 'rgba(84, 30, 92, 0.92)');
        grad.addColorStop(0.75, 'rgba(66, 22, 76, 0.78)');
        grad.addColorStop(1, 'rgba(48, 16, 56, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.ellipse(e.x, e.y, rad, rad * 0.78, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Decals
    for (const d of G.decals) {
      ctx.fillStyle = d.color;
      ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * 0.65, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Resources
    for (const r of G.resources) {
      if (r.amount <= 0) continue;
      if (r.x + 50 < G.camX || r.x - 50 > G.camX + G.viewW || r.y + 50 < G.camY || r.y - 50 > G.camY + G.viewH) continue;
      drawResource(ctx, r);
    }

    // Shift-queued Waypoint Lines for selected units
    for (const id of G.selectedIds) {
      const u = getEntity(id);
      if (!u || u.def.isBuilding || u.team !== TEAM_PLAYER) continue;
      if (u.state === 'attack' && u.targetId) {
        const tgt = getEntity(u.targetId);
        if (tgt && tgt.hp > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 72, 72, 0.52)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(tgt.x, tgt.y); ctx.stroke();
          ctx.setLineDash([]); ctx.strokeStyle = '#ff4848'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(tgt.x, tgt.y, tgt.def.r + 3, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }
      if (u.state === 'patrol') {
        ctx.save();
        ctx.strokeStyle = 'rgba(88,232,255,0.62)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(u.patrolAx, u.patrolAy); ctx.lineTo(u.patrolBx, u.patrolBy); ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle = '#58e8ff';
        for (const [px, py] of [[u.patrolAx, u.patrolAy], [u.patrolBx, u.patrolBy]]) {
          ctx.beginPath(); ctx.moveTo(px, py - 4); ctx.lineTo(px + 4, py); ctx.lineTo(px, py + 4); ctx.lineTo(px - 4, py); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      if (u.state === 'move' || u.state === 'attackMove' || u.waypoints.length > 0) {
        ctx.strokeStyle = u.state === 'attackMove' ? 'rgba(255,90,80,0.45)' : 'rgba(88,248,88,0.45)';
        ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(u.tx, u.ty);
        for (const wp of u.waypoints) ctx.lineTo(wp.x, wp.y);
        ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = u.state === 'attackMove' ? 'rgba(255,90,80,0.85)' : 'rgba(88,248,88,0.85)';
        ctx.beginPath(); ctx.moveTo(u.tx, u.ty - 4); ctx.lineTo(u.tx + 4, u.ty); ctx.lineTo(u.tx, u.ty + 4); ctx.lineTo(u.tx - 4, u.ty); ctx.closePath(); ctx.fill();
        u.waypoints.forEach((wp, wi) => {
          ctx.fillStyle = wp.mode === 'attackMove' ? '#ff5858' : '#58f858';
          ctx.beginPath(); ctx.arc(wp.x, wp.y, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#040a06'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
          ctx.fillText(String(wi + 1), wp.x, wp.y + 3);
        });
      }
    }

    // Iconic 1998 SC1 Inward 4-Chevron Command Marker & Blast Rings
    // v168 Rally Point Line & Flag for selected production buildings
    for (const id of G.selectedIds) {
      const b = getEntity(id);
      if (!b || b.hp <= 0 || b.team !== TEAM_PLAYER || !b.def.isBuilding || b.underConstruction || b.rallyX === undefined) continue;
      if (!['cc', 'barracks', 'factory', 'starport', 'nexus', 'gateway', 'hatchery'].includes(b.type)) continue;
      const rRes = b.rallyResId ? G.resources.find(r => r.id === b.rallyResId && r.amount > 0) : null;
      const rCol = rRes ? (rRes.kind === 'mineral' ? '#48e8ff' : '#58ff78') : (b.def.protoss ? '#58f4ff' : (b.def.zerg ? '#d868ff' : '#f8d038'));
      const bx = b.x - G.camX, by = b.y - G.camY, rx = b.rallyX - G.camX, ry = b.rallyY - G.camY;
      ctx.save();
      ctx.strokeStyle = rCol; ctx.globalAlpha = 0.72; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(rx, ry); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx, ry - 16); ctx.stroke();
      ctx.fillStyle = rCol;
      ctx.beginPath(); ctx.moveTo(rx, ry - 16); ctx.lineTo(rx + 10, ry - 12); ctx.lineTo(rx, ry - 8); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    for (const dw of G.dwebs) {
      const dx = dw.x - G.camX, dy = dw.y - G.camY, dr = dw.r || 95;
      ctx.save();
      ctx.fillStyle = 'rgba(136, 88, 255, 0.20)';
      ctx.strokeStyle = '#a878ff'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // v187 Selected Unit Waypoint & Patrol Path Visualization
    for (const id of G.selectedIds) {
      const u = getEntity(id);
      if (!u || u.hp <= 0 || u.team !== TEAM_PLAYER || u.def.isBuilding) continue;
      if (u.state === 'patrol') {
        ctx.save();
        ctx.strokeStyle = '#60e8ff'; ctx.globalAlpha = 0.65; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(u.patrolAx - G.camX, u.patrolAy - G.camY); ctx.lineTo(u.patrolBx - G.camX, u.patrolBy - G.camY); ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle = '#60e8ff';
        ctx.fillRect(u.patrolBx - G.camX - 3, u.patrolBy - G.camY - 3, 6, 6);
        ctx.restore();
      } else if ((u.state === 'move' || u.state === 'attackMove') && u.waypoints && u.waypoints.length > 0) {
        const col = u.state === 'attackMove' ? '#ff5858' : '#48f848';
        ctx.save();
        ctx.strokeStyle = col; ctx.globalAlpha = 0.72; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(u.x - G.camX, u.y - G.camY);
        ctx.lineTo(u.tx - G.camX, u.ty - G.camY);
        for (const wp of u.waypoints) ctx.lineTo(wp.x - G.camX, wp.y - G.camY);
        ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle = col;
        const pts = [{ x: u.tx, y: u.ty }, ...u.waypoints];
        for (const pt of pts) {
          const px = pt.x - G.camX, py = pt.y - G.camY;
          ctx.beginPath(); ctx.moveTo(px, py - 4); ctx.lineTo(px + 4, py); ctx.lineTo(px, py + 4); ctx.lineTo(px - 4, py); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
    }
    if (G.selectedResId) {
      const sres = getResource(G.selectedResId);
      if (sres && sres.amount > 0) {
        ctx.save();
        ctx.strokeStyle = sres.kind === 'mineral' ? '#58f4ff' : '#58ff78'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(sres.x - G.camX, sres.y - G.camY + 4, sres.r + 6, (sres.r + 6) * 0.65, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
    for (const rp of G.ripples) {
      const p = rp.t / rp.maxT;
      ctx.strokeStyle = rp.color; ctx.globalAlpha = 1 - p; ctx.lineWidth = 2;
      if ((rp.maxR || 22) <= 26) {
        const d = (1 - p) * 16 + 3;
        ctx.beginPath();
        ctx.moveTo(rp.x - d - 4, rp.y - d); ctx.lineTo(rp.x - d, rp.y - d); ctx.lineTo(rp.x - d, rp.y - d - 4);
        ctx.moveTo(rp.x + d + 4, rp.y - d); ctx.lineTo(rp.x + d, rp.y - d); ctx.lineTo(rp.x + d, rp.y - d - 4);
        ctx.moveTo(rp.x - d - 4, rp.y + d); ctx.lineTo(rp.x - d, rp.y + d); ctx.lineTo(rp.x - d, rp.y + d + 4);
        ctx.moveTo(rp.x + d + 4, rp.y + d); ctx.lineTo(rp.x + d, rp.y + d); ctx.lineTo(rp.x + d, rp.y + d + 4);
        ctx.stroke();
      } else {
        ctx.beginPath(); ctx.ellipse(rp.x, rp.y, 6 + p * rp.maxR, (6 + p * rp.maxR) * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Entities sorted by Y
    const visibleList = G.entities
      .filter(e => !(e.x + 95 < G.camX || e.x - 95 > G.camX + G.viewW || e.y + 95 < G.camY || e.y - 95 > G.camY + G.viewH) && (e.team !== TEAM_ENEMY || (isVisibleAt(e.x, e.y) && isDetectedBy(e, TEAM_PLAYER))))
      .sort((a, b) => a.y - b.y);
    for (const e of visibleList) drawEntity(ctx, e);

    // Multi-Building Rally Lines & Flags for selected production structures
    for (const id of G.selectedIds) {
      const s = getEntity(id);
      if (!s || s.team !== TEAM_PLAYER || !s.def.isBuilding || s.lifted || s.underConstruction) continue;
      if (!['cc','barracks','factory','starport','nexus','gateway','hatchery'].includes(s.type)) continue;
      const rCol = s.def.protoss ? 'rgba(88,244,255,0.78)' : (s.def.zerg ? 'rgba(216,104,255,0.78)' : 'rgba(248,208,56,0.78)');
      ctx.save();
      ctx.strokeStyle = rCol; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.rallyX, s.rallyY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = rCol;
      ctx.fillRect(Math.floor(s.rallyX) - 1, Math.floor(s.rallyY) - 14, 2, 14);
      ctx.beginPath(); ctx.moveTo(s.rallyX + 1, s.rallyY - 14); ctx.lineTo(s.rallyX + 11, s.rallyY - 10); ctx.lineTo(s.rallyX + 1, s.rallyY - 6); ctx.fill();
      ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.fillText('集结', s.rallyX + 4, s.rallyY - 18);
      ctx.restore();
    }

    // Tactile 1998 Battlefield Hover Ring & CRT Mini-Tag (Units / Buildings / Resources)
    if (G.mouseScreen.x >= 0 && G.mouseScreen.y >= 0 && G.mouseScreen.y < (G.mapViewportH || getMapViewportHeight()) && !G.drag.active) {
      const mwx = G.mouseScreen.x + G.camX, mwy = G.mouseScreen.y + G.camY;
      let hovEnt = null, hovRes = null;
      for (let i = visibleList.length - 1; i >= 0; i--) {
        const e = visibleList[i];
        if (dist(mwx, mwy, e.x, e.y) <= Math.max(e.def.r + 5, 18)) { hovEnt = e; break; }
      }
      if (!hovEnt) {
        for (const r of G.resources) {
          if (r.amount > 0 && isVisibleAt(r.x, r.y) && dist(mwx, mwy, r.x, r.y) <= r.r + 6) { hovRes = r; break; }
        }
      }
      if (hovEnt) {
        const hCol = hovEnt.team === TEAM_PLAYER ? '#78ff78' : '#ff5252';
        ctx.save();
        ctx.strokeStyle = hCol; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.ellipse(hovEnt.x, hovEnt.y + 4, hovEnt.def.r + 6, (hovEnt.def.r + 6) * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
        if (!hovEnt.underConstruction && hovEnt.type === 'pylon') {
          ctx.strokeStyle = 'rgba(88,244,255,0.28)'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.ellipse(hovEnt.x, hovEnt.y, 210, 155, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (!hovEnt.underConstruction && hovEnt.def.creep) {
          ctx.strokeStyle = 'rgba(196,92,224,0.26)'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.ellipse(hovEnt.x, hovEnt.y, hovEnt.def.creep, hovEnt.def.creep * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
        }
        if (!hovEnt.underConstruction && hovEnt.def.detector) {
          ctx.strokeStyle = 'rgba(88,240,255,0.22)'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(hovEnt.x, hovEnt.y, 245, 0, Math.PI * 2); ctx.stroke();
        }
        if (!hovEnt.def.isBuilding && hovEnt.def.dmg && hovEnt.def.range > 40 && hovEnt.type !== 'tank') {
          ctx.strokeStyle = hovEnt.team === TEAM_PLAYER ? 'rgba(120,255,120,0.16)' : 'rgba(255,82,82,0.18)';
          ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(hovEnt.x, hovEnt.y, hovEnt.def.range, 0, Math.PI * 2); ctx.stroke();
        }
        if (!hovEnt.underConstruction && ['bunker','turret','cannon','sunken','tank'].includes(hovEnt.type)) {
          const hr = hovEnt.sieged ? hovEnt.def.siegeRange : hovEnt.def.range;
          ctx.strokeStyle = hovEnt.team === TEAM_PLAYER ? 'rgba(120,255,120,0.24)' : 'rgba(255,82,82,0.28)';
          ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hovEnt.x, hovEnt.y, hr, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.setLineDash([]);
        const wJob = hovEnt.def.worker && hovEnt.team === TEAM_PLAYER ? ` [${({gather:'采矿',returnCargo:'交矿',build:'建造',repair:'维修'})[hovEnt.state] || '待命'}]` : '';
        const qJob = hovEnt.def.isBuilding && hovEnt.team === TEAM_PLAYER && hovEnt.queue && hovEnt.queue.length > 0 ? ` [造:${DEFS[hovEnt.queue[0]].cn.slice(0,2)}×${hovEnt.queue.length}]` : '';
        const cJob = hovEnt.team === TEAM_ENEMY && (hovEnt.cloakTimer > 0 || hovEnt.def.permCloak || hovEnt.burrowed) ? ' [显形]' : '';
        const bJob = hovEnt.underConstruction ? ` [建:${Math.floor((hovEnt.buildProgress || 0) * 100)}%]` : '';
        const tJob = hovEnt.def.transportCap && hovEnt.cargo && hovEnt.cargo.length > 0 ? ` [载:${hovEnt.cargo.length}/${hovEnt.def.transportCap}]` : '';
        const mJob = hovEnt.maxMp > 0 ? ` [MP:${Math.floor(hovEnt.mp || 0)}]` : '';
        const kJob = hovEnt.kills >= 3 ? ` [★${hovEnt.kills}杀]` : '';
        const gNumH = hovEnt.team === TEAM_PLAYER ? [1,2,3,4,5].find(n => (G.controlGroups[n] || []).includes(hovEnt.id)) : 0;
        const gJob = gNumH ? ` [#${gNumH}]` : '';
        const uJob = hovEnt.team === TEAM_PLAYER && !hovEnt.def.isBuilding && (G.upgrades.atk > 0 || G.upgrades.arm > 0) ? ` [+${G.upgrades.atk}/+${G.upgrades.arm}]` : '';
        const hgJob = (!hovEnt.def.isBuilding && !hovEnt.def.flying && getElevation(hovEnt.x, hovEnt.y) > 0) ? ' [高地]' : '';
        const crJob = (hovEnt.def.zerg && !hovEnt.def.isBuilding && !hovEnt.def.flying && G.entities.some(b => b.def.creep && !b.underConstruction && dist(hovEnt.x, hovEnt.y, b.x, b.y) <= b.def.creep)) ? ' [菌毯]' : '';
        const pwrJob = (!hovEnt.underConstruction && (hovEnt.type === 'gateway' || hovEnt.type === 'cannon') && !G.entities.some(py => py.team === hovEnt.team && py.type === 'pylon' && !py.underConstruction && py.hp > 0 && dist(hovEnt.x, hovEnt.y, py.x, py.y) <= 215)) ? ' [未供能]' : '';
        const satJob = (!hovEnt.underConstruction && !hovEnt.lifted && hovEnt.team === TEAM_PLAYER && ['cc','nexus','hatchery'].includes(hovEnt.type))
          ? ` [矿${G.entities.filter(w => w.team===TEAM_PLAYER && w.def.worker && (w.state==='gather'||w.state==='returnCargo') && dist(w.x,w.y,hovEnt.x,hovEnt.y)<260).length}/16]`
          : (!hovEnt.underConstruction && hovEnt.team === TEAM_PLAYER && hovEnt.type === 'refinery')
            ? ` [气${G.entities.filter(w => w.team===TEAM_PLAYER && w.def.worker && (w.state==='gather'||w.state==='returnCargo') && dist(w.x,w.y,hovEnt.x,hovEnt.y)<120).length}/3]`
            : '';
        const fxJob = (hovEnt.stasisTimer > 0 ? ' [冰封]' : '') + (hovEnt.lockdownTimer > 0 ? ' [锁定]' : '') + (hovEnt.matrixTimer > 0 && (hovEnt.matrixHp || 0) > 0 ? ` [矩阵:${Math.ceil(hovEnt.matrixHp)}]` : '') + (hovEnt.irradiateTimer > 0 ? ' [辐射]' : '') + (hovEnt.stimTimer > 0 ? ' [兴奋剂]' : '') + (hovEnt.blinded ? ' [致盲]' : '') + (hovEnt.parasited ? ' [寄生]' : '') + (hovEnt.isHallucination && hovEnt.team === TEAM_PLAYER ? ' [幻象]' : '') + (hovEnt.sieged ? ' [架设]' : '') + (hovEnt.lifted ? ' [浮空]' : '') + (!hovEnt.def.isBuilding && hovEnt.state === 'hold' ? ' [固守]' : '') + (!hovEnt.def.isBuilding && hovEnt.state === 'patrol' ? ' [巡逻]' : '') + (hovEnt.type === 'vulture' && hovEnt.team === TEAM_PLAYER ? ` [雷:${hovEnt.minesLeft || 0}]` : '');
        const tag = `${hovEnt.team === TEAM_ENEMY ? '敌 ' : ''}${hovEnt.def.cn}${wJob}${qJob}${cJob}${bJob}${tJob}${mJob}${kJob}${gJob}${uJob}${hgJob}${crJob}${pwrJob}${satJob}${fxJob} ${Math.ceil(hovEnt.hp)}/${hovEnt.maxHp}${hovEnt.maxShield ? ' · 盾' + Math.ceil(hovEnt.shield) : ''}`;
        ctx.font = 'bold 10px monospace';
        const tw = ctx.measureText(tag).width + 10;
        const ty = hovEnt.y - (hovEnt.def.isBuilding ? hovEnt.def.h * 0.55 : hovEnt.def.r + 18);
        ctx.fillStyle = 'rgba(4,12,8,0.84)'; ctx.fillRect(Math.floor(hovEnt.x - tw / 2), Math.floor(ty - 13), Math.ceil(tw), 15);
        ctx.strokeStyle = hCol; ctx.lineWidth = 1; ctx.strokeRect(Math.floor(hovEnt.x - tw / 2), Math.floor(ty - 13), Math.ceil(tw), 15);
        ctx.fillStyle = hovEnt.team === TEAM_PLAYER ? '#b8ffc0' : '#ffaaaa'; ctx.textAlign = 'center';
        ctx.fillText(tag, hovEnt.x, ty - 2);
        ctx.restore();
      } else if (hovRes) {
        const rTag = hovRes.kind === 'geyser' ? `高能瓦斯 ${Math.ceil(hovRes.amount)}` : `${hovRes.gold ? '富矿(高产) ' : '晶体矿 '}${Math.ceil(hovRes.amount)}`;
        const rCol = hovRes.gold ? '#ffe050' : (hovRes.kind === 'geyser' ? '#58ff88' : '#58e8ff');
        ctx.save();
        ctx.strokeStyle = rCol; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.ellipse(hovRes.x, hovRes.y + 5, hovRes.r + 6, (hovRes.r + 6) * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = 'bold 10px monospace';
        const tw = ctx.measureText(rTag).width + 10;
        ctx.fillStyle = 'rgba(4,12,14,0.84)'; ctx.fillRect(Math.floor(hovRes.x - tw / 2), Math.floor(hovRes.y - 32), Math.ceil(tw), 15);
        ctx.strokeStyle = rCol; ctx.lineWidth = 1; ctx.strokeRect(Math.floor(hovRes.x - tw / 2), Math.floor(hovRes.y - 32), Math.ceil(tw), 15);
        ctx.fillStyle = rCol; ctx.textAlign = 'center';
        ctx.fillText(rTag, hovRes.x, hovRes.y - 21);
        ctx.restore();
      }
    }

    // Tactical Weapon Range Ring for selected Siege Tanks / Defense Turrets!
    if (G.selectedIds.size >= 1 && G.selectedIds.size <= 4) {
      for (const id of G.selectedIds) {
        const s = getEntity(id);
        if (!s || s.team !== TEAM_PLAYER) continue;
        if (s.def.detector && !s.blinded && !s.underConstruction && !(s.stasisTimer > 0) && !(s.lockdownTimer > 0) && isBuildingPowered(s)) {
          ctx.save();
          ctx.strokeStyle = 'rgba(88, 244, 255, 0.34)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(s.x, s.y, 245, 0, Math.PI * 2); ctx.stroke();
          const swAng = (G.time * 1.8) % (Math.PI * 2);
          ctx.setLineDash([]); ctx.strokeStyle = 'rgba(120, 252, 255, 0.65)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(s.x, s.y, 245, swAng, swAng + 0.42); ctx.stroke();
          ctx.restore();
        }
        if (s.type === 'tank' || s.type === 'bunker' || s.type === 'turret' || s.type === 'cannon' || s.type === 'sunken' || s.type === 'spore' || s.type === 'lurker' || s.type === 'guardian' || s.type === 'reaver') {
          const rng = s.sieged ? s.def.siegeRange : s.def.range;
          ctx.strokeStyle = s.sieged ? 'rgba(255, 196, 56, 0.36)' : 'rgba(80, 248, 120, 0.28)';
          ctx.setLineDash([6, 6]); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(s.x, s.y, rng, 0, Math.PI * 2); ctx.stroke();
          if (s.sieged && s.def.siegeMinRange) {
            ctx.strokeStyle = 'rgba(255, 68, 68, 0.52)';
            ctx.beginPath(); ctx.arc(s.x, s.y, s.def.siegeMinRange, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.setLineDash([]);
        }

        if (s.type === 'battery' && !s.underConstruction && isBuildingPowered(s)) {
          ctx.strokeStyle = 'rgba(100, 244, 255, 0.38)';
          ctx.setLineDash([5, 4]); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(s.x, s.y, 175, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }
        if (s.type === 'arbiter' && s.hp > 0) {
          ctx.strokeStyle = 'rgba(200, 180, 255, 0.38)';
          ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(s.x, s.y, 160, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }
    // Rally point flag
    if (G.selectedIds.size === 1) {
      const sel = getEntity([...G.selectedIds][0]);
      if (sel && sel.team === TEAM_PLAYER && sel.def.isBuilding && ['cc','barracks','factory','starport','nexus','gateway','robotics','stargate','hatchery'].includes(sel.type) && sel.rallyX !== undefined) {
        const rallyOnMin = G.resources.some(r => r.amount > 0 && dist(sel.rallyX, sel.rallyY, r.x, r.y) < 38);
        ctx.save();
        ctx.strokeStyle = rallyOnMin ? 'rgba(80, 240, 255, 0.88)' : 'rgba(248, 212, 56, 0.78)';
        ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.lineDashOffset = -((G.time || 0) * 24);
        ctx.beginPath(); ctx.moveTo(sel.x, sel.y); ctx.lineTo(sel.rallyX, sel.rallyY); ctx.stroke();
        ctx.setLineDash([]); ctx.lineDashOffset = 0;
        if (rallyOnMin) {
          ctx.strokeStyle = '#68f4ff'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(sel.rallyX, sel.rallyY, 10 + Math.sin((G.time || 0) * 8) * 2, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = G.race === 'protoss' ? '#58f4ff' : G.race === 'zerg' ? '#ff5878' : '#48f848';
        ctx.fillRect(sel.rallyX - 2, sel.rallyY - 14, 2, 14); ctx.fillRect(sel.rallyX, sel.rallyY - 14, 10, 6);
        ctx.restore();
      }
    }

    // Projectiles & Particles & Floating MISS/STIM Text
    for (const p of G.projectiles) {
      if (typeof ART_SHEET !== 'undefined') {
        const vfxKey = (p.kind === 'missile' || p.kind === 'rocket') ? 'vfx_missile'
          : (p.kind === 'laser' || p.kind === 'yamato') ? 'vfx_laser'
          : (p.kind === 'photon' || p.kind === 'plasma' || p.kind === 'archonBolt') ? 'vfx_plasma'
          : (p.kind === 'acid' || p.kind === 'spine' || p.kind === 'spore') ? 'vfx_acid'
          : 'vfx_bullet';
        const vBundle = ART_SHEET[vfxKey];
        const vSheet = vBundle ? (vBundle.img ? vBundle : (vBundle.default || vBundle.attack || vBundle.idle || vBundle.walk || null)) : null;
        if (vSheet && vSheet.img) {
          const vfTotal = Math.max(1, vSheet.frames || 1);
          const vFps = (Number.isFinite(vSheet.fps) && vSheet.fps > 0) ? vSheet.fps : 14;
          const vfIdx = Math.floor((G.time || 0) * vFps) % vfTotal;
          const vSc = (Number.isFinite(vSheet.scale) && vSheet.scale > 0) ? vSheet.scale : 1;
          const vDw = Math.max(1, Math.round(vSheet.fw * vSc));
          const vDh = Math.max(1, Math.round(vSheet.fh * vSc));
          ctx.save();
          ctx.translate(Math.floor(p.x), Math.floor(p.y));
          ctx.rotate(Math.atan2((p.ty || p.y) - p.y, (p.tx || p.x) - p.x));
          ctx.drawImage(vSheet.img, vfIdx * vSheet.fw, 0, vSheet.fw, vSheet.fh, Math.floor(-vDw / 2), Math.floor(-vDh / 2), vDw, vDh);
          ctx.restore();
          continue;
        }
      }
      if (p.kind === 'bullet') {
        ctx.strokeStyle = '#fff48c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (p.tx - p.x) * 0.15, p.y - (p.ty - p.y) * 0.15); ctx.stroke();
      } else if (p.kind === 'shell' || p.kind === 'siegeShell') {
        const pd = Math.hypot(p.tx - p.x, p.ty - p.y) || 1;
        const ux = (p.tx - p.x) / pd, uy = (p.ty - p.y) / pd;
        const tLen = p.kind === 'siegeShell' ? 24 : 16;
        ctx.strokeStyle = 'rgba(255, 148, 32, 0.72)'; ctx.lineWidth = p.kind === 'siegeShell' ? 4 : 2.8;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - ux * tLen, p.y - uy * tLen); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 244, 160, 0.85)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - ux * (tLen * 0.55), p.y - uy * (tLen * 0.55)); ctx.stroke();
        ctx.fillStyle = '#ff9820'; ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
        ctx.fillStyle = '#fff8a0'; ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      } else if (p.kind === 'laser') {
        ctx.strokeStyle = '#ff4838'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (p.tx - p.x) * 0.22, p.y - (p.ty - p.y) * 0.22); ctx.stroke();
      } else if (p.kind === 'archonBolt') {
        const mx = (p.x + p.tx) / 2 + (Math.random() - 0.5) * 18;
        const my = (p.y + p.ty) / 2 + (Math.random() - 0.5) * 18;
        ctx.strokeStyle = '#58e8ff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mx, my); ctx.lineTo(p.tx, p.ty); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mx, my); ctx.lineTo(p.tx, p.ty); ctx.stroke();
        ctx.fillStyle = 'rgba(144,248,255,0.65)'; ctx.beginPath(); ctx.arc(p.tx, p.ty, 9, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'photon') {
        const pd = Math.hypot(p.tx - p.x, p.ty - p.y) || 1;
        const ux = (p.tx - p.x) / pd, uy = (p.ty - p.y) / pd;
        ctx.strokeStyle = 'rgba(72, 232, 255, 0.65)'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - ux * 20, p.y - uy * 20); ctx.stroke();
        ctx.strokeStyle = 'rgba(220, 252, 255, 0.85)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - ux * 11, p.y - uy * 11); ctx.stroke();
        ctx.fillStyle = '#48e8ff'; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'interceptor') {
        ctx.fillStyle = '#ffe058'; ctx.fillRect(p.x - 4, p.y - 2, 8, 4);
        ctx.strokeStyle = '#60f4ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (p.tx - p.x)*0.12, p.y - (p.ty - p.y)*0.12); ctx.stroke();
      } else if (p.kind === 'yamato') {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 148, 32, 0.55)'; ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff498'; ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ff9820'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (p.tx - p.x) * 0.2, p.y - (p.ty - p.y) * 0.2); ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'missile') {
        if (Math.random() < 0.5) G.particles.push({ x: p.x, y: p.y, vx: 0, vy: -4, life: 0.22, maxLife: 0.22, color: 'rgba(200,208,216,0.65)', size: 2.5 });
        ctx.strokeStyle = '#d8e4f0'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (p.tx - p.x) * 0.16, p.y - (p.ty - p.y) * 0.16); ctx.stroke();
        ctx.fillStyle = '#ff6020'; ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      } else if (p.kind === 'glaive') {
        const ga = G.time * 22 + p.x * 0.1;
        ctx.save(); ctx.strokeStyle = '#c868ff'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(p.x, p.y, 6, ga, ga + Math.PI * 1.25); ctx.stroke();
        ctx.fillStyle = '#88ff58'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        const pd = Math.hypot(p.tx - p.x, p.ty - p.y) || 1;
        const ux = (p.tx - p.x) / pd, uy = (p.ty - p.y) / pd;
        ctx.strokeStyle = 'rgba(120, 255, 72, 0.82)'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - ux * 16, p.y - uy * 16); ctx.stroke();
        ctx.fillStyle = '#c8ff88'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d8ff98'; ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
    }
    if (G.deathAnims) {
      for (const da of G.deathAnims) {
        const p = clamp(da.t / da.maxT, 0, 1);
        const frame = Math.min(3, Math.floor(p * 4)); // 4 discrete animation frames
        const dx = da.x, dy = da.y, dr = da.r;
        const df = resolveDeathAnimationFrame(da);
        if (df.hasSheet) {
          const dSheetEntry = df.sheet;
          ctx.save();
          ctx.translate(Math.floor(dx), Math.floor(dy - 4));
          if (df.mirrored) ctx.scale(-1, 1);
          ctx.drawImage(dSheetEntry.img, df.frameIdx * dSheetEntry.fw, df.rowIdx * dSheetEntry.fh, dSheetEntry.fw, dSheetEntry.fh, df.drawX, df.drawY, df.dw, df.dh);
          if (dSheetEntry.maskImg && typeof getTeamColorMaskCanvas === 'function') {
            const tcColor = da.team === TEAM_PLAYER ? (da.race === 'protoss' ? '#48d8ff' : (da.race === 'zerg' ? '#d858ff' : '#3898ff')) : '#ff4040';
            const tcCvs = getTeamColorMaskCanvas(dSheetEntry.maskImg, df.frameIdx * dSheetEntry.fw, df.rowIdx * dSheetEntry.fh, dSheetEntry.fw, dSheetEntry.fh, tcColor);
            if (tcCvs) ctx.drawImage(tcCvs, df.drawX, df.drawY, df.dw, df.dh);
          }
          ctx.restore();
          continue;
        }
        ctx.save();
        if (da.race === 'protoss') {
          // v261 4-frame Protoss cyan-gold warp-out soul beam & plasma collapse arcs
          ctx.globalAlpha = 1 - p;
          ctx.fillStyle = frame < 2 ? '#a8fcff' : '#48c8ff';
          const beamW = Math.max(2, (1 - p) * dr * 1.1);
          ctx.fillRect(dx - beamW / 2, dy - dr * (1.2 + p * 1.6), beamW, dr * (1.8 + p * 1.2));
          ctx.strokeStyle = frame < 2 ? '#ffe488' : '#68f4ff'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.ellipse(dx, dy, dr * (0.6 + p * 1.1), dr * (0.35 + p * 0.65), 0, 0, Math.PI * 2); ctx.stroke();
          if (frame < 3) {
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(dx, dy - dr * 0.3, dr * (0.4 + p * 0.7), p * 4, p * 4 + 1.4); ctx.stroke();
          }
        } else if (da.race === 'zerg') {
          // v261 4-frame Zerg organic burst, ichor pool & 4 radial bio-splatter droplets
          ctx.globalAlpha = 1 - p * 0.85;
          ctx.fillStyle = frame < 2 ? '#d83878' : '#781840';
          ctx.beginPath(); ctx.ellipse(dx, dy + 2, dr * (0.5 + p * 0.9), dr * (0.35 + p * 0.55), 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = frame < 2 ? '#a8ff68' : '#b83870';
          for (let di = 0; di < 4; di++) {
            const daAng = di * (Math.PI / 2) + 0.4;
            const dDist = dr * (0.4 + p * 1.1);
            ctx.beginPath(); ctx.arc(dx + Math.cos(daAng) * dDist, dy + Math.sin(daAng) * dDist * 0.65, Math.max(1.4, 3.2 - frame * 0.6), 0, Math.PI * 2); ctx.fill();
          }
        } else if (da.race === 'mech') {
          // v261 4-frame Terran mech fiery core expansion + 4 radial shrapnel sparks
          ctx.globalAlpha = 1 - p;
          ctx.fillStyle = frame === 0 ? '#ffffff' : frame === 1 ? '#ffe068' : frame === 2 ? '#ff6828' : '#443832';
          ctx.beginPath(); ctx.arc(dx, dy - frame * 2, dr * (0.45 + p * 1.0), 0, Math.PI * 2); ctx.fill();
          if (frame < 3) {
            ctx.strokeStyle = frame === 0 ? '#fff4b0' : '#ff9838'; ctx.lineWidth = 1.5;
            for (let si = 0; si < 4; si++) {
              const sAng = si * (Math.PI / 2) + 0.35;
              ctx.beginPath();
              ctx.moveTo(dx + Math.cos(sAng) * dr * 0.3, dy + Math.sin(sAng) * dr * 0.3);
              ctx.lineTo(dx + Math.cos(sAng) * dr * (0.7 + p * 0.9), dy + Math.sin(sAng) * dr * (0.7 + p * 0.9));
              ctx.stroke();
            }
          }
        } else {
          // v261 4-frame Terran bio stagger-drop collapse & crimson impact ring
          ctx.globalAlpha = 1 - p * 0.8;
          ctx.fillStyle = frame < 2 ? '#c82828' : '#681414';
          ctx.beginPath(); ctx.ellipse(dx + (da.flip ? -4 : 4) * p, dy + 4 * p, dr * (0.55 + p * 0.45), dr * 0.35, 0, 0, Math.PI * 2); ctx.fill();
          if (frame < 2) {
            ctx.strokeStyle = '#ff6858'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.arc(dx, dy, dr * (0.5 + p * 0.6), 0, Math.PI * 2); ctx.stroke();
          }
        }
        ctx.restore();
      }
    }
    for (const pt of G.particles) {
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color; ctx.fillRect(Math.floor(pt.x), Math.floor(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 11px "Courier New", monospace';
    for (const ft of G.floatTexts) {
      ctx.globalAlpha = clamp(ft.life / 0.7, 0, 1);
      ctx.fillStyle = '#000'; ctx.fillText(ft.text, ft.x - 13, ft.y + 1);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x - 14, ft.y);
    }
    ctx.globalAlpha = 1;

    // Tactical Spell & Ability AOE Reticle Preview
    const SPELL_AOE = {
      storm: { r: 82, col: '#58f4ff', lbl: '灵能风暴' },
      stasis: { r: 95, col: '#98f8ff', lbl: '冰冻力场' },
      emp: { r: 105, col: '#68b8ff', lbl: 'EMP脉冲' },
      nuke: { r: 180, col: '#ff4848', lbl: '☢ 核打击' },
      scan: { r: 260, col: '#58f4ff', lbl: '雷达扫描' },
      plague: { r: 90, col: '#80ff48', lbl: '瘟疫' },
      swarm: { r: 102, col: '#f8a838', lbl: '黑暗虫群' },
      recall: { r: 120, col: '#78e8ff', lbl: '集体召回' }
    };
    const CMD_CROSS = {
      attack: { col: '#ff5252', lbl: '攻击移动 (A)' },
      patrol: { col: '#58e8ff', lbl: '巡逻 (P)' },
      repair: { col: '#78ff88', lbl: '维修 (R)' }
    };
    const cmCfg = CMD_CROSS[G.cmdMode];
    if (cmCfg && G.mouseScreen.x >= 0 && G.mouseScreen.y >= 0 && G.mouseScreen.y < (G.mapViewportH || getMapViewportHeight())) {
      const rx = G.mouseWorld.x, ry = G.mouseWorld.y;
      ctx.save(); ctx.strokeStyle = cmCfg.col; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(rx, ry, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx - 16, ry); ctx.lineTo(rx + 16, ry); ctx.moveTo(rx, ry - 16); ctx.lineTo(rx, ry + 16); ctx.stroke();
      ctx.fillStyle = cmCfg.col; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
      ctx.fillText(cmCfg.lbl, rx, ry - 18); ctx.restore();
    }
    const spCfg = SPELL_AOE[G.cmdMode];
    if (spCfg && G.mouseScreen.x >= 0 && G.mouseScreen.y >= 0 && G.mouseScreen.y < (G.mapViewportH || getMapViewportHeight())) {
      const rx = G.mouseWorld.x, ry = G.mouseWorld.y;
      ctx.save();
      ctx.fillStyle = spCfg.col + '20'; ctx.strokeStyle = spCfg.col; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.arc(rx, ry, spCfg.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(rx - 10, ry); ctx.lineTo(rx + 10, ry); ctx.moveTo(rx, ry - 10); ctx.lineTo(rx, ry + 10); ctx.stroke();
      ctx.fillStyle = spCfg.col; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
      ctx.fillText(spCfg.lbl, rx, ry - spCfg.r - 6);
      ctx.restore();
    }

    // Active In-Flight Auto-Land Trajectory & Target Footprint Box (v231)
    for (const lb of G.entities) {
      if (lb.team === TEAM_PLAYER && lb.hp > 0 && lb.def.isBuilding && lb.lifted && lb.landTarget) {
        const lx = lb.landTarget.x, ly = lb.landTarget.y;
        const ok = canLandBuildingAt(lb, lx, ly);
        const bw = lb.def.w || 72, bh = lb.def.h || 64;
        ctx.save();
        ctx.strokeStyle = ok ? 'rgba(88, 255, 128, 0.85)' : 'rgba(255, 88, 88, 0.85)';
        ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(lb.x, lb.y); ctx.lineTo(lx, ly); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ok ? 'rgba(64, 248, 104, 0.18)' : 'rgba(255, 64, 64, 0.24)';
        ctx.fillRect(lx - bw / 2, ly - bh / 2, bw, bh);
        ctx.strokeRect(lx - bw / 2, ly - bh / 2, bw, bh);
        ctx.fillStyle = ok ? '#88ff98' : '#ff7868'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
        ctx.fillText(ok ? '🛬 目标降落区' : '⛔ 目标受阻', lx, ly - bh / 2 - 5);
        ctx.restore();
      }
    }
    // Build Placement Ghost (+ Protoss Pylon Psi Field Visualization!)
    if (G.cmdMode === 'land') {
      const lb = [...G.selectedIds].map(getEntity).find(u => u && u.team === TEAM_PLAYER && u.def.isBuilding && u.lifted);
      if (lb) {
        const gx = Math.round(G.mouseWorld.x / 16) * 16, gy = Math.round(G.mouseWorld.y / 16) * 16;
        const ok = canLandBuildingAt(lb, gx, gy);
        const bw = lb.def.w || 72, bh = lb.def.h || 64;
        ctx.save();
        ctx.fillStyle = ok ? 'rgba(64, 248, 104, 0.24)' : 'rgba(255, 64, 64, 0.28)';
        ctx.strokeStyle = ok ? '#58ff78' : '#ff4848';
        ctx.lineWidth = 1.8;
        ctx.fillRect(gx - bw / 2, gy - bh / 2, bw, bh);
        ctx.strokeRect(gx - bw / 2, gy - bh / 2, bw, bh);
        ctx.strokeStyle = ok ? 'rgba(88,255,120,0.45)' : 'rgba(255,88,88,0.5)';
        ctx.lineWidth = 1;
        for (let ix = gx - bw / 2 + 16; ix < gx + bw / 2; ix += 16) { ctx.beginPath(); ctx.moveTo(ix, gy - bh / 2); ctx.lineTo(ix, gy + bh / 2); ctx.stroke(); }
        for (let iy = gy - bh / 2 + 16; iy < gy + bh / 2; iy += 16) { ctx.beginPath(); ctx.moveTo(gx - bw / 2, iy); ctx.lineTo(gx + bw / 2, iy); ctx.stroke(); }
        ctx.fillStyle = ok ? '#88ff98' : '#ff7868'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
        ctx.fillText(ok ? '🛬 点击降落' : '⛔ 无法降落', gx, gy - bh / 2 - 6);
        ctx.restore();
      }
    }
    if (G.cmdMode === 'build' && G.pendingBuild) {
      if (DEFS[G.pendingBuild].protoss) {
        for (const py of G.entities) {
          if (py.team === TEAM_PLAYER && py.type === 'pylon' && !py.underConstruction) {
            ctx.fillStyle = 'rgba(64, 232, 255, 0.14)'; ctx.strokeStyle = 'rgba(96, 248, 255, 0.65)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(py.x, py.y, 210, 155, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
        }
      }
      const def = DEFS[G.pendingBuild];
      const gx = Math.round(G.mouseWorld.x / 16) * 16, gy = Math.round(G.mouseWorld.y / 16) * 16;
      if (G.pendingBuild === 'pylon') {
        ctx.save();
        ctx.fillStyle = 'rgba(64, 232, 255, 0.12)'; ctx.strokeStyle = 'rgba(120, 250, 255, 0.85)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.ellipse(gx, gy, 210, 155, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (def.creep) {
        ctx.save();
        ctx.fillStyle = 'rgba(130, 42, 148, 0.14)'; ctx.strokeStyle = 'rgba(196, 92, 224, 0.72)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.ellipse(gx, gy, def.creep, def.creep * 0.72, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      if (def.range && def.dmg) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 192, 56, 0.08)'; ctx.strokeStyle = 'rgba(255, 210, 72, 0.78)'; ctx.lineWidth = 1.4; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.arc(gx, gy, def.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      const valid = canPlaceBuilding(G.pendingBuild, gx, gy);
      if (['pool', 'hydraden', 'sunken'].includes(G.pendingBuild) && !isOnFriendlyCreep(gx, gy, TEAM_PLAYER)) {
        ctx.save(); ctx.fillStyle = '#ff6858'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
        ctx.fillText('需要异虫菌毯 (Requires Creep)', gx, gy - def.h / 2 - 8);
        ctx.restore();
      }
      if ((G.pendingBuild === 'gateway' || G.pendingBuild === 'cannon') && !G.entities.some(py => py.team === TEAM_PLAYER && py.type === 'pylon' && !py.underConstruction && dist(gx, gy, py.x, py.y) <= 210)) {
        ctx.save(); ctx.fillStyle = '#ff6858'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
        ctx.fillText('⚡ 需水晶塔灵能力场供能！', gx, gy + def.h / 2 + 16); ctx.restore();
      }
      // Authentic 1998 StarCraft 1 Tiled 16x16 Placement Grid!
      const x0 = gx - def.w / 2, y0 = gy - def.h / 2;
      const colsG = Math.max(2, Math.round(def.w / 16)), rowsG = Math.max(2, Math.round(def.h / 16));
      for (let r = 0; r < rowsG; r++) {
        for (let c = 0; c < colsG; c++) {
          const cx = x0 + c * 16, cy = y0 + r * 16;
          const cellBad = !valid || isCliffBlocked(cx + 8, cy + 8);
          ctx.fillStyle = cellBad ? 'rgba(248, 48, 48, 0.45)' : 'rgba(56, 248, 72, 0.36)';
          ctx.fillRect(cx + 1, cy + 1, 14, 14);
        }
      }
      ctx.strokeStyle = valid ? '#68ff68' : '#ff4848'; ctx.lineWidth = 2;
      ctx.strokeRect(x0, y0, def.w, def.h);
      if (def.range) {
        ctx.strokeStyle = valid ? 'rgba(96, 248, 160, 0.55)' : 'rgba(255, 80, 80, 0.45)';
        ctx.setLineDash([6, 6]); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(gx, gy, def.range, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Neutral Map Critters (Rhynadon / Bengalaas / Ursadon)
    for (const cr of G.critters) {
      if (!cr.alive || !isVisibleAt(cr.x, cr.y)) continue;
      const cx = Math.floor(cr.x), cy = Math.floor(cr.y);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(cx, cy + 4, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = G.mapId === 'fighting_spirit' ? '#d8e8f4' : G.mapId === 'bgh' ? '#c86838' : '#a88456';
      ctx.beginPath(); ctx.ellipse(cx, cy, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#201810'; ctx.fillRect(cx + 4, cy - 2, 2, 2);
    }
    // Spider Mines (+ Trigger-Radius Ring when a Vulture is selected!)
    const selVulture = [...G.selectedIds].some(id => { const u = getEntity(id); return u && u.type === 'vulture'; });
    for (const m of G.mines) {
      if ((selVulture && m.team === TEAM_PLAYER) || m.triggered) {
        ctx.save();
        ctx.strokeStyle = m.triggered ? 'rgba(255,72,32,0.55)' : 'rgba(255,196,64,0.28)';
        ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(m.x, m.y, 68, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = m.triggered ? '#ff4820' : '#4a5664';
      ctx.beginPath(); ctx.arc(m.x, m.y, m.triggered ? 6 : 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = m.triggered ? '#fff080' : (Math.floor(G.time * 6 + m.x) % 2 === 0 ? '#ff3838' : '#781818');
      ctx.fillRect(m.x - 1, m.y - 1, 2, 2);
    }
    // Zerg Dark Swarm Clouds
    for (const sw of G.swarms) {
      ctx.save(); ctx.fillStyle = 'rgba(255,212,110,0.85)'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
      ctx.fillText('黑暗虫群 · 远程免疫', sw.x, sw.y - 52); ctx.restore();
      ctx.strokeStyle = 'rgba(240, 152, 48, 0.72)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, 102, 78, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(180, 96, 24, 0.24)';
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, 102, 78, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Zerg Plague Clouds
    for (const pl of G.plagues) {
      ctx.save(); ctx.fillStyle = 'rgba(136,255,88,0.88)'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.fillText('瘟疫 · 持续掉血', pl.x, pl.y - 44); ctx.restore();
      ctx.strokeStyle = 'rgba(255, 64, 40, 0.72)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pl.x, pl.y, 90 + Math.sin(pl.t * 10) * 5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(200, 32, 24, 0.18)'; ctx.beginPath(); ctx.arc(pl.x, pl.y, 90, 0, Math.PI * 2); ctx.fill();
    }
    // Active Psionic Storms
    for (const st of G.storms) {

      if (Math.random() < 0.35) {
        G.particles.push({ x: st.x + (Math.random() - 0.5) * 110, y: st.y + (Math.random() - 0.5) * 90, vx: (Math.random() - 0.5) * 24, vy: -24 - Math.random() * 18, life: 0.25, maxLife: 0.25, color: '#a8ffff', size: 2.5 });
      }      ctx.strokeStyle = 'rgba(110, 248, 255, 0.78)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(st.x, st.y, 82 + Math.sin(st.t * 18) * 6, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(72, 224, 255, 0.16)';
      ctx.beginPath(); ctx.arc(st.x, st.y, 82, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.strokeStyle = '#e8ffff'; ctx.lineWidth = 1.6;
      for (let b = 0; b < 3; b++) {
        const bx = st.x + (Math.random() - 0.5) * 110, by = st.y + (Math.random() - 0.5) * 90;
        ctx.beginPath(); ctx.moveTo(bx, by - 46);
        ctx.lineTo(bx + (Math.random() - 0.5) * 18, by - 22);
        ctx.lineTo(bx + (Math.random() - 0.5) * 18, by - 4);
        ctx.lineTo(bx + (Math.random() - 0.5) * 14, by + 16);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Xel'Naga Center Temple Vision Beacon
    if (isVisibleAt(MAP_W / 2, MAP_H / 2)) {
      ctx.save();
      ctx.fillStyle = G.templeActive ? '#78f8ff' : '#9fb4c8';
      ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
      ctx.fillText(G.templeActive ? '✦ 萨尔纳加视野塔 · 已点亮' : '◇ 萨尔纳加视野塔（派兵占领）', MAP_W / 2, MAP_H / 2 - 42);
      ctx.restore();
      const tx = MAP_W / 2, ty = MAP_H / 2;
      ctx.strokeStyle = G.templeActive ? 'rgba(80, 248, 255, 0.85)' : 'rgba(130, 160, 180, 0.35)';
      ctx.lineWidth = G.templeActive ? 3 : 1.5;
      ctx.beginPath(); ctx.arc(tx, ty, 32 + (G.templeActive ? Math.sin(G.time * 6) * 4 : 0), 0, Math.PI * 2); ctx.stroke();
      if (G.templeActive) {
        ctx.strokeStyle = 'rgba(72, 232, 255, 0.25)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(tx, ty, 420, G.time * 0.8, G.time * 0.8 + 1.2); ctx.stroke();
      }
    }
    // Active Comsat Scanner Sweeps (Rotating Radar Sector + Pulse Rings + Timer)
    for (const sc of G.scans) {
      const isEnScan = sc.team === TEAM_ENEMY;
      if (isEnScan && !isVisibleAt(sc.x, sc.y)) continue;
      const ang = sc.t * 4.5;
      ctx.save();
      ctx.fillStyle = isEnScan ? 'rgba(255, 96, 68, 0.14)' : 'rgba(72, 240, 255, 0.12)';
      ctx.beginPath(); ctx.moveTo(sc.x, sc.y); ctx.arc(sc.x, sc.y, 245, ang, ang + 0.85); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = isEnScan ? 'rgba(255, 108, 72, 0.75)' : 'rgba(72, 240, 255, 0.72)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sc.x, sc.y, 44 + Math.sin(sc.t * 8) * 6, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = isEnScan ? 'rgba(255, 148, 108, 0.48)' : 'rgba(130, 250, 255, 0.45)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(sc.x, sc.y, 140, ang, ang + 1.4); ctx.stroke();
      ctx.beginPath(); ctx.arc(sc.x, sc.y, 245, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = isEnScan ? '#ff9878' : '#88f8ff'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${isEnScan ? '敌方扫描' : 'SCAN'} ${Math.max(0, (sc.maxT || 9) - sc.t).toFixed(1)}s`, sc.x, sc.y - 14);
      ctx.restore();
    }
    // Active Nuclear Strikes (Pulsing Red Laser Dot + Descending Warhead!)
    for (const nk of G.nukes) {
      const p = nk.t / nk.maxT;
      const spotter = G.entities.find(g => g.type === 'ghost' && g.hp > 0 && dist(g.x, g.y, nk.x, nk.y) < 420);
      if (spotter && p < 0.85) {
        ctx.save(); ctx.strokeStyle = 'rgba(255, 48, 48, 0.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(spotter.x, spotter.y - 6); ctx.lineTo(nk.x, nk.y); ctx.stroke(); ctx.restore();
      }
      ctx.fillStyle = '#ff2020';
      ctx.beginPath(); ctx.arc(nk.x, nk.y, 4 + Math.sin(G.time * 24) * 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 48, 48, 0.78)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(nk.x, nk.y, 180 * (1 - p * 0.5), 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.fillStyle = '#ff5858'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
      ctx.fillText(`☢ ${Math.max(0, nk.maxT - nk.t).toFixed(1)}s`, nk.x, nk.y - 12); ctx.restore();
      if (p > 0.55) {
        const dropY = nk.y - (1 - p) * 900;
        ctx.fillStyle = '#fff0a0'; ctx.fillRect(nk.x - 4, dropY - 18, 8, 22);
        ctx.fillStyle = '#ff5820'; ctx.fillRect(nk.x - 6, dropY - 30, 12, 14);
      }
    }

    // Classic SC1 Resource Remaining Readout when hovering Mineral or Geyser!
    const hovRes = G.resources.find(r => r.amount > 0 && isVisibleAt(r.x, r.y) && dist(G.mouseWorld.x, G.mouseWorld.y, r.x, r.y) <= r.r + 12);
    if (hovRes) {
      const lbl = hovRes.gold ? `黄金矿: ${hovRes.amount}` : hovRes.kind === 'mineral' ? `晶体矿: ${hovRes.amount}` : `瓦斯: ${hovRes.amount}`;
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.fillStyle = 'rgba(4,12,8,0.85)'; ctx.fillRect(hovRes.x - 42, hovRes.y - 34, 84, 16);
      ctx.strokeStyle = hovRes.kind === 'mineral' ? '#58e8ff' : '#58f868'; ctx.lineWidth = 1;
      ctx.strokeRect(hovRes.x - 42, hovRes.y - 34, 84, 16);
      ctx.fillStyle = hovRes.kind === 'mineral' ? '#88f4ff' : '#88ff98';
      ctx.fillText(lbl, hovRes.x - 36, hovRes.y - 22);
    }
    // Fog of War
    const c0 = clamp(Math.floor(G.camX / FOG_TILE), 0, FOG_COLS - 1), c1 = clamp(Math.ceil((G.camX + G.viewW) / FOG_TILE), 0, FOG_COLS - 1);
    const r0 = clamp(Math.floor(G.camY / FOG_TILE), 0, FOG_ROWS - 1), r1 = clamp(Math.ceil((G.camY + G.viewH) / FOG_TILE), 0, FOG_ROWS - 1);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const f = G.fog[r * FOG_COLS + c];
        if (f === 0) { ctx.fillStyle = '#000'; ctx.fillRect(c * FOG_TILE, r * FOG_TILE, FOG_TILE + 1, FOG_TILE + 1); }
        else if (f === 1) { ctx.fillStyle = 'rgba(0,0,0,0.56)'; ctx.fillRect(c * FOG_TILE, r * FOG_TILE, FOG_TILE + 1, FOG_TILE + 1); }
      }
    }
    ctx.restore();

    // Map-Specific Ambient Weather Particles (Badlands Dust / BGH Volcanic Embers / Fighting Spirit Snow!)
    for (const w of G.weather) {
      w.x = (w.x + (G.mapId === 'bgh' ? 10 : 22) * 0.016) % G.viewW;
      w.y = (w.y + (G.mapId === 'bgh' ? -w.spd : w.spd) * 0.016 + G.viewH) % G.viewH;
      ctx.fillStyle = G.mapId === 'fighting_spirit' ? 'rgba(235, 248, 255, 0.52)'
        : G.mapId === 'bgh' ? 'rgba(255, 130, 40, 0.55)'
        : 'rgba(218, 192, 148, 0.22)';
      ctx.fillRect(Math.floor(w.x), Math.floor(w.y), w.sz, w.sz);
    }
    // Squad Focus-Fire Target Indicator (v245)
    if (G.selectedIds.size > 0) {
      const focusCounts = new Map();
      for (const id of G.selectedIds) {
        const u = getEntity(id);
        if (u && u.team === TEAM_PLAYER && u.hp > 0 && u.targetId) {
          focusCounts.set(u.targetId, (focusCounts.get(u.targetId) || 0) + 1);
        }
      }
      for (const [tid, cnt] of focusCounts.entries()) {
        const tgt = getEntity(tid);
        if (!tgt || tgt.hp <= 0 || tgt.team === TEAM_PLAYER || !isVisibleAt(tgt.x, tgt.y)) continue;
        const sx = tgt.x - G.camX, sy = tgt.y - G.camY;
        const r = Math.max(16, (tgt.def.r || 16) + 8 + Math.sin(G.time * 9) * 2);
        ctx.save();
        ctx.strokeStyle = '#ff4838'; ctx.lineWidth = 1.8;
        const br = 6;
        ctx.beginPath();
        ctx.moveTo(sx - r, sy - r + br); ctx.lineTo(sx - r, sy - r); ctx.lineTo(sx - r + br, sy - r);
        ctx.moveTo(sx + r - br, sy - r); ctx.lineTo(sx + r, sy - r); ctx.lineTo(sx + r, sy - r + br);
        ctx.moveTo(sx - r, sy + r - br); ctx.lineTo(sx - r, sy + r); ctx.lineTo(sx - r + br, sy + r);
        ctx.moveTo(sx + r - br, sy + r); ctx.lineTo(sx + r, sy + r); ctx.lineTo(sx + r, sy + r - br);
        ctx.stroke();
        const flbl = `🎯 集火×${cnt}`;
        ctx.font = 'bold 9.5px monospace';
        const fw = ctx.measureText(flbl).width + 8;
        ctx.fillStyle = 'rgba(32, 6, 6, 0.88)'; ctx.fillRect(sx - fw / 2, sy - r - 16, fw, 14);
        ctx.strokeStyle = '#ff7848'; ctx.lineWidth = 1; ctx.strokeRect(sx - fw / 2, sy - r - 16, fw, 14);
        ctx.fillStyle = '#ffe878'; ctx.textAlign = 'center'; ctx.fillText(flbl, sx, sy - r - 6);
        ctx.restore();
      }
    }
    // Drag Box + Live Box-Select Unit Counter Pill
    if (G.drag.active && !G.drag.panning) {
      const x = Math.min(G.drag.x1, G.drag.x2), y = Math.min(G.drag.y1, G.drag.y2);
      const w = Math.abs(G.drag.x2 - G.drag.x1), h = Math.abs(G.drag.y2 - G.drag.y1);
      ctx.strokeStyle = G.race === 'protoss' ? '#58f0ff' : '#58f858'; ctx.lineWidth = 1.5; ctx.fillStyle = G.race === 'protoss' ? 'rgba(60,232,255,0.12)' : 'rgba(60,240,80,0.12)';
      ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
      if (w > 10 || h > 10) {
        const wx1 = x + G.camX, wy1 = y + G.camY, wx2 = wx1 + w, wy2 = wy1 + h;
        const hits = G.entities.filter(u => u.team === TEAM_PLAYER && u.hp > 0 && !u.def.isBuilding && u.x >= wx1 && u.x <= wx2 && u.y >= wy1 && u.y <= wy2);
        if (hits.length > 0) {
          const capped = hits.slice(0, 12);
          const hpSum = capped.reduce((a, u) => a + Math.max(0, u.hp), 0);
          const maxSum = capped.reduce((a, u) => a + Math.max(1, u.maxHp), 0);
          const hpPct = Math.round((hpSum / Math.max(1, maxSum)) * 100);
          const lbl = `框选 ${capped.length}${hits.length > 12 ? '/12(满编)' : ''} · 均血 ${hpPct}%`;
          ctx.save(); ctx.font = 'bold 10px monospace';
          const tw = ctx.measureText(lbl).width + 10;
          const by = Math.max(24, y - 18);
          ctx.fillStyle = 'rgba(4,16,10,0.92)'; ctx.fillRect(x, by, tw, 15);
          ctx.strokeStyle = G.race === 'protoss' ? '#58f0ff' : '#58f858'; ctx.lineWidth = 1; ctx.strokeRect(x, by, tw, 15);
          ctx.fillStyle = '#c8ffd0'; ctx.textAlign = 'left'; ctx.fillText(lbl, x + 5, by + 11);
          ctx.restore();
        }
      }
    } else if (G.boxBadge && G.boxBadge.t > 0) {
      const bb = G.boxBadge;
      const alpha = clamp(bb.t / 0.5, 0, 1);
      ctx.save(); ctx.globalAlpha = alpha; ctx.font = 'bold 10px monospace';
      const tw = ctx.measureText(bb.text).width + 12;
      const bx = clamp(bb.x, 8, Math.max(8, G.viewW - tw - 8));
      const by = clamp(bb.y, 24, Math.max(24, G.viewH - 160));
      ctx.fillStyle = 'rgba(4,16,10,0.94)'; ctx.fillRect(bx, by, tw, 16);
      ctx.strokeStyle = G.race === 'protoss' ? '#58f0ff' : '#58f858'; ctx.lineWidth = 1.2; ctx.strokeRect(bx, by, tw, 16);
      ctx.fillStyle = '#c8ffd0'; ctx.textAlign = 'left'; ctx.fillText(bb.text, bx + 6, by + 11.5);
      ctx.restore();
    }

    // Authentic SC1 Animated Pixel Cursor (Desktop)
    if (G.mouseScreen.x >= 0 && G.mouseScreen.y >= 0 && G.running && !G.paused) {
      drawPixelCursor(ctx, G.mouseScreen.x, G.mouseScreen.y);
    }

    if (G.shake > 14) {
      ctx.save(); ctx.fillStyle = `rgba(255, 245, 200, ${Math.min(0.42, (G.shake - 14) * 0.05)})`;
      ctx.fillRect(0, 0, G.viewW, G.mapViewportH || getMapViewportHeight()); ctx.restore();
    }
    const mmFrame = document.getElementById('minimap-frame');
    if (mmFrame) mmFrame.classList.toggle('under-attack', !!(G.running && !G.paused && G.ai && G.ai.alertCooldown > 6.5 && Math.sin(G.time * 16) > 0));
    if (G.running && !G.paused && G.ai && G.ai.alertCooldown > 6.5) {
      const a = 0.25 + 0.2 * Math.sin(G.time * 18);
      ctx.save(); ctx.strokeStyle = `rgba(255, 42, 42, ${a})`; ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, G.viewW - 6, G.viewH - 141); ctx.restore();
    }
    if (G.running && G.paused && document.getElementById('overlay-screen').classList.contains('hidden')) {
      ctx.save();
      const bw = 216, bh = 36, bx = Math.floor(G.viewW / 2 - bw / 2), by = 54;
      ctx.fillStyle = 'rgba(6, 16, 12, 0.88)'; ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#ffe050'; ctx.lineWidth = 1.5; ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#ffe878'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
      ctx.fillText('⏸ GAME PAUSED (已暂停)', bx + bw / 2, by + 23);
      ctx.restore();
    }
    renderMinimap();
    renderPortrait();
  }

  function drawPixelCursor(c, sx, sy) {
    const pulse = Math.sin(G.time * 10) * 2;
    if (G.cmdMode === 'rally' || G.cmdMode === 'move' || G.cmdMode === 'attack' || G.cmdMode === 'patrol' || G.cmdMode === 'repair' || G.cmdMode === 'yamato' || G.cmdMode === 'scan' || G.cmdMode === 'emp' || G.cmdMode === 'vessel_emp' || G.cmdMode === 'matrix' || G.cmdMode === 'restoration' || G.cmdMode === 'hallucination' || G.cmdMode === 'broodling' || G.cmdMode === 'lockdown' || G.cmdMode === 'flare' || G.cmdMode === 'feedback' || G.cmdMode === 'mindcontrol' || G.cmdMode === 'maelstrom' || G.cmdMode === 'dweb' || G.cmdMode === 'ensnare' || G.cmdMode === 'parasite' || G.cmdMode === 'consume' || G.cmdMode === 'arbiter_recall' || G.cmdMode === 'irradiate' || G.cmdMode === 'stasis' || G.cmdMode === 'swarm' || G.cmdMode === 'plague' || G.cmdMode === 'storm' || G.cmdMode === 'nuke') {
      const col = (G.cmdMode === 'attack' || G.cmdMode === 'nuke') ? '#ff4040' : (G.cmdMode === 'repair' || G.cmdMode === 'scan' || G.cmdMode === 'emp' || G.cmdMode === 'vessel_emp' || G.cmdMode === 'matrix' || G.cmdMode === 'stasis' || G.cmdMode === 'arbiter_recall' || G.cmdMode === 'storm') ? '#60f0ff' : (G.cmdMode === 'plague' || G.cmdMode === 'swarm' || G.cmdMode === 'irradiate' || G.cmdMode === 'ensnare' || G.cmdMode === 'parasite') ? '#80ff58' : (G.cmdMode === 'rally' ? '#58f4ff' : G.cmdMode === 'move' ? '#48f848' : '#ffe048');
      const r = 10 + pulse;
      c.strokeStyle = col; c.lineWidth = 2;
      c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(sx - r - 4, sy); c.lineTo(sx - 4, sy); c.moveTo(sx + 4, sy); c.lineTo(sx + r + 4, sy);
      c.moveTo(sx, sy - r - 4); c.lineTo(sx, sy - 4); c.moveTo(sx, sy + 4); c.lineTo(sx, sy + r + 4); c.stroke();
      return;
    }
    const hover = G.entities.find(u => (u.team !== TEAM_ENEMY || isVisibleAt(u.x, u.y)) && dist(G.mouseWorld.x, G.mouseWorld.y, u.x, u.y) <= u.def.r + 8);
    if (hover) {
      const col = hover.team === TEAM_PLAYER ? '#48f848' : '#ff3838';
      const r = 9 + pulse;
      c.strokeStyle = col; c.lineWidth = 2;
      c.strokeRect(sx - r, sy - r, r * 2, r * 2);
      return;
    }
    // Race-Specific 1998 SC1 Pixel Pointer Arrow (Terran Green / Protoss Cyan-Gold / Zerg Crimson)
    c.fillStyle = '#000';
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 15, sy + 11); c.lineTo(sx + 8, sy + 12); c.lineTo(sx + 11, sy + 19); c.lineTo(sx + 7, sy + 20); c.lineTo(sx + 4, sy + 13); c.lineTo(sx, sy + 17); c.closePath(); c.fill();
    c.fillStyle = G.race === 'protoss' ? '#58f4ff' : G.race === 'zerg' ? '#ff6848' : '#54f854';
    c.beginPath(); c.moveTo(sx + 1, sy + 2); c.lineTo(sx + 13, sy + 10); c.lineTo(sx + 7, sy + 11); c.lineTo(sx + 9, sy + 17); c.lineTo(sx + 7, sy + 18); c.lineTo(sx + 5, sy + 11); c.lineTo(sx + 1, sy + 15); c.closePath(); c.fill();
    if (G.race === 'protoss') { c.fillStyle = '#ffe058'; c.fillRect(sx + 3, sy + 5, 3, 3); }
  }

  function drawResource(c, r) {
    const x = Math.floor(r.x), y = Math.floor(r.y);
    if (r.kind === 'mineral') {
      if (ART_IMG.mineral) {
        const ratio = r.maxAmount > 0 ? r.amount / r.maxAmount : 1;
        const sc = ratio > 0.66 ? 1.0 : (ratio > 0.33 ? 0.82 : 0.64);
        const dw = Math.round(ART_IMG.mineral.width * sc), dh = Math.round(ART_IMG.mineral.height * sc);
        c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.ellipse(x, y + 10, Math.round(24 * sc), Math.round(12 * sc), 0, 0, Math.PI * 2); c.fill();
        if (r.gold) {
          c.save(); c.filter = 'hue-rotate(175deg) saturate(1.8) brightness(1.15)';
          c.drawImage(ART_IMG.mineral, Math.floor(x - dw / 2), Math.floor(y - dh / 2 - 4), dw, dh);
          c.restore();
          if (Math.random() < 0.08) {
            G.particles.push({ x: x + (Math.random() - 0.5) * 20, y: y - 6 + (Math.random() - 0.5) * 14, vx: 0, vy: -14, life: 0.35, maxLife: 0.35, color: '#fff280', size: 2.5 });
          }
        } else {
          c.drawImage(ART_IMG.mineral, Math.floor(x - dw / 2), Math.floor(y - dh / 2 - 4), dw, dh);
        }
        // Periodic crystal facet glint shimmer (v251)
        const glint = Math.sin((G.time || 0) * 3.1 + (r.id || 0) * 1.9);
        if (glint > 0.72) {
          const ga = clamp((glint - 0.72) / 0.28, 0, 1);
          const gx = x + Math.round(((r.id || 1) % 3 - 1) * 7 * sc), gy = y - Math.round(7 * sc);
          c.save(); c.globalAlpha = ga * 0.9;
          c.strokeStyle = r.gold ? '#fff6a8' : '#d8fcff'; c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(gx - 4, gy); c.lineTo(gx + 4, gy); c.moveTo(gx, gy - 4); c.lineTo(gx, gy + 4); c.stroke();
          c.restore();
        }
        if (ratio <= 0.33) {
          c.fillStyle = r.amount <= 100 ? 'rgba(255,96,80,0.95)' : 'rgba(255,200,80,0.85)'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
          c.fillText(Math.ceil(r.amount), x, y + 19);
        }
      } else {
        c.fillStyle = '#249ee8'; c.fillRect(x - 14, y - 13, 28, 22);
      }
    } else {
      const burst = Math.sin((G.time || 0) * 2.2 + (r.id || 0)) > 0.45;
      if (!r.refineryId && Math.random() < (burst ? 0.34 : 0.08)) {
        G.particles.push({ x: x + (Math.random() - 0.5) * 12, y: y - 6, vx: (Math.random() - 0.5) * 10, vy: (burst ? -30 : -18) - Math.random() * 14, life: 0.62, maxLife: 0.62, color: Math.random() > 0.35 ? '#58ff88' : '#24b850', size: burst ? 4.2 : 3.0 });
      }
      if (ART_IMG.geyser) {
        c.drawImage(ART_IMG.geyser, Math.floor(x - ART_IMG.geyser.width / 2), Math.floor(y - ART_IMG.geyser.height / 2 - 4));
      } else {
        c.fillStyle = '#2c241d'; c.beginPath(); c.ellipse(x, y, 30, 20, 0, 0, Math.PI * 2); c.fill();
      }
      if (!r.refineryId) {
        const gAlpha = 0.22 + 0.22 * Math.sin((G.time || 0) * 2.6 + (r.id || 0));
        c.save(); c.fillStyle = `rgba(72, 255, 128, ${gAlpha.toFixed(2)})`;
        c.beginPath(); c.ellipse(x, y - 3, 14, 7, 0, 0, Math.PI * 2); c.fill(); c.restore();
      }
    }
  }

  function resolveSpriteSheetDirection(angle, rowCount) {
    const rows = Math.max(1, Math.floor(Number(rowCount) || 1));
    const dir8 = ((Math.round((angle || 0) / (Math.PI / 4)) % 8) + 8) % 8;
    if (rows === 17) {
      // Classic GRP stores north through south (0..16); westward directions mirror rows 15..1.
      const dir32 = ((Math.round(((angle || 0) + Math.PI / 2) / (Math.PI / 16)) % 32) + 32) % 32;
      return { rowIdx: dir32 <= 16 ? dir32 : 32 - dir32, mirrored: dir32 > 16, direction32: dir32 };
    }
    if (rows >= 16) return { rowIdx: ((Math.round((angle || 0) / (Math.PI / 8)) % 16) + 16) % 16, mirrored: false };
    if (rows >= 8) return { rowIdx: dir8, mirrored: false };
    return { rowIdx: 0, mirrored: dir8 === 3 || dir8 === 4 || dir8 === 5 };
  }

  function drawEntity(c, e) {
    const x = Math.floor(e.x), y = Math.floor(e.y);
    const selected = G.selectedIds.has(e.id);
    if (G.allyColorMode && !selected) {
      c.save();
      c.strokeStyle = e.team === TEAM_PLAYER ? 'rgba(56,255,88,0.58)' : 'rgba(255,40,40,0.68)';
      c.lineWidth = 1.3;
      c.beginPath(); c.ellipse(x, y + (e.def.isBuilding ? 6 : 4), e.def.r * 0.96, e.def.r * 0.58, 0, 0, Math.PI * 2); c.stroke();
      c.restore();
    }

    if (e.kills >= 10 && !e.def.isBuilding) {
      c.save(); c.strokeStyle = 'rgba(255, 224, 80, 0.72)'; c.lineWidth = 1.6;
      c.beginPath(); c.ellipse(x, y + 4, e.def.r + 6, (e.def.r + 6) * 0.6, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    if (selected) {
      c.strokeStyle = e.team === TEAM_PLAYER ? '#48f848' : '#ff3838'; c.lineWidth = 2;
      const sp = e.selPulse > 0 ? e.selPulse * 14 : 0;
      c.beginPath(); c.ellipse(x, y + (e.def.isBuilding ? e.def.h * 0.14 : 4), e.def.r + 3 + sp, (e.def.r + 3 + sp) * 0.6, 0, 0, Math.PI * 2); c.stroke();
      if (!e.def.isBuilding) {
        const ang = e.turretAngle || e.angle || 0;
        const rx = e.def.r + 3 + sp, ry = rx * 0.6;
        const tx = x + Math.cos(ang) * (rx + 4), ty = y + 4 + Math.sin(ang) * (ry + 3);
        c.fillStyle = e.team === TEAM_PLAYER ? '#78ff78' : '#ff6868';
        c.beginPath(); c.arc(tx, ty, 2.2, 0, Math.PI * 2); c.fill();
      }
    }
    if (e.targetFlash > 0 && Math.floor(e.targetFlash * 16) % 2 === 0) {
      c.strokeStyle = '#ff3838'; c.lineWidth = 2.5;
      c.beginPath(); c.ellipse(x, y + (e.def.isBuilding ? e.def.h * 0.14 : 4), e.def.r + 5, (e.def.r + 5) * 0.62, 0, 0, Math.PI * 2); c.stroke();
    }
    if (e.stasisTimer > 0) {
      const sr = e.def.r + 7;
      c.save();
      c.fillStyle = 'rgba(72, 228, 255, 0.36)'; c.strokeStyle = '#c8f8ff'; c.lineWidth = 1.8;
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 - Math.PI / 6;
        const px = x + Math.cos(a) * sr, py = y - 2 + Math.sin(a) * sr * 0.85;
        if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#d8ffff'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
      c.fillText(`❄${e.stasisTimer.toFixed(1)}s`, x, y - sr - 3);
      c.restore();
    }
    if (e.def.protoss && e.def.isBuilding && e.team === TEAM_PLAYER && G.chronoTimer > 0 && !e.underConstruction) {
      c.strokeStyle = 'rgba(88, 248, 255, 0.85)'; c.lineWidth = 2.5;
      c.beginPath(); c.arc(x, y, e.def.r + 6, G.time * 4, G.time * 4 + 2.2); c.stroke();
      c.beginPath(); c.arc(x, y, e.def.r + 6, G.time * 4 + Math.PI, G.time * 4 + Math.PI + 2.2); c.stroke();
    }
    if (e.irradiateTimer > 0) {
      c.save();
      c.strokeStyle = '#58ff48'; c.lineWidth = 2;
      c.setLineDash([4, 3]);
      c.beginPath(); c.arc(x, y - 2, 22 + Math.sin(G.time * 10) * 3, 0, Math.PI * 2); c.stroke();
      c.fillStyle = 'rgba(88,255,72,0.12)';
      c.beginPath(); c.arc(x, y - 2, 65, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    if (e.shieldFlash > 0) {
      c.save();
      c.globalAlpha = Math.min(1, e.shieldFlash * 4.5);
      c.strokeStyle = '#64f4ff'; c.lineWidth = 2.2;
      c.fillStyle = 'rgba(88, 224, 255, 0.18)';
      c.beginPath(); c.arc(x, y, e.def.r + 5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    }
    if (e.isHallucination) {
      c.save();
      c.fillStyle = 'rgba(64, 168, 255, 0.24)';
      c.strokeStyle = '#58b8ff'; c.lineWidth = 1.4;
      c.beginPath(); c.arc(x, y, e.def.r + 3, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    }
    if (e.lockdownTimer > 0) {
      c.save();
      c.strokeStyle = '#48d8ff'; c.lineWidth = 2; c.setLineDash([4, 2]);
      c.strokeRect(x - e.def.r - 3, y - e.def.r - 3, (e.def.r + 3) * 2, (e.def.r + 3) * 2);
      c.restore();
    }
    if (e.blinded) {
      c.save();
      c.strokeStyle = '#ff7838'; c.lineWidth = 1.6;
      c.beginPath(); c.arc(x, y - e.def.r - 10, 4, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
    if (e.ensnareTimer > 0) {
      c.save();
      c.strokeStyle = '#58ff68'; c.lineWidth = 1.8; c.setLineDash([3, 3]);
      c.beginPath(); c.arc(x, y, e.def.r + 4, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
    if (e.parasited) {
      c.save();
      c.fillStyle = '#d868ff'; c.beginPath(); c.arc(x, y - e.def.r - 12, 3.2, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    if (e.type === 'battery' && e.batteryTargetId) {
      const bt = getEntity(e.batteryTargetId);
      if (bt && bt.hp > 0) {
        c.save();
        c.strokeStyle = '#64f4ff'; c.lineWidth = 2.4; c.globalAlpha = 0.85;
        c.beginPath(); c.moveTo(x, y - 10); c.lineTo(bt.x - G.camX, bt.y - G.camY - 4); c.stroke();
        c.restore();
      }
    }
    if (e.type === 'medic' && e.healTargetId) {
      const pt = getEntity(e.healTargetId);
      if (pt && pt.hp > 0) {
        c.save();
        c.strokeStyle = '#58ff98'; c.lineWidth = 2; c.globalAlpha = 0.78;
        c.beginPath(); c.moveTo(x, y - 4); c.lineTo(pt.x - G.camX, pt.y - G.camY - 4); c.stroke();
        c.restore();
      }
    }
    if (e.matrixTimer > 0) {
      c.save();
      c.fillStyle = 'rgba(88, 255, 152, 0.16)';
      c.strokeStyle = '#58ff98'; c.lineWidth = 2.2;
      c.beginPath(); c.arc(x, y - 2, e.def.r + 7, 0, Math.PI * 2); c.fill(); c.stroke();
      const ma = G.time * 5.2;
      c.strokeStyle = '#c8ffe0'; c.lineWidth = 1.6;
      c.beginPath(); c.arc(x, y - 2, e.def.r + 10, ma, ma + 1.2); c.stroke();
      c.beginPath(); c.arc(x, y - 2, e.def.r + 10, ma + Math.PI, ma + Math.PI + 1.2); c.stroke();
      c.restore();
    }
    if (e.stimTimer > 0) {
      c.strokeStyle = 'rgba(255, 80, 40, 0.78)'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(x, y + 4, e.def.r + 5, (e.def.r + 5) * 0.6, 0, 0, Math.PI * 2); c.stroke();
    }

    const isAir = e.def.flying || e.lifted;
    const hoverOff = e.lifted ? -28 + Math.sin(G.time * 4 + e.id) * 3 : (e.def.flying ? Math.sin(G.time * 5 + e.id) * 3.5 : 0);
    c.fillStyle = isAir ? 'rgba(0,0,0,0.32)' : 'rgba(0,0,0,0.42)';
    const shY = isAir ? y + 34 : y + (e.def.isBuilding ? e.def.h * 0.24 : 6);
    c.beginPath(); c.ellipse(x + (isAir ? 14 : 3), shY, e.def.r * 0.96, e.def.r * 0.56, 0, 0, Math.PI * 2); c.fill();
    if (isAir && selected) {
      c.save(); c.strokeStyle = 'rgba(120, 248, 120, 0.45)'; c.setLineDash([2, 3]); c.lineWidth = 1;
      c.beginPath(); c.moveTo(x, y + hoverOff); c.lineTo(x + 14, shY); c.stroke();
      c.setLineDash([]); c.fillStyle = '#78ff78'; c.beginPath(); c.arc(x + 14, shY, 2, 0, Math.PI * 2); c.fill();
      c.restore();
    }

    // Lifted Terran Building Landing Footprint Preview (Green=Clear, Red=Blocked)
    if (e.lifted && selected) {
      const canLand = canPlaceBuilding(e.type, e.x, e.y);
      c.save();
      c.strokeStyle = canLand ? 'rgba(88, 255, 112, 0.78)' : 'rgba(255, 68, 68, 0.82)';
      c.fillStyle = canLand ? 'rgba(48, 200, 80, 0.14)' : 'rgba(200, 48, 48, 0.16)';
      c.lineWidth = 1.5; c.setLineDash([4, 3]);
      c.fillRect(Math.floor(x - e.def.w / 2), Math.floor(y - e.def.h / 2 + 12), e.def.w, e.def.h);
      c.strokeRect(Math.floor(x - e.def.w / 2), Math.floor(y - e.def.h / 2 + 12), e.def.w, e.def.h);
      c.restore();
    }
    // Lifted Terran Building Thruster Flames!
    if (e.lifted) {
      const fl = 8 + Math.sin(G.time * 32) * 4;
      c.fillStyle = 'rgba(255, 140, 30, 0.85)';
      c.fillRect(x - 24, y + hoverOff + 22, 10, fl); c.fillRect(x + 14, y + hoverOff + 22, 10, fl);
      c.fillStyle = '#fff4a0';
      c.fillRect(x - 22, y + hoverOff + 22, 6, fl * 0.6); c.fillRect(x + 16, y + hoverOff + 22, 6, fl * 0.6);
    }
    // Air Engine Ion Trail (Battlecruiser / Carrier)
    if (e.type === 'templar' && e.state !== 'idle' && Math.random() < 0.22) {
      G.particles.push({ x: x + (Math.random() - 0.5) * 8, y: y + 4, vx: 0, vy: -10, life: 0.24, maxLife: 0.24, color: 'rgba(110,248,255,0.65)', size: 2.2 });
    }
    if ((e.cloakTimer > 0 || e.def.permCloak) && e.state !== 'idle' && Math.random() < 0.18) {
      G.particles.push({ x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 8, vx: 0, vy: -8, life: 0.22, maxLife: 0.22, color: 'rgba(136,236,255,0.55)', size: 2 });
    }
    if (e.type === 'vulture' && e.state !== 'idle' && Math.random() < 0.26) {
      G.particles.push({ x: x - Math.cos(e.angle) * 12, y: y + 4, vx: -Math.cos(e.angle) * 10, vy: 2, life: 0.18, maxLife: 0.18, color: '#68e8ff', size: 2.2 });
    } else if (e.type === 'dropship' && Math.random() < 0.28) {
      G.particles.push({ x: x - Math.cos(e.angle) * 16, y: y + hoverOff + (Math.random() - 0.5) * 6, vx: -Math.cos(e.angle) * 16, vy: -Math.sin(e.angle) * 16, life: 0.22, maxLife: 0.22, color: '#ffae48', size: 2.5 });
    } else if (e.type === 'mutalisk' && e.state !== 'idle' && Math.random() < 0.22) {
      G.particles.push({ x: x - Math.cos(e.angle) * 12, y: y + hoverOff + 2, vx: -Math.cos(e.angle) * 12, vy: 6, life: 0.24, maxLife: 0.24, color: '#b858ff', size: 2.5 });
    }
    if ((e.type === 'battlecruiser' || e.type === 'carrier') && Math.random() < 0.35) {
      G.particles.push({ x: x - Math.cos(e.angle) * 26, y: y + hoverOff + (Math.random()-0.5)*10, vx: -Math.cos(e.angle)*20, vy: -Math.sin(e.angle)*20, life: 0.28, maxLife: 0.28, color: '#60f4ff', size: 3 });
    }
    if (e.type === 'battlecruiser' && ((selected && G.cmdMode === 'yamato') || e.recoil > 0.45)) {
      const yx = x + Math.cos(e.angle) * 24, yy = y + hoverOff + Math.sin(e.angle) * 16;
      const yr = 6 + Math.sin(G.time * 18) * 2;
      c.save(); c.fillStyle = 'rgba(255, 168, 40, 0.72)'; c.beginPath(); c.arc(yx, yy, yr + 3, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff8a8'; c.beginPath(); c.arc(yx, yy, yr * 0.55, 0, Math.PI * 2); c.fill(); c.restore();
    }
    // Orbiting Protoss Carrier Interceptors (+ live laser volleys when Carrier fires!)
    if (e.type === 'carrier') {
      const cTgt = e.recoil > 0.25 && e.targetId ? getEntity(e.targetId) : null;
      if (e.recoil > 0.45) {
        c.save(); c.strokeStyle = 'rgba(255, 224, 88, 0.72)'; c.lineWidth = 1.6;
        c.beginPath(); c.ellipse(x, y + hoverOff, 18, 10, 0, 0, Math.PI * 2); c.stroke(); c.restore();
      }
      const icCnt = Math.max(0, Math.min(8, e.interceptors || 0));
      for (let k = 0; k < icCnt; k++) {
        const ang = G.time * (2.6 + k * 0.25) + k * 1.57;
        const ix = x + Math.cos(ang) * (34 + (k % 2) * 8);
        const iy = y + hoverOff + Math.sin(ang) * (22 + (k % 2) * 6);
        if (cTgt && cTgt.hp > 0) {
          c.save(); c.strokeStyle = k % 2 === 0 ? 'rgba(96,248,255,0.85)' : 'rgba(255,228,88,0.85)'; c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(ix, iy); c.lineTo(cTgt.x, cTgt.y); c.stroke(); c.restore();
        }
        c.fillStyle = '#ffe058'; c.fillRect(Math.floor(ix) - 3, Math.floor(iy) - 2, 6, 4);
        c.fillStyle = '#58f4ff'; c.fillRect(Math.floor(ix) - 1, Math.floor(iy) - 1, 2, 2);
      }
    }
    if (e.team === TEAM_PLAYER && e.def.worker && e.state === 'idle' && Math.floor(G.time * 2.5) % 2 === 0) {
      c.save(); c.fillStyle = '#ffe050'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
      c.fillText('待', x, y - e.def.r - 16); c.restore();
    }
    // Protoss Probe Photon Mining Beam & Zerg Drone Bio-Harvest Spark!
    if ((e.type === 'probe' || e.type === 'drone') && e.state === 'gather') {
      const tgt = getResource(e.resId);
      if (tgt && dist(e.x, e.y, tgt.x, tgt.y) < tgt.r + 34 && Math.random() < 0.65) {
        c.save();
        c.strokeStyle = e.type === 'probe' ? 'rgba(88, 244, 255, 0.85)' : 'rgba(136, 255, 88, 0.78)';
        c.lineWidth = e.type === 'probe' ? 2 : 1.5;
        c.beginPath(); c.moveTo(x + Math.cos(e.angle) * 9, y - 2); c.lineTo(tgt.x + (Math.random() - 0.5) * 8, tgt.y + (Math.random() - 0.5) * 6); c.stroke();
        c.restore();
      }
    }
    // SCV Electric Plasma Welding Arc Beam!
    if (e.type === 'scv' && (e.state === 'gather' || e.state === 'build' || e.state === 'repair')) {
      const tgt = e.state === 'gather' ? getResource(e.resId) : getEntity(e.state === 'build' ? e.buildTargetId : e.targetId);
      if (tgt && dist(e.x, e.y, tgt.x, tgt.y) < (tgt.def ? tgt.def.r : tgt.r) + 36) {
        c.strokeStyle = Math.random() > 0.4 ? '#80f8ff' : '#ffffff'; c.lineWidth = 2;
        if (e.state === 'repair') {
          c.save(); c.fillStyle = '#78f4ff'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
          c.fillText('🔧维修', tgt.x, tgt.y - (tgt.def ? tgt.def.r : 16) - 6); c.restore();
        }
        if ((e.state === 'repair' || e.state === 'build') && Math.random() < 0.35) {
          G.particles.push({ x: tgt.x + (Math.random() - 0.5) * 16, y: tgt.y + (Math.random() - 0.5) * 12, vx: (Math.random() - 0.5) * 38, vy: -18 - Math.random() * 22, life: 0.22, maxLife: 0.22, color: Math.random() > 0.4 ? '#ffe058' : '#78f4ff', size: 2.2 });
        }
        c.beginPath(); c.moveTo(x + Math.cos(e.angle)*10, y - 2); c.lineTo(tgt.x + (Math.random()-0.5)*6, tgt.y + (Math.random()-0.5)*6); c.stroke();
      }
    }
    // Burrowed Zerg Dirt Mound!
    if (e.burrowed) {
      const br = 1 + Math.sin(G.time * 4 + e.id) * 0.08;
      c.fillStyle = '#3a2a1c'; c.beginPath(); c.ellipse(x, y + 3, 15 * br, 8.5 * br, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5c4630'; c.beginPath(); c.ellipse(x - 2, y + 1, 9.5 * br, 5 * br, 0, 0, Math.PI * 2); c.fill();
      if (e.type === 'lurker') {
        c.strokeStyle = 'rgba(216, 72, 160, 0.78)'; c.lineWidth = 1.4;
        c.beginPath(); c.ellipse(x, y + 3, 16 * br, 9 * br, 0, 0, Math.PI * 2); c.stroke();
      }
      if (e.type === 'lurker') {
        const lFire = e.recoil > 0.45 ? 2 : (e.recoil > 0.08 ? 1 : 0);
        if (lFire > 0) {
          const lt = e.targetId ? getEntity(e.targetId) : null;
          const lAng = (lt && lt.hp > 0) ? Math.atan2(lt.y - y, lt.x - x) : (e.renderAngle !== undefined ? e.renderAngle : (e.angle || 0));
          const spCount = lFire === 2 ? 3 : 2;
          c.save(); c.fillStyle = lFire === 2 ? '#e8b890' : '#a86858'; c.strokeStyle = lFire === 2 ? '#fff0d0' : '#ff98c8'; c.lineWidth = lFire === 2 ? 1.8 : 1.2;
          for (let k = 1; k <= spCount; k++) {
            const distK = (lt && lt.hp > 0) ? (dist(x, y, lt.x, lt.y) * (k / 3)) : (k * 16 + 4);
            const sx = x + Math.cos(lAng) * distK, sy = y + Math.sin(lAng) * distK;
            const h = lFire === 2 ? 13 : 7;
            c.beginPath(); c.moveTo(sx - 4, sy + 3); c.lineTo(sx, sy + 3 - h); c.lineTo(sx + 4, sy + 3); c.closePath(); c.fill(); c.stroke();
          }
          c.restore();
        }
      }
      return;
    }
    if (e.team === TEAM_PLAYER && !e.def.isBuilding && e.maxShield > 0 && e.shield < e.maxShield && e.shieldDelay <= 0) {
      const bat = G.entities.find(b => b.team === TEAM_PLAYER && (b.type === 'pylon' || b.type === 'nexus') && !b.underConstruction && b.hp > 0 && dist(e.x, e.y, b.x, b.y) <= 185);
      if (bat) {
        c.save(); c.strokeStyle = 'rgba(88, 244, 255, 0.52)'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(bat.x, bat.y - 10); c.lineTo(x, y - 4); c.stroke(); c.restore();
      }
    }
    if (e.healTargetId) {
      const pt = getEntity(e.healTargetId);
      if (pt) {
        c.save();
        c.strokeStyle = 'rgba(96, 255, 176, 0.55)'; c.lineWidth = 5;
        c.beginPath(); c.moveTo(x, y - 6); c.lineTo(pt.x, pt.y - 6); c.stroke();
        c.strokeStyle = '#e8fff4'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(x, y - 6); c.lineTo(pt.x, pt.y - 6); c.stroke();
        // v258 Medic traveling nano-heal pulse nodes along beam
        for (let hi = 0; hi < 2; hi++) {
          const ht = ((G.time || 0) * 2.4 + hi * 0.5) % 1;
          const hx = x + (pt.x - x) * ht, hy = (y - 6) + ((pt.y - 6) - (y - 6)) * ht;
          c.fillStyle = '#a8ffd8'; c.beginPath(); c.arc(hx, hy, 2.8, 0, Math.PI * 2); c.fill();
        }
        const pyOff = Math.sin(G.time * 12) * 3;
        c.fillStyle = '#78ff98'; c.font = 'bold 11px monospace'; c.textAlign = 'center';
        c.fillText('+', pt.x, pt.y - pt.def.r - 6 + pyOff);
        c.strokeStyle = 'rgba(110, 255, 160, 0.55)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(pt.x, pt.y + 4, pt.def.r + 3, (pt.def.r + 3) * 0.58, 0, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
    }

    if (e.def.isBuilding) {
      if (e.underConstruction && e.def.protoss) {
        c.save();
        const wr = e.def.r * (0.65 + 0.35 * (e.buildProgress || 0));
        c.strokeStyle = '#68f4ff'; c.lineWidth = 1.6;
        c.fillStyle = 'rgba(72, 228, 255, 0.16)';
        c.beginPath(); c.arc(x, y, wr, 0, Math.PI * 2); c.fill(); c.stroke();
        c.setLineDash([4, 3]);
        c.beginPath(); c.arc(x, y, wr + 5, G.time * 3, G.time * 3 + Math.PI * 1.4); c.stroke();
        c.restore();
      }
      if (e.underConstruction) {
        const w = e.def.w, h = e.def.h, bp = clamp(e.buildProgress || 0, 0, 1);
        const stage = bp < 0.34 ? 0 : (bp < 0.67 ? 1 : 2); // 3 discrete construction stages
        if (e.def.protoss) {
          // 3-Stage Protoss Warp-In: Diamond Energy Matrix -> Holographic Scanlines -> Solid Materialization
          const warpPulse = 0.65 + 0.35 * Math.sin(G.time * 7 + e.id);
          c.save();
          c.strokeStyle = `rgba(88, 244, 255, ${warpPulse.toFixed(2)})`; c.lineWidth = 2;
          c.beginPath(); c.ellipse(x, y + 6, e.def.r * 1.15, e.def.r * 0.72, 0, 0, Math.PI * 2); c.stroke();
          c.fillStyle = `rgba(72, 236, 255, ${(0.18 + (1 - bp) * 0.22).toFixed(2)})`;
          c.beginPath(); c.ellipse(x, y + 6, e.def.r * 1.1, e.def.r * 0.68, 0, 0, Math.PI * 2); c.fill();
          if (stage < 2) {
            c.strokeStyle = 'rgba(140, 252, 255, 0.55)'; c.lineWidth = 1.2;
            const dR = e.def.r * (0.65 + bp * 0.45);
            c.beginPath(); c.moveTo(x, y - dR * 0.8); c.lineTo(x + dR, y); c.lineTo(x, y + dR * 0.8); c.lineTo(x - dR, y); c.closePath(); c.stroke();
          }
          c.globalAlpha = 0.28 + bp * 0.72;
          const bspr = ART_IMG[e.type] || SPRITES[e.type];
          if (bspr) c.drawImage(bspr, x - bspr.width / 2, y - bspr.height / 2 - 4);
          if (stage >= 1) {
            c.globalAlpha = (1 - bp) * 0.7; c.fillStyle = '#a8fcff';
            const scanY = y - h / 2 + ((G.time * 65 + e.id * 19) % Math.max(12, h));
            c.fillRect(x - w / 2 + 4, scanY, w - 8, 2);
          }
          c.restore();
        } else if (e.def.zerg) {
          // 3-Stage Zerg Mutation: Breathing Organic Sac -> Pulsing Bio-Veins -> Chitin Emergence
          const pulse = Math.sin(G.time * 6 + e.id) * 3;
          c.save();
          c.fillStyle = '#361428';
          c.beginPath(); c.ellipse(x, y + 4, e.def.r * (0.82 + bp * 0.16) + pulse, e.def.r * (0.64 + bp * 0.12) + pulse * 0.6, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = stage === 2 ? '#983868' : '#7c3456';
          c.beginPath(); c.ellipse(x, y, e.def.r * (0.66 + bp * 0.16) + pulse * 0.6, e.def.r * (0.50 + bp * 0.12) + pulse * 0.4, 0, 0, Math.PI * 2); c.fill();
          if (stage >= 1) {
            c.strokeStyle = 'rgba(220, 96, 168, 0.75)'; c.lineWidth = 1.4;
            c.beginPath(); c.moveTo(x - e.def.r * 0.45, y - 4); c.quadraticCurveTo(x, y - 14 + pulse, x + e.def.r * 0.45, y + 4); c.stroke();
          }
          c.strokeStyle = '#68ff78'; c.lineWidth = 2;
          c.beginPath(); c.arc(x, y, e.def.r * 0.65, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * bp); c.stroke();
          c.restore();
        } else {
          // 3-Stage Terran Construction: Steel Foundation Grid -> Cross-Braced Scaffolding -> Rising Hull + Welding Seam
          c.save();
          c.fillStyle = '#202832'; c.fillRect(x - w / 2, y - h / 2, w, h);
          c.strokeStyle = '#d8b038'; c.lineWidth = 1.8; c.strokeRect(x - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4);
          // Steel scaffolding lattice
          c.strokeStyle = stage === 0 ? 'rgba(180, 198, 214, 0.55)' : 'rgba(216, 176, 56, 0.42)'; c.lineWidth = 1;
          c.beginPath();
          c.moveTo(x - w / 2 + 4, y - h / 2 + 4); c.lineTo(x + w / 2 - 4, y + h / 2 - 4);
          c.moveTo(x + w / 2 - 4, y - h / 2 + 4); c.lineTo(x - w / 2 + 4, y + h / 2 - 4);
          if (stage >= 1) { c.moveTo(x, y - h / 2 + 4); c.lineTo(x, y + h / 2 - 4); c.moveTo(x - w / 2 + 4, y); c.lineTo(x + w / 2 - 4, y); }
          c.stroke();
          const fh = Math.floor(h * bp);
          c.save(); c.beginPath(); c.rect(x - w / 2, y + h / 2 - fh, w, fh); c.clip();
          const bspr = ART_IMG[e.type] || SPRITES[e.type];
          if (bspr) c.drawImage(bspr, x - bspr.width / 2, y - bspr.height / 2 - 4);
          c.restore();
          if (stage >= 1 && hasActiveBuilder(e)) {
            const seamY = y + h / 2 - fh;
            c.fillStyle = (Math.floor(G.time * 12) % 2 === 0) ? '#ffe878' : '#78f4ff';
            c.fillRect(x - w / 2 + 4, seamY - 1, w - 8, 2);
          }
          c.restore();
        }
      } else {
        const _ba = resolveBuildingAnimationState(e);
        if (_ba.hasSpriteSheet) {
          const bSheet = _ba.sheet;
          c.save();
          c.translate(Math.floor(x), Math.floor(y + hoverOff - 4));
          if (_ba.mirrored) c.scale(-1, 1);
          c.drawImage(bSheet.img, _ba.frameIdx * bSheet.fw, _ba.rowIdx * bSheet.fh, bSheet.fw, bSheet.fh, _ba.drawX, _ba.drawY, _ba.dw, _ba.dh);
          if (bSheet.maskImg && typeof getTeamColorMaskCanvas === 'function') {
            const tcColor = e.team === TEAM_PLAYER ? (e.def.protoss ? '#48d8ff' : (e.def.zerg ? '#d858ff' : '#3898ff')) : '#ff4040';
            const tcCvs = getTeamColorMaskCanvas(bSheet.maskImg, _ba.frameIdx * bSheet.fw, _ba.rowIdx * bSheet.fh, bSheet.fw, bSheet.fh, tcColor);
            if (tcCvs) c.drawImage(tcCvs, _ba.drawX, _ba.drawY, _ba.dw, _ba.dh);
          }
          c.restore();
        } else {
          const spr = ART_IMG[e.type] || SPRITES[e.type];
          if (spr) c.drawImage(spr, Math.floor(x - spr.width / 2), Math.floor(y + hoverOff - spr.height / 2 - 4));
        }
        if (e.type === 'cc') {
          const rx = x + Math.cos(G.time * 2.2) * 10, ry = y - 16 + Math.sin(G.time * 2.2) * 5;
          c.strokeStyle = '#70f4ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 12); c.lineTo(rx, ry); c.stroke();
        }
      }
    } else {
      const artKey = (e.type === 'tank' && e.sieged) ? 'tank_siege' : e.type === 'darktemplar' ? 'zealot' : e.type === 'dropship' ? 'battlecruiser' : e.type;
      const art = ART_IMG[artKey];
      const _ua = resolveUnitAnimationState(e);
      const { animState, sheet, sheetBundle, hasSpriteSheet, hasMultiFrameSheet, effAng, dir8, facingNorth, flip, moving, stride, fireFrame } = _ua;
      const bob = (moving && !e.def.flying && !hasSpriteSheet) ? Math.abs(stride) * -3.0 : 0;
      const sheetDirection = { rowIdx: _ua.rowIdx, mirrored: _ua.mirrored, direction32: _ua.direction32 };
      if (art || sheet) {
        c.save();
        if (e.cloakTimer > 0 || e.def.permCloak) c.globalAlpha = 0.42;
        const rkScale = hasSpriteSheet ? 0 : (fireFrame === 2 ? 4.8 : (fireFrame === 1 ? 2.2 : 0));
        const rkX = rkScale > 0 ? -Math.cos(effAng) * rkScale : 0;
        const rkY = rkScale > 0 ? -Math.sin(effAng) * rkScale : 0;
        const dirOffY = hasSpriteSheet ? 0 : (facingNorth ? -1.5 : (dir8 === 1 || dir8 === 2 || dir8 === 3 ? 1.0 : 0));
        c.translate(Math.floor(x + rkX), Math.floor(y + bob + hoverOff + rkY + dirOffY - 4));
        if (moving && !e.def.flying && !hasSpriteSheet) {
          c.rotate(stride * 0.075);
          const sq = 1 + Math.abs(stride) * 0.045;
          c.scale(sq, 1 / sq);
        } else if (fireFrame === 2 && !e.def.flying && !hasSpriteSheet) {
          c.scale(1.06, 0.95);
        }
        if (e.type === 'dropship' && !sheet) c.scale(0.68, 0.68);
        if (e.def.zerg && !sheet) { const br = 1 + Math.sin(G.time * 5 + e.id) * 0.035; c.scale(br, 1 / br); }
        if (sheet ? sheetDirection.mirrored : flip) c.scale(-1, 1);
        if (hasSpriteSheet) {
          const fIdx = _ua.frameIdx;
          const rowIdx = sheetDirection.rowIdx;
          c.drawImage(sheet.img, fIdx * sheet.fw, rowIdx * sheet.fh, sheet.fw, sheet.fh, _ua.drawX, _ua.drawY, _ua.dw, _ua.dh);
          if (sheet.maskImg && typeof getTeamColorMaskCanvas === 'function') {
            const tcColor = e.team === TEAM_PLAYER ? (e.def.protoss ? '#48d8ff' : (e.def.zerg ? '#d858ff' : '#3898ff')) : '#ff4040';
            const tcCvs = getTeamColorMaskCanvas(sheet.maskImg, fIdx * sheet.fw, rowIdx * sheet.fh, sheet.fw, sheet.fh, tcColor);
            if (tcCvs) c.drawImage(tcCvs, _ua.drawX, _ua.drawY, _ua.dw, _ua.dh);
          }
        } else {
          c.drawImage(art, Math.floor(-art.width / 2), Math.floor(-art.height / 2));
        }
        c.restore();
        if (e.def.worker && e.cargoAmt > 0) {
          const cx = x + Math.cos(e.angle) * 14, cy = y + Math.sin(e.angle) * 10;
          c.fillStyle = e.cargoType === 'mineral' ? (e.cargoAmt >= 12 ? '#ffe048' : '#64f0ff') : '#58ff68';
          c.fillRect(cx - 4, cy - 4, 8, 8);
          c.fillStyle = '#ffffff'; c.fillRect(cx - 2, cy - 2, 3, 3);
        }
      } else if (e.type === 'observer') {
        c.save();
        c.globalAlpha = 0.45;
        const oy = y + hoverOff - 4;
        c.fillStyle = '#c89b3c'; c.beginPath(); c.ellipse(x, oy, 12, 8, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#68f4ff'; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = '#58f4ff'; c.beginPath(); c.arc(x + (flip ? -3 : 3), oy - 1, 3.2, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'darkarchon') {
        c.save();
        const pulse = 1 + Math.sin(G.time * 7 + e.id) * 0.1;
        c.fillStyle = 'rgba(220, 28, 88, 0.32)';
        c.beginPath(); c.arc(x, y - 2, 18 * pulse, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#5a0c24';
        c.beginPath(); c.arc(x, y - 2, 11, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#ff4888'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#ff98b8'; c.beginPath(); c.arc(x, y - 2, 4, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'battery') {
        c.save();
        c.fillStyle = '#a8842c';
        c.beginPath(); c.ellipse(x, y + 6, 26, 15, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#e8c458'; c.lineWidth = 1.6; c.stroke();
        const powered = isBuildingPowered(e);
        c.fillStyle = powered ? '#58f4ff' : '#4a5568';
        c.fillRect(x - 12, y - 12, 8, 16); c.fillRect(x + 4, y - 12, 8, 16);
        if (powered) {
          c.strokeStyle = '#b8faff'; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(x - 8, y - 12); c.lineTo(x + 8, y - 12); c.stroke();
        }
        c.restore();
      } else if (e.type === 'scout') {
        c.save();
        const sy = y + hoverOff - 6;
        c.fillStyle = '#c89b3c';
        c.beginPath();
        c.moveTo(x + (flip ? -17 : 17), sy);
        c.lineTo(x + (flip ? 12 : -12), sy - 13);
        c.lineTo(x + (flip ? 6 : -6), sy - 4);
        c.lineTo(x + (flip ? 12 : -12), sy + 13);
        c.closePath(); c.fill();
        c.strokeStyle = '#68f4ff'; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = '#58f4ff';
        c.beginPath(); c.arc(x + (flip ? 10 : -10), sy - 6, 2.5, 0, Math.PI * 2); c.arc(x + (flip ? 10 : -10), sy + 6, 2.5, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'shuttle') {
        c.save();
        const sy = y + hoverOff - 6;
        c.fillStyle = '#c89b3c';
        c.beginPath(); c.ellipse(x, sy, 17, 10, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#68f4ff'; c.lineWidth = 1.6; c.stroke();
        c.fillStyle = '#48c8f8';
        c.beginPath(); c.ellipse(x + (flip ? -6 : 6), sy - 1, 5, 3, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'corsair') {
        c.save();
        const cy = y + hoverOff - 6;
        c.fillStyle = '#c89b3c';
        c.beginPath();
        c.moveTo(x + (flip ? -15 : 15), cy);
        c.lineTo(x + (flip ? 11 : -11), cy - 11);
        c.lineTo(x + (flip ? 5 : -5), cy);
        c.lineTo(x + (flip ? 11 : -11), cy + 11);
        c.closePath(); c.fill();
        c.strokeStyle = '#a878ff'; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = '#68f4ff'; c.beginPath(); c.arc(x, cy, 3.2, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'reaver') {
        c.save();
        c.fillStyle = '#b88a2e';
        c.beginPath(); c.ellipse(x, y + 2, 18, 12, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#f0cc68'; c.lineWidth = 1.8; c.stroke();
        c.fillStyle = '#385878';
        c.beginPath(); c.ellipse(x + (flip ? -5 : 5), y - 2, 9, 6, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#68f4ff'; c.beginPath(); c.arc(x + (flip ? -9 : 9), y - 2, 3, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'arbiter') {
        c.save();
        const ay = y + hoverOff - 6;
        c.fillStyle = '#c89b3c';
        c.beginPath();
        c.moveTo(x + (flip ? -22 : 22), ay);
        c.lineTo(x + (flip ? 14 : -14), ay - 15);
        c.lineTo(x + (flip ? 6 : -6), ay);
        c.lineTo(x + (flip ? 14 : -14), ay + 15);
        c.closePath();
        c.fill();
        c.strokeStyle = '#68f4ff'; c.lineWidth = 1.6; c.stroke();
        c.fillStyle = '#58f4ff'; c.beginPath(); c.arc(x, ay, 5.5, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'defiler') {
        c.save();
        c.fillStyle = '#4a1c34';
        c.beginPath(); c.ellipse(x, y, 14, 10, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#b45882'; c.lineWidth = 1.5; c.stroke();
        // Scorpion tail & venom sac
        c.strokeStyle = '#7a2c54'; c.lineWidth = 3.2;
        c.beginPath(); c.moveTo(x - (flip ? -6 : 6), y - 2); c.quadraticCurveTo(x - (flip ? -16 : 16), y - 16, x - (flip ? -4 : 4), y - 18); c.stroke();
        c.fillStyle = '#68ff48'; c.beginPath(); c.arc(x - (flip ? -4 : 4), y - 18, 3.5, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'goliath') {
        c.save();
        c.fillStyle = '#4c5866';
        c.fillRect(x - 8, y + 2, 5, 9); c.fillRect(x + 3, y + 2, 5, 9);
        c.fillStyle = e.team === TEAM_PLAYER ? '#5088c8' : '#b84040';
        c.fillRect(x - 9, y - 9, 18, 13);
        c.strokeStyle = '#9aa8b8'; c.lineWidth = 1.4; c.strokeRect(x - 9, y - 9, 18, 13);
        c.fillStyle = '#d8a838';
        c.fillRect(x - 12, y - 11, 5, 6); c.fillRect(x + 7, y - 11, 5, 6);
        c.restore();
      } else if (e.type === 'valkyrie') {
        c.save();
        const vy = y + hoverOff - 6;
        c.fillStyle = e.team === TEAM_PLAYER ? '#487cb8' : '#b23a3a';
        c.fillRect(x - 16, vy - 11, 32, 7);
        c.fillRect(x - 16, vy + 4, 32, 7);
        c.fillStyle = '#8fa0b2';
        c.fillRect(x - 9, vy - 6, 18, 12);
        c.fillStyle = '#e0b040';
        c.fillRect(x - 5, vy - 13, 10, 4); c.fillRect(x - 5, vy + 9, 10, 4);
        c.strokeStyle = '#d4e2f0'; c.lineWidth = 1.2; c.strokeRect(x - 9, vy - 6, 18, 12);
        c.restore();
      } else if (e.type === 'guardian') {
        c.save();
        const gy = y + hoverOff - 6;
        c.fillStyle = '#5a1e44';
        c.beginPath(); c.ellipse(x, gy, 18, 13, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#c85892'; c.lineWidth = 1.8; c.stroke();
        c.fillStyle = '#f08830';
        c.beginPath(); c.arc(x - (flip ? -6 : 6), gy + 2, 5.5, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#9c3664'; c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(x - 16, gy - 8); c.lineTo(x - 22, gy + 6); c.moveTo(x + 16, gy - 8); c.lineTo(x + 22, gy + 6); c.stroke();
        c.restore();
      } else if (e.type === 'devourer') {
        c.save();
        const dy = y + hoverOff - 6;
        c.fillStyle = '#3c1e4a';
        c.beginPath(); c.ellipse(x, dy, 17, 12, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#68ff58'; c.lineWidth = 1.8; c.stroke();
        c.fillStyle = '#58d848';
        c.beginPath(); c.arc(x + (flip ? -5 : 5), dy - 2, 5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#b8ff78';
        c.beginPath(); c.arc(x + (flip ? -6 : 6), dy - 3, 2, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'queen') {
        c.save();
        const qy = y + hoverOff - 6;
        const wing = Math.sin(G.time * 14 + e.id) * 6;
        c.fillStyle = '#5a1e46';
        c.beginPath(); c.ellipse(x, qy + 4, 13, 8, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#c85892'; c.lineWidth = 1.6; c.stroke();
        c.strokeStyle = '#9c3664'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(x - 16, qy - 4 + wing); c.lineTo(x, qy - 2); c.lineTo(x + 16, qy - 4 + wing); c.stroke();
        c.fillStyle = '#58ff68'; c.beginPath(); c.arc(x + (flip ? -6 : 6), qy - 3, 2.5, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'infested') {
        c.save();
        c.fillStyle = '#3d4c34';
        c.beginPath(); c.arc(x, y - 1, 9, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#78ff48'; c.lineWidth = 1.6; c.stroke();
        c.fillStyle = '#a83878'; c.beginPath(); c.arc(x + (flip ? -3 : 3), y - 4, 4, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#b8ff58'; c.beginPath(); c.arc(x - (flip ? -3 : 3), y + 2, 3, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'broodling') {
        c.save();
        c.fillStyle = '#5a2444';
        c.beginPath(); c.ellipse(x, y + 1, 7, 4.5, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#d868a8'; c.lineWidth = 1.2; c.stroke();
        c.fillStyle = '#78ff58'; c.beginPath(); c.arc(x + (flip ? -3 : 3), y, 1.8, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'scourge') {
        c.save();
        const sy = y + hoverOff - 6;
        const wing = Math.sin(G.time * 24 + e.id) * 5;
        c.strokeStyle = '#9c3664'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(x - 10, sy + wing); c.lineTo(x, sy); c.lineTo(x + 10, sy + wing); c.stroke();
        c.fillStyle = '#d44838'; c.beginPath(); c.arc(x, sy, 5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffe058'; c.beginPath(); c.arc(x, sy + 1, 2.2, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'wraith') {
        c.save();
        if (e.cloakTimer > 0) c.globalAlpha = 0.42;
        const wy = y + hoverOff - 6;
        c.fillStyle = e.team === TEAM_PLAYER ? '#4f86c6' : '#b83c3c';
        c.beginPath();
        c.moveTo(x + (flip ? -16 : 16), wy);
        c.lineTo(x + (flip ? 11 : -11), wy - 11);
        c.lineTo(x + (flip ? 7 : -7), wy);
        c.lineTo(x + (flip ? 11 : -11), wy + 11);
        c.closePath(); c.fill();
        c.strokeStyle = '#c8d6e5'; c.lineWidth = 1.4; c.stroke();
        c.fillStyle = '#68f4ff'; c.beginPath(); c.arc(x + (flip ? -5 : 5), wy, 2.8, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'vessel') {
        c.save();
        const vy = y + hoverOff - 6;
        c.fillStyle = '#586472'; c.beginPath(); c.arc(x, vy, 17, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#9aa8b8'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#38424d'; c.beginPath(); c.arc(x, vy, 10, 0, Math.PI * 2); c.fill();
        const sa = G.time * 3.2 + e.id;
        c.strokeStyle = '#68f4ff'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x, vy); c.lineTo(x + Math.cos(sa) * 14, vy + Math.sin(sa) * 10); c.stroke();
        c.fillStyle = '#58f4ff'; c.beginPath(); c.arc(x, vy, 3.5, 0, Math.PI * 2); c.fill();
        c.restore();
      } else {
        const bank = UNIT_SPRITES[e.type];
        if (bank) {
          const frames = bank[flip ? 'L' : 'R'];
          const spr = frames[moving ? Math.floor(e.walkPhase * 0.7) % frames.length : 0];
          c.drawImage(spr, Math.floor(x - spr.width / 2), Math.floor(y - spr.height / 2 - 2));
        }
      }
      // Representative Unit 4-Frame Walk Footsteps & 2-Frame Attack Overlays (Marine / Zealot / Zergling, v255)
      if (e.type === 'marine' || e.type === 'zealot' || e.type === 'zergling') {
        const walkFrame = moving ? (Math.floor((e.walkPhase || 0) * 2.0) % 4) : 0;
        c.save();
        if (moving && (walkFrame === 0 || walkFrame === 2)) {
          const footOff = walkFrame === 0 ? -4 : 4;
          c.fillStyle = e.type === 'zergling' ? 'rgba(130, 88, 60, 0.55)' : 'rgba(180, 170, 145, 0.45)';
          c.fillRect(Math.floor(x + footOff - 2), Math.floor(y + 7), 4, 2);
        }
        if (e.type === 'zealot') {
          const bx = x + Math.cos(effAng) * 11, by = y + Math.sin(effAng) * 9 - 2;
          c.strokeStyle = fireFrame > 0 ? '#a8fcff' : 'rgba(88, 244, 255, 0.72)';
          c.lineWidth = fireFrame > 0 ? 2.4 : 1.4;
          if (fireFrame > 0) {
            const arcR = fireFrame === 2 ? 15 : 11;
            c.beginPath(); c.arc(bx, by, arcR, effAng - 0.9, effAng + 0.9); c.stroke();
            c.beginPath(); c.arc(bx, by, arcR - 4, effAng - 0.7, effAng + 0.7); c.stroke();
          } else {
            c.beginPath(); c.moveTo(bx - 3, by - 2); c.lineTo(bx + Math.cos(effAng) * 5, by + Math.sin(effAng) * 5); c.stroke();
          }
        } else if (e.type === 'marine' && fireFrame > 0) {
          const gx = x + Math.cos(effAng) * 14, gy = y + Math.sin(effAng) * 11 - 3;
          c.fillStyle = fireFrame === 2 ? '#ffffff' : '#ffe878';
          c.beginPath(); c.arc(gx, gy, fireFrame === 2 ? 4.5 : 2.8, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#ffd858';
          c.fillRect(Math.floor(x - Math.sin(effAng) * 6), Math.floor(y - 6 - fireFrame * 2), 2, 2);
        } else if (e.type === 'zergling' && fireFrame > 0) {
          const zx = x + Math.cos(effAng) * 11, zy = y + Math.sin(effAng) * 9 - 2;
          c.strokeStyle = fireFrame === 2 ? '#ff9868' : '#d84878'; c.lineWidth = 1.8;
          c.beginPath(); c.moveTo(zx - 5, zy - 4); c.lineTo(zx + 5, zy + 4); c.moveTo(zx - 4, zy + 4); c.lineTo(zx + 5, zy - 3); c.stroke();
        }
        c.restore();
      }
      // v256 Iconic Unit Animations: SCV Fusion Cutter Arc, Siege Tank Rotating Turret + Recoil, Dragoon 4-Leg Gait & Orb
      if (e.type === 'scv' && (e.state === 'build' || e.state === 'repair' || (e.state === 'gather' && (e.gatherTimer || 0) > 0.1))) {
        const txW = x + Math.cos(effAng) * 16, tyW = y + Math.sin(effAng) * 13 - 2;
        c.save();
        c.strokeStyle = (Math.floor((G.time || 0) * 18) % 2 === 0) ? '#88f8ff' : '#ffe878';
        c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(x + Math.cos(effAng) * 7, y + Math.sin(effAng) * 5 - 2); c.lineTo(txW, tyW); c.stroke();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(txW, tyW, 2.6 + (Math.floor((G.time || 0) * 20) % 2), 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (e.type === 'tank') {
        const tAng = e.turretAngle !== undefined ? e.turretAngle : effAng;
        const tRk = fireFrame === 2 ? 5.5 : (fireFrame === 1 ? 2.5 : 0);
        const bx0 = x - Math.cos(tAng) * tRk, by0 = y - 6 - Math.sin(tAng) * tRk;
        const bLen = e.sieged ? 22 : 15;
        const bx1 = bx0 + Math.cos(tAng) * bLen, by1 = by0 + Math.sin(tAng) * bLen;
        c.save();
        c.strokeStyle = '#24303c'; c.lineWidth = e.sieged ? 5.5 : 4;
        c.beginPath(); c.moveTo(bx0, by0); c.lineTo(bx1, by1); c.stroke();
        c.strokeStyle = '#9ab4c8'; c.lineWidth = e.sieged ? 2.6 : 2;
        c.beginPath(); c.moveTo(bx0, by0); c.lineTo(bx1, by1); c.stroke();
        if (fireFrame > 0) {
          c.fillStyle = fireFrame === 2 ? '#ffffff' : '#ff9830';
          c.beginPath(); c.arc(bx1, by1, e.sieged ? 6.5 : 4.2, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      } else if (e.type === 'dragoon') {
        const dPhase = moving ? Math.sin((e.walkPhase || 0) * 2.6) : 0;
        c.save();
        c.strokeStyle = '#58c8e8'; c.lineWidth = 1.6;
        for (let li = 0; li < 4; li++) {
          const side = li < 2 ? -1 : 1;
          const pair = li % 2 === 0 ? 1 : -1;
          const lx = x + side * (10 + pair * 3), ly = y + 4 + pair * 4 + (moving ? dPhase * pair * 3.2 : 0);
          c.beginPath(); c.moveTo(x + side * 5, y); c.lineTo(lx, ly); c.stroke();
        }
        if (fireFrame > 0) {
          const orbR = fireFrame === 2 ? 5.2 : 3.2;
          c.fillStyle = 'rgba(88, 244, 255, 0.85)'; c.beginPath(); c.arc(x, y - 9, orbR, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y - 9, orbR * 0.45, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      } else if (e.type === 'firebat' && fireFrame > 0) {
        // v257 Firebat 2-frame Perdition Flamethrower fan cone
        const fLen = fireFrame === 2 ? 28 : 19;
        c.save();
        c.fillStyle = fireFrame === 2 ? 'rgba(255, 168, 32, 0.78)' : 'rgba(255, 96, 24, 0.62)';
        c.beginPath(); c.moveTo(x + Math.cos(effAng) * 8, y + Math.sin(effAng) * 6 - 2);
        c.arc(x + Math.cos(effAng) * 8, y + Math.sin(effAng) * 6 - 2, fLen, effAng - 0.36, effAng + 0.36);
        c.closePath(); c.fill();
        c.fillStyle = 'rgba(255, 244, 160, 0.85)';
        c.beginPath(); c.moveTo(x + Math.cos(effAng) * 8, y + Math.sin(effAng) * 6 - 2);
        c.arc(x + Math.cos(effAng) * 8, y + Math.sin(effAng) * 6 - 2, fLen * 0.55, effAng - 0.2, effAng + 0.2);
        c.closePath(); c.fill();
        c.restore();
      } else if (e.type === 'hydralisk' && fireFrame > 0) {
        // v257 Hydralisk 2-frame toxic needle-spine launch burst
        const hLen = fireFrame === 2 ? 18 : 12;
        c.save(); c.strokeStyle = fireFrame === 2 ? '#b8ff78' : '#68d848'; c.lineWidth = 1.8;
        for (const dAng of [-0.22, 0, 0.22]) {
          const a = effAng + dAng;
          c.beginPath();
          c.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 6 - 3);
          c.lineTo(x + Math.cos(a) * (8 + hLen), y + Math.sin(a) * (6 + hLen) - 3);
          c.stroke();
        }
        c.restore();
      } else if (e.type === 'archon') {
        // v257 Archon continuous orbiting Psi lightning shield arcs
        const tA = (G.time || 0) * 4.5 + e.id;
        const aRad = (e.def.r || 18) + (fireFrame > 0 ? 7 : 3);
        c.save(); c.strokeStyle = fireFrame > 0 ? '#ffffff' : 'rgba(110, 244, 255, 0.78)'; c.lineWidth = fireFrame > 0 ? 2.2 : 1.4;
        for (let k = 0; k < 3; k++) {
          const ang0 = tA + k * (Math.PI * 2 / 3);
          c.beginPath(); c.arc(x, y - 3, aRad, ang0, ang0 + 0.75); c.stroke();
        }
        c.restore();
      } else if (e.type === 'darktemplar') {
        // v258 Dark Templar 8-dir cloaked shimmer & 2-frame Warp Blade crescent slash
        const dx = x + Math.cos(effAng) * 12, dy = y + Math.sin(effAng) * 9 - 2;
        c.save();
        c.strokeStyle = fireFrame > 0 ? '#68ffd8' : 'rgba(72, 236, 184, 0.55)';
        c.lineWidth = fireFrame === 2 ? 2.6 : (fireFrame === 1 ? 1.8 : 1.2);
        if (fireFrame > 0) {
          const sr = fireFrame === 2 ? 17 : 12;
          c.beginPath(); c.arc(dx, dy, sr, effAng - 1.05, effAng + 1.05); c.stroke();
          if (fireFrame === 2) {
            c.strokeStyle = '#d8fff4'; c.lineWidth = 1.4;
            c.beginPath(); c.arc(dx, dy, sr - 5, effAng - 0.8, effAng + 0.8); c.stroke();
          }
        } else {
          c.beginPath(); c.moveTo(dx - 3, dy - 2); c.lineTo(dx + Math.cos(effAng) * 6, dy + Math.sin(effAng) * 5); c.stroke();
        }
        c.restore();
      } else if (e.type === 'medic') {
        // v258 Medic 4-frame footsteps & directional nano-emitter stance
        const walkFrame = moving ? (Math.floor((e.walkPhase || 0) * 2.0) % 4) : 0;
        c.save();
        if (moving && (walkFrame === 0 || walkFrame === 2)) {
          const footOff = walkFrame === 0 ? -3 : 3;
          c.fillStyle = 'rgba(180, 210, 225, 0.48)';
          c.fillRect(Math.floor(x + footOff - 2), Math.floor(y + 7), 4, 2);
        }
        if (e.healTargetId) {
          const ex = x + Math.cos(effAng) * 10, ey = y + Math.sin(effAng) * 8 - 3;
          c.fillStyle = (Math.floor((G.time || 0) * 16) % 2 === 0) ? '#ffffff' : '#78ff98';
          c.beginPath(); c.arc(ex, ey, 3.2, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      } else if (e.type === 'mutalisk') {
        // v258 Mutalisk 8-dir 4-phase organic wing-flap & 2-frame Glaive Wurm acid-spit burst
        const wingBeat = Math.sin((G.time || 0) * 11 + e.id);
        const wSpan = 13 + wingBeat * 4;
        const wLift = -4 + wingBeat * 5;
        const perp = effAng + Math.PI / 2;
        c.save();
        c.strokeStyle = 'rgba(186, 118, 224, 0.82)'; c.lineWidth = 2.0;
        c.beginPath();
        c.moveTo(x, y + hoverOff - 4);
        c.lineTo(x + Math.cos(perp) * wSpan, y + hoverOff + wLift);
        c.moveTo(x, y + hoverOff - 4);
        c.lineTo(x - Math.cos(perp) * wSpan, y + hoverOff + wLift);
        c.stroke();
        if (fireFrame > 0) {
          const sx = x + Math.cos(effAng) * 13, sy = y + hoverOff + Math.sin(effAng) * 10 - 3;
          c.fillStyle = fireFrame === 2 ? 'rgba(196, 255, 88, 0.88)' : 'rgba(116, 218, 64, 0.65)';
          c.beginPath(); c.arc(sx, sy, fireFrame === 2 ? 5.2 : 3.2, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      } else if (e.type === 'battlecruiser') {
        // v259 Battlecruiser 8-dir engine thruster + Yamato Cannon charge orb & directional beam
        const bx = x + Math.cos(effAng) * 20, by = y + hoverOff + Math.sin(effAng) * 15 - 2;
        const tx = x - Math.cos(effAng) * 18, ty = y + hoverOff - Math.sin(effAng) * 13 - 2;
        const yActive = (e.yamatoBeamTimer || 0) > 0;
        c.save();
        c.fillStyle = 'rgba(110, 210, 255, 0.65)';
        c.beginPath(); c.arc(tx, ty, 3.2 + Math.sin((G.time || 0) * 14 + e.id) * 0.9, 0, Math.PI * 2); c.fill();
        if (yActive) {
          const yLen = 46;
          c.fillStyle = 'rgba(255, 178, 48, 0.86)';
          c.beginPath(); c.arc(bx, by, 7.5, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#ffffff';
          c.beginPath(); c.arc(bx, by, 3.8, 0, Math.PI * 2); c.fill();
          c.strokeStyle = 'rgba(255, 196, 64, 0.85)'; c.lineWidth = 4.2;
          c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(effAng) * yLen, by + Math.sin(effAng) * yLen * 0.8); c.stroke();
          c.strokeStyle = '#fff8d0'; c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(effAng) * yLen, by + Math.sin(effAng) * yLen * 0.8); c.stroke();
        } else if (fireFrame > 0) {
          c.fillStyle = fireFrame === 2 ? '#ffe478' : '#ff8830';
          c.beginPath(); c.arc(bx, by, fireFrame === 2 ? 4.8 : 2.8, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      } else if (e.type === 'carrier') {
        // v259 Carrier orbiting/launching Interceptor bay trails
        const iCount = Math.min(4, Math.max(0, e.interceptors || 0));
        const launching = fireFrame > 0 || e.state === 'attack';
        const orbR = launching ? 36 : 24;
        c.save();
        for (let ii = 0; ii < iCount; ii++) {
          const ia = (G.time || 0) * (launching ? 4.2 : 2.1) + ii * (Math.PI * 2 / Math.max(1, iCount)) + e.id;
          const ix = x + Math.cos(ia) * orbR, iy = y + hoverOff + Math.sin(ia) * orbR * 0.62 - 4;
          const tailA = ia - 0.35;
          const itx = x + Math.cos(tailA) * orbR, ity = y + hoverOff + Math.sin(tailA) * orbR * 0.62 - 4;
          c.strokeStyle = launching ? 'rgba(110, 244, 255, 0.82)' : 'rgba(248, 208, 96, 0.58)';
          c.lineWidth = launching ? 1.8 : 1.2;
          c.beginPath(); c.moveTo(itx, ity); c.lineTo(ix, iy); c.stroke();
          c.fillStyle = '#ffe478';
          c.beginPath(); c.arc(ix, iy, 2.2, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      } else if (e.type === 'ultralisk') {
        // v259 Ultralisk heavy footsteps + 2-frame twin Kaiser Blades cleave arcs
        const walkFrame = moving ? (Math.floor((e.walkPhase || 0) * 2.0) % 4) : 0;
        const ux = x + Math.cos(effAng) * 14, uy = y + Math.sin(effAng) * 11 - 2;
        c.save();
        if (moving && (walkFrame === 0 || walkFrame === 2)) {
          const footOff = walkFrame === 0 ? -6 : 6;
          c.fillStyle = 'rgba(140, 102, 74, 0.58)';
          c.fillRect(Math.floor(x + footOff - 3), Math.floor(y + 11), 6, 3);
        }
        if (fireFrame > 0) {
          const ur = fireFrame === 2 ? 24 : 17;
          c.strokeStyle = fireFrame === 2 ? '#fff0c8' : '#e89868'; c.lineWidth = fireFrame === 2 ? 3.0 : 2.0;
          c.beginPath(); c.arc(ux, uy, ur, effAng - 1.15, effAng + 1.15); c.stroke();
          if (fireFrame === 2) {
            c.strokeStyle = 'rgba(255, 104, 88, 0.78)'; c.lineWidth = 1.8;
            c.beginPath(); c.arc(ux, uy, ur - 5, effAng - 0.9, effAng + 0.9); c.stroke();
          }
        } else {
          const perp = effAng + Math.PI / 2;
          c.strokeStyle = '#e8d4a8'; c.lineWidth = 2.0;
          c.beginPath();
          c.moveTo(ux + Math.cos(perp) * 6, uy + Math.sin(perp) * 5);
          c.lineTo(ux + Math.cos(effAng) * 8 + Math.cos(perp) * 4, uy + Math.sin(effAng) * 6 + Math.sin(perp) * 3);
          c.moveTo(ux - Math.cos(perp) * 6, uy - Math.sin(perp) * 5);
          c.lineTo(ux + Math.cos(effAng) * 8 - Math.cos(perp) * 4, uy + Math.sin(effAng) * 6 - Math.sin(perp) * 3);
          c.stroke();
        }
        c.restore();
      } else if (e.type === 'vulture') {
        // v260 Vulture 8-dir hover thruster wake, 2-frame grenade flash & Spider Mine deploy pulse
        const vx = x - Math.cos(effAng) * 12, vy = y - Math.sin(effAng) * 9 + 2;
        c.save();
        if (moving) {
          c.strokeStyle = 'rgba(120, 220, 255, 0.72)'; c.lineWidth = 2.0;
          c.beginPath(); c.moveTo(vx, vy); c.lineTo(vx - Math.cos(effAng) * 10, vy - Math.sin(effAng) * 8); c.stroke();
          c.fillStyle = 'rgba(185, 165, 130, 0.45)';
          c.beginPath(); c.arc(vx - Math.cos(effAng) * 8, vy - Math.sin(effAng) * 6 + 2, 2.8, 0, Math.PI * 2); c.fill();
        }
        if ((e.mineDeployTimer || 0) > 0) {
          const mr = 8 + (0.55 - e.mineDeployTimer) * 22;
          c.strokeStyle = '#ffd858'; c.lineWidth = 1.8;
          c.beginPath(); c.arc(x, y + 4, mr, 0, Math.PI * 2); c.stroke();
        }
        if (fireFrame > 0) {
          const gx = x + Math.cos(effAng) * 13, gy = y + Math.sin(effAng) * 10 - 2;
          c.fillStyle = fireFrame === 2 ? '#fff4a0' : '#ff9038';
          c.beginPath(); c.arc(gx, gy, fireFrame === 2 ? 4.4 : 2.6, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      } else if (e.type === 'templar') {
        // v260 High Templar floating ghost after-images & Psionic Storm charge aura
        const stormCharging = (e.stormCd || 0) > 11.2 || fireFrame > 0;
        c.save();
        if (moving) {
          for (let gi = 1; gi <= 2; gi++) {
            const gx = x - Math.cos(effAng) * gi * 7, gy = y - Math.sin(effAng) * gi * 5 - 3;
            c.fillStyle = gi === 1 ? 'rgba(88, 224, 255, 0.34)' : 'rgba(88, 224, 255, 0.18)';
            c.beginPath(); c.arc(gx, gy, 7 - gi, 0, Math.PI * 2); c.fill();
          }
        }
        if (stormCharging) {
          const tS = (G.time || 0) * 6 + e.id;
          c.strokeStyle = '#a8fcff'; c.lineWidth = 1.8;
          c.beginPath(); c.arc(x, y - 4, 15, 0, Math.PI * 2); c.stroke();
          for (let k = 0; k < 4; k++) {
            const ka = tS + k * (Math.PI / 2);
            c.beginPath(); c.moveTo(x + Math.cos(ka) * 16, y - 4 + Math.sin(ka) * 13); c.lineTo(x + Math.cos(ka) * 7, y - 4 + Math.sin(ka) * 5); c.stroke();
          }
        }
        c.restore();
      } else if (e.type === 'lurker') {
        // v260 Lurker burrowed dirt mound & 2-frame 3-spine subterranean piercing burst
        c.save();
        if (e.burrowed) {
          c.fillStyle = 'rgba(110, 74, 52, 0.72)';
          c.beginPath(); c.ellipse(x, y + 4, 14, 8, 0, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#c888d8'; c.lineWidth = 1.5;
          c.beginPath(); c.arc(x, y + 2, 7, Math.PI, 0); c.stroke();
        }
        if (fireFrame > 0) {
          const spCount = fireFrame === 2 ? 3 : 2;
          c.strokeStyle = fireFrame === 2 ? '#f4e0b8' : '#b88868'; c.lineWidth = fireFrame === 2 ? 2.4 : 1.6;
          for (let si = 1; si <= spCount; si++) {
            const dist = si * 14 + 2;
            const sx = x + Math.cos(effAng) * dist, sy = y + Math.sin(effAng) * dist * 0.8 + 2;
            const sh = fireFrame === 2 ? 12 : 7;
            c.beginPath(); c.moveTo(sx - 3, sy); c.lineTo(sx, sy - sh); c.lineTo(sx + 3, sy); c.stroke();
          }
        }
        c.restore();
      } else if (e.type === 'ghost') {
        // v261 Ghost cloaking shimmer pulse & 2-frame C-10 sniper laser sightline
        c.save();
        if ((e.cloakTimer || 0) > 0) {
          const pulse = 1 + Math.sin((G.time || 0) * 10 + e.id) * 0.12;
          c.strokeStyle = 'rgba(110, 244, 255, 0.58)'; c.lineWidth = 1.4;
          c.beginPath(); c.arc(x, y - 2, 13 * pulse, 0, Math.PI * 2); c.stroke();
        }
        if (fireFrame > 0) {
          const gx0 = x + Math.cos(effAng) * 10, gy0 = y + Math.sin(effAng) * 8 - 3;
          const gLen = fireFrame === 2 ? 34 : 18;
          c.strokeStyle = fireFrame === 2 ? 'rgba(255, 68, 68, 0.88)' : 'rgba(255, 140, 88, 0.55)';
          c.lineWidth = fireFrame === 2 ? 1.8 : 1.1;
          c.beginPath(); c.moveTo(gx0, gy0); c.lineTo(gx0 + Math.cos(effAng) * gLen, gy0 + Math.sin(effAng) * gLen * 0.8); c.stroke();
          c.fillStyle = '#fff0a0'; c.beginPath(); c.arc(gx0, gy0, fireFrame === 2 ? 3.2 : 1.8, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      } else if (e.type === 'vessel') {
        // v261 Science Vessel continuous rotating radar dish & bio-scanner aura
        const rAng = (G.time || 0) * 3.8 + e.id;
        c.save();
        c.strokeStyle = 'rgba(110, 244, 255, 0.78)'; c.lineWidth = 1.6;
        c.beginPath(); c.arc(x, y + hoverOff - 4, 14, rAng, rAng + 1.15); c.stroke();
        c.beginPath(); c.moveTo(x, y + hoverOff - 4); c.lineTo(x + Math.cos(rAng) * 13, y + hoverOff - 4 + Math.sin(rAng) * 10); c.stroke();
        if ((e.empCd || 0) > 10 || (e.irradiateTimer || 0) > 0 || fireFrame > 0) {
          c.strokeStyle = 'rgba(120, 255, 130, 0.72)'; c.lineWidth = 1.5;
          c.beginPath(); c.arc(x, y + hoverOff - 4, 20, 0, Math.PI * 2); c.stroke();
        }
        c.restore();
      } else if (e.type === 'arbiter') {
        // v261 Arbiter continuous rotating golden-cyan Cloaking Field aura & 2-frame Phase Disruptor
        const aAng = (G.time || 0) * 2.2 + e.id;
        c.save();
        c.strokeStyle = 'rgba(248, 214, 108, 0.52)'; c.lineWidth = 1.4;
        c.setLineDash([5, 4]);
        c.beginPath(); c.arc(x, y + hoverOff - 2, 42, aAng, aAng + Math.PI * 1.6); c.stroke();
        c.setLineDash([]);
        if (fireFrame > 0) {
          const ax = x + Math.cos(effAng) * 16, ay = y + hoverOff + Math.sin(effAng) * 12 - 3;
          c.fillStyle = fireFrame === 2 ? '#a8fcff' : '#58c8ff';
          c.beginPath(); c.arc(ax, ay, fireFrame === 2 ? 4.8 : 2.8, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      } else if (e.type === 'wraith') {
        // v262 Wraith twin afterburner glow, cloak shimmer & 2-frame twin burst lasers
        const perp = effAng + Math.PI / 2;
        c.save();
        c.fillStyle = 'rgba(110, 210, 255, 0.72)';
        for (const sgn of [-1, 1]) {
          const ex = x - Math.cos(effAng) * 12 + Math.cos(perp) * 4 * sgn;
          const ey = y + hoverOff - Math.sin(effAng) * 9 + Math.sin(perp) * 3 * sgn - 2;
          c.beginPath(); c.arc(ex, ey, 2.2, 0, Math.PI * 2); c.fill();
        }
        if ((e.cloakTimer || 0) > 0) {
          c.strokeStyle = 'rgba(110, 244, 255, 0.56)'; c.lineWidth = 1.4;
          c.beginPath(); c.arc(x, y + hoverOff - 2, 16, 0, Math.PI * 2); c.stroke();
        }
        if (fireFrame > 0) {
          const lLen = fireFrame === 2 ? 24 : 13;
          c.strokeStyle = fireFrame === 2 ? '#ff6848' : '#ffb868'; c.lineWidth = fireFrame === 2 ? 2.0 : 1.2;
          for (const sgn of [-1, 1]) {
            const lx0 = x + Math.cos(effAng) * 10 + Math.cos(perp) * 5 * sgn;
            const ly0 = y + hoverOff + Math.sin(effAng) * 8 + Math.sin(perp) * 4 * sgn - 2;
            c.beginPath(); c.moveTo(lx0, ly0); c.lineTo(lx0 + Math.cos(effAng) * lLen, ly0 + Math.sin(effAng) * lLen * 0.8); c.stroke();
          }
        }
        c.restore();
      } else if (e.type === 'corsair') {
        // v262 Corsair twin ion thrusters & 2-frame Disruption Web / Neutron Flare orb
        c.save();
        c.fillStyle = 'rgba(168, 128, 255, 0.65)';
        c.beginPath(); c.arc(x - Math.cos(effAng) * 11, y + hoverOff - Math.sin(effAng) * 8 - 2, 2.5, 0, Math.PI * 2); c.fill();
        if (fireFrame > 0) {
          const cx = x + Math.cos(effAng) * 14, cy = y + hoverOff + Math.sin(effAng) * 11 - 2;
          c.fillStyle = fireFrame === 2 ? 'rgba(136, 244, 255, 0.85)' : 'rgba(176, 118, 255, 0.65)';
          c.beginPath(); c.arc(cx, cy, fireFrame === 2 ? 5.8 : 3.4, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#d8a8ff'; c.lineWidth = 1.4;
          c.beginPath(); c.arc(cx, cy, fireFrame === 2 ? 9.5 : 6.0, 0, Math.PI * 2); c.stroke();
        }
        c.restore();
      } else if (e.type === 'reaver') {
        // v262 Reaver caterpillar tread dust & 2-frame Scarab launch plasma wake
        const walkFrame = moving ? (Math.floor((e.walkPhase || 0) * 2.0) % 4) : 0;
        c.save();
        if (moving && (walkFrame === 0 || walkFrame === 2)) {
          c.fillStyle = 'rgba(190, 170, 130, 0.5)';
          c.fillRect(Math.floor(x - 6 + (walkFrame === 0 ? -2 : 2)), Math.floor(y + 10), 12, 3);
        }
        if (fireFrame > 0) {
          const rx = x + Math.cos(effAng) * 14, ry = y + Math.sin(effAng) * 10 - 2;
          const sLen = fireFrame === 2 ? 26 : 15;
          c.strokeStyle = fireFrame === 2 ? '#ffe478' : '#78f4ff'; c.lineWidth = fireFrame === 2 ? 2.8 : 1.6;
          c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + Math.cos(effAng) * sLen, ry + Math.sin(effAng) * sLen * 0.8); c.stroke();
          c.fillStyle = '#ffffff'; c.beginPath(); c.arc(rx, ry, fireFrame === 2 ? 4.5 : 2.5, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      } else if (e.type === 'defiler') {
        // v262 Defiler Dark Swarm / Plague cast bio-cloud ring
        const castActive = (e.swarmCd || 0) > 10 || (e.plagueCd || 0) > 10 || fireFrame > 0;
        c.save();
        if (castActive) {
          const isPlague = (e.plagueCd || 0) > 10;
          const dAng = (G.time || 0) * 5.2 + e.id;
          c.strokeStyle = isPlague ? 'rgba(128, 255, 88, 0.82)' : 'rgba(255, 136, 48, 0.82)'; c.lineWidth = 2.0;
          for (let k = 0; k < 3; k++) {
            const a0 = dAng + k * (Math.PI * 2 / 3);
            c.beginPath(); c.arc(x, y - 2, 16, a0, a0 + 0.9); c.stroke();
          }
        }
        c.restore();
      } else if (e.type === 'goliath') {
        // v263 Goliath 4-frame mech footsteps, twin Autocannon flash & shoulder Hellfire AA exhaust
        const walkFrame = moving ? (Math.floor((e.walkPhase || 0) * 2.0) % 4) : 0;
        const perp = effAng + Math.PI / 2;
        c.save();
        if (moving && (walkFrame === 0 || walkFrame === 2)) {
          c.fillStyle = 'rgba(175, 160, 130, 0.52)';
          c.fillRect(Math.floor(x + (walkFrame === 0 ? -5 : 5) - 2), Math.floor(y + 9), 5, 3);
        }
        if (fireFrame > 0) {
          c.fillStyle = fireFrame === 2 ? '#fff4a0' : '#ff9838';
          for (const sgn of [-1, 1]) {
            const gx = x + Math.cos(effAng) * 14 + Math.cos(perp) * 5 * sgn;
            const gy = y + Math.sin(effAng) * 11 + Math.sin(perp) * 4 * sgn - 2;
            c.beginPath(); c.arc(gx, gy, fireFrame === 2 ? 3.4 : 2.0, 0, Math.PI * 2); c.fill();
          }
          if (fireFrame === 2) {
            c.strokeStyle = 'rgba(255, 224, 140, 0.85)'; c.lineWidth = 1.6;
            for (const sgn of [-1, 1]) {
              const mx = x + Math.cos(perp) * 7 * sgn, my = y - 7 + Math.sin(perp) * 4 * sgn;
              c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + Math.cos(effAng) * 14, my + Math.sin(effAng) * 10 - 5); c.stroke();
            }
          }
        }
        c.restore();
      } else if (e.type === 'valkyrie') {
        // v263 Valkyrie twin thrusters & 2-frame Halo Rocket salvo fan
        const perp = effAng + Math.PI / 2;
        c.save();
        c.fillStyle = 'rgba(255, 184, 88, 0.72)';
        c.beginPath(); c.arc(x - Math.cos(effAng) * 12, y + hoverOff - Math.sin(effAng) * 9 - 2, 2.5, 0, Math.PI * 2); c.fill();
        if (fireFrame > 0) {
          const spreads = fireFrame === 2 ? [-0.36, -0.12, 0.12, 0.36] : [-0.22, 0.22];
          const rLen = fireFrame === 2 ? 22 : 13;
          c.strokeStyle = fireFrame === 2 ? '#ffe078' : '#ff8848'; c.lineWidth = fireFrame === 2 ? 2.0 : 1.3;
          for (const da of spreads) {
            const a = effAng + da;
            const sx = x + Math.cos(a) * 9, sy = y + hoverOff + Math.sin(a) * 7 - 2;
            c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * rLen, sy + Math.sin(a) * rLen * 0.8); c.stroke();
          }
        }
        c.restore();
      } else if (e.type === 'scout') {
        // v263 Scout cyan ion thrusters & 2-frame dual Antimatter Missile wakes
        const perp = effAng + Math.PI / 2;
        c.save();
        c.fillStyle = 'rgba(88, 244, 255, 0.75)';
        c.beginPath(); c.arc(x - Math.cos(effAng) * 11, y + hoverOff - Math.sin(effAng) * 8 - 2, 2.4, 0, Math.PI * 2); c.fill();
        if (fireFrame > 0) {
          const mLen = fireFrame === 2 ? 22 : 12;
          c.strokeStyle = fireFrame === 2 ? '#78f8ff' : '#ffd868'; c.lineWidth = fireFrame === 2 ? 2.0 : 1.2;
          for (const sgn of [-1, 1]) {
            const sx = x + Math.cos(effAng) * 10 + Math.cos(perp) * 5 * sgn;
            const sy = y + hoverOff + Math.sin(effAng) * 8 + Math.sin(perp) * 4 * sgn - 2;
            c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(effAng) * mLen, sy + Math.sin(effAng) * mLen * 0.8); c.stroke();
          }
        }
        c.restore();
      } else if (e.type === 'overlord') {
        // v263 Overlord periodic concentric detector pulse wave
        const wave = ((G.time || 0) * 1.3 + (e.id % 5) * 0.2) % 1;
        c.save();
        c.strokeStyle = `rgba(96, 244, 255, ${(0.55 * (1 - wave)).toFixed(2)})`; c.lineWidth = 1.4;
        c.beginPath(); c.arc(x, y + hoverOff - 3, 12 + wave * 20, 0, Math.PI * 2); c.stroke();
        c.restore();
      } else if (e.type === 'probe') {
        // v264 Probe mining cyan particle beam & Protoss Warp-In build gesture pulse
        c.save();
        if (e.state === 'gather' && (e.gatherTimer || 0) > 0.1) {
          const px = x + Math.cos(effAng) * 16, py = y + Math.sin(effAng) * 12 - 2;
          c.strokeStyle = '#68f4ff'; c.lineWidth = 1.8;
          c.beginPath(); c.moveTo(x + Math.cos(effAng) * 7, y + Math.sin(effAng) * 5 - 2); c.lineTo(px, py); c.stroke();
          c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px, py, 2.5, 0, Math.PI * 2); c.fill();
        } else if (e.state === 'build') {
          const wr = 11 + Math.sin((G.time || 0) * 10 + e.id) * 3;
          c.strokeStyle = '#78f8ff'; c.lineWidth = 1.6;
          c.beginPath(); c.arc(x, y - 2, wr, 0, Math.PI * 2); c.stroke();
        }
        c.restore();
      } else if (e.type === 'drone') {
        // v264 Drone mining emerald-acid mandible spark & splash
        if (e.state === 'gather' && (e.gatherTimer || 0) > 0.1) {
          const dx = x + Math.cos(effAng) * 15, dy = y + Math.sin(effAng) * 11 - 2;
          c.save();
          c.strokeStyle = (Math.floor((G.time || 0) * 16) % 2 === 0) ? '#98ff68' : '#58d848'; c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(x + Math.cos(effAng) * 6, y + Math.sin(effAng) * 4 - 2); c.lineTo(dx, dy); c.stroke();
          c.fillStyle = '#c8ff88'; c.beginPath(); c.arc(dx, dy, 2.4, 0, Math.PI * 2); c.fill();
          c.restore();
        }
      } else if (e.type === 'dropship') {
        // v264 Dropship twin hover thrusters & cargo-bay unload hatch flash
        const perp = effAng + Math.PI / 2;
        c.save();
        c.fillStyle = 'rgba(110, 210, 255, 0.72)';
        for (const sgn of [-1, 1]) {
          const tx = x - Math.cos(effAng) * 12 + Math.cos(perp) * 5 * sgn;
          const ty = y + hoverOff - Math.sin(effAng) * 9 + Math.sin(perp) * 4 * sgn - 1;
          c.beginPath(); c.arc(tx, ty, 2.3, 0, Math.PI * 2); c.fill();
        }
        if ((e.unloadFlash || 0) > 0) {
          c.strokeStyle = '#ffe478'; c.lineWidth = 2.0;
          c.beginPath(); c.ellipse(x, y + 6, 15, 8, 0, 0, Math.PI * 2); c.stroke();
          c.fillStyle = 'rgba(255, 224, 120, 0.32)'; c.fill();
        }
        c.restore();
      } else if (e.type === 'observer') {
        // v264 Observer subtle rotating cloaked sensor lens sweep
        const oAng = (G.time || 0) * 3.4 + e.id;
        c.save();
        c.strokeStyle = 'rgba(104, 244, 255, 0.58)'; c.lineWidth = 1.3;
        c.beginPath(); c.arc(x, y + hoverOff - 3, 14, oAng, oAng + 1.1); c.stroke();
        c.fillStyle = '#a8fcff'; c.beginPath(); c.arc(x + Math.cos(oAng) * 4, y + hoverOff - 3 + Math.sin(oAng) * 3, 1.8, 0, Math.PI * 2); c.fill();
        c.restore();
      }
      if ((e.matrixTimer || 0) > 0) {
        // v261 Universal Defensive Matrix hexagonal shield ring
        const mr = (e.def.r || 14) + 5;
        c.save(); c.strokeStyle = 'rgba(104, 255, 216, 0.85)'; c.lineWidth = 1.8;
        c.beginPath();
        for (let hi = 0; hi < 6; hi++) {
          const ha = hi * (Math.PI / 3) + (G.time || 0) * 1.4;
          const hx = x + Math.cos(ha) * mr, hy = y - 2 + Math.sin(ha) * mr * 0.78;
          if (hi === 0) c.moveTo(hx, hy); else c.lineTo(hx, hy);
        }
        c.closePath(); c.stroke(); c.restore();
      }
      if ((e.irradiateTimer || 0) > 0) {
        // v261 Universal Irradiate toxic green radiation pulse ring
        c.save(); c.strokeStyle = 'rgba(136, 255, 88, 0.82)'; c.lineWidth = 1.8;
        c.beginPath(); c.arc(x, y - 2, (e.def.r || 14) + 4 + Math.sin((G.time || 0) * 12) * 2, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
      if ((e.hitFlash || 0) > 0) {
        // v260 Universal 2-frame unit hit-flash impact rim
        c.save();
        c.strokeStyle = e.hitFlash > 0.07 ? '#ffffff' : 'rgba(255, 88, 72, 0.88)';
        c.lineWidth = e.hitFlash > 0.07 ? 2.4 : 1.6;
        c.beginPath(); c.arc(x, y - 2, (e.def.r || 12) + 3, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
    }

    if (e.def.transportCap && e.cargo && e.cargo.length > 0) {
      const cap = e.def.transportCap, pw = cap * 7 + 1;
      const px = Math.floor(x - pw / 2), py = Math.floor(y + hoverOff - e.def.r - 12);
      c.fillStyle = 'rgba(4,12,10,0.85)'; c.fillRect(px - 1, py - 1, pw + 2, 6);
      for (let ci = 0; ci < cap; ci++) {
        c.fillStyle = ci < e.cargo.length ? '#58ff98' : '#1b3828';
        c.fillRect(px + ci * 7 + 1, py, 5, 4);
      }
    }
    if (e.type === 'refinery' && !e.underConstruction && Math.random() < 0.14) {
      G.particles.push({ x: x + (Math.random() - 0.5) * 10, y: y - 16, vx: (Math.random() - 0.5) * 6, vy: -22 - Math.random() * 12, life: 0.5, maxLife: 0.5, color: '#58ff88', size: 3 });
    }
    if (e.def.isBuilding && !e.underConstruction && e.team === TEAM_PLAYER && e.queue && e.queue.length > 0) {
      // v267 Overhead building training queue pips (up to 5 slots)
      const qn = Math.min(5, e.queue.length);
      const qx0 = Math.floor(x - (qn * 6) / 2), qy0 = Math.floor(y - e.def.r - 16);
      c.save();
      for (let qi = 0; qi < qn; qi++) {
        c.fillStyle = qi === 0 ? '#68f4ff' : '#f8c848';
        c.fillRect(qx0 + qi * 6, qy0, 4, 4);
      }
      c.restore();
    }
    if (e.type === 'cc' && !e.underConstruction && e.team === TEAM_PLAYER) {
      c.save(); c.fillStyle = G.scanCd <= 0 ? '#58f4ff' : '#f8a838';
      c.beginPath(); c.arc(x + 14, y - 16, 3, 0, Math.PI * 2); c.fill(); c.restore();
    }
    if (e.type === 'nexus' && !e.underConstruction) {
      if (G.mode2v2 && e.team === TEAM_PLAYER && e.x > MAP_W / 2) {
        c.save(); c.fillStyle = '#58f4ff'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
        c.fillText('★ 2v2友军基地', x, y - e.def.h / 2 - 14); c.restore();
      }
      const na = 0.35 + 0.25 * Math.sin(G.time * 4 + e.id);
      c.save(); c.fillStyle = `rgba(88, 244, 255, ${na})`;
      c.beginPath(); c.arc(x, y - 6, 11, 0, Math.PI * 2); c.fill(); c.restore();
    }
    if ((e.type === 'barracks' || e.type === 'factory' || e.type === 'starport') && !e.underConstruction && e.queue.length > 0) {
      const ba = 0.55 + 0.4 * Math.sin(G.time * 8 + e.id);
      c.save(); c.fillStyle = `rgba(255, 208, 64, ${ba})`;
      c.fillRect(Math.floor(x - 3), Math.floor(y - e.def.h * 0.3), 6, 4);
      c.restore();
    }
    if ((e.type === 'pool' || e.type === 'hydraden') && !e.underConstruction) {
      const za = 0.22 + 0.16 * Math.sin(G.time * 3.8 + e.id);
      c.save(); c.fillStyle = `rgba(184, 68, 224, ${za})`;
      c.beginPath(); c.ellipse(x, y, 16, 10, 0, 0, Math.PI * 2); c.fill(); c.restore();
    }
    if (e.type === 'depot' && !e.underConstruction) {
      const va = 0.45 + 0.35 * Math.sin(G.time * 3.5 + e.id);
      c.save(); c.fillStyle = `rgba(88, 255, 112, ${va})`;
      c.fillRect(Math.floor(x - 10), Math.floor(y - 2), 5, 3);
      c.fillRect(Math.floor(x + 6), Math.floor(y - 2), 5, 3);
      c.restore();
    }
    if (e.type === 'gateway' && !e.underConstruction && e.queue.length > 0) {
      const wa = 0.25 + 0.2 * Math.sin(G.time * 7 + e.id);
      c.save(); c.fillStyle = `rgba(88, 244, 255, ${wa})`;
      c.beginPath(); c.ellipse(x, y, 16, 10, 0, 0, Math.PI * 2); c.fill(); c.restore();
    }
    if (e.type === 'pylon' && !e.underConstruction) {
      const pa = 0.32 + 0.22 * Math.sin(G.time * 4.5 + e.id);
      c.save(); c.fillStyle = `rgba(96, 248, 255, ${pa})`;
      c.beginPath(); c.arc(x, y - 6, 9, 0, Math.PI * 2); c.fill(); c.restore();
    }
    if (e.type === 'turret' && !e.underConstruction) {
      const ra = G.time * 3.4 + e.id;
      c.save(); c.strokeStyle = 'rgba(128, 248, 255, 0.8)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x, y - 10); c.lineTo(x + Math.cos(ra) * 11, y - 10 + Math.sin(ra) * 6); c.stroke();
      c.restore();
    }
    if (e.type === 'sunken' && !e.underConstruction && e.recoil > 0.4 && e.targetId) {
      const st = getEntity(e.targetId);
      if (st && st.hp > 0) {
        c.save();
        c.strokeStyle = 'rgba(130, 52, 34, 0.72)'; c.lineWidth = 2.5; c.setLineDash([5, 5]);
        c.beginPath(); c.moveTo(x, y + 6); c.lineTo(st.x, st.y + 4); c.stroke();
        c.setLineDash([]);
        c.fillStyle = '#a83848'; c.strokeStyle = '#ff98a8'; c.lineWidth = 1.2;
        const sh = 24 * e.recoil;
        c.beginPath(); c.moveTo(st.x - 5, st.y + 4); c.lineTo(st.x, st.y + 4 - sh); c.lineTo(st.x + 5, st.y + 4); c.closePath(); c.fill(); c.stroke();
        c.restore();
      }
    }
    if (e.type === 'bunker' && !e.underConstruction) {
      c.save();
      for (let bi = 0; bi < 4; bi++) {
        c.fillStyle = e.recoil > 0.3 ? '#ffe058' : '#58ff88';
        c.fillRect(Math.floor(x - 13 + bi * 7), Math.floor(y + 12), 4, 3);
      }
      c.restore();
    }
    if ((e.type === 'gateway' || e.type === 'cannon') && !e.underConstruction) {
      const powered = G.entities.some(py => py.team === e.team && py.type === 'pylon' && !py.underConstruction && py.hp > 0 && dist(e.x, e.y, py.x, py.y) <= 215);
      if (!powered && Math.floor(G.time * 3) % 2 === 0) {
        c.save(); c.fillStyle = 'rgba(20,10,6,0.85)'; c.fillRect(x - 24, y - e.def.h / 2 - 22, 48, 13);
        c.fillStyle = '#ff9838'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
        c.fillText('⚡未供能', x, y - e.def.h / 2 - 12); c.restore();
      }
    }
    if (e.type === 'hatchery' && !e.underConstruction) {
      if (G.mode2v2 && e.team === TEAM_ENEMY && e.x < MAP_W / 2) {
        c.save(); c.fillStyle = '#ff6868'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
        c.fillText('★ 敌方西南虫巢', x, y - e.def.h / 2 - 14); c.restore();
      }
      c.save();
      const lCnt = Math.min(3, e.larvaCount || 0);
      for (let li = 0; li < lCnt; li++) {
        const lx = x - 18 + li * 16 + Math.sin(G.time * 3 + li * 2 + e.id) * 3;
        const ly = y + 26 + Math.cos(G.time * 2.5 + li) * 1.5;
        c.fillStyle = '#983878'; c.beginPath(); c.ellipse(lx, ly, 4.5, 2.5, 0.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#d868b0'; c.fillRect(Math.floor(lx - 1), Math.floor(ly - 1), 2, 2);
      }
      c.restore();
    }
    if (e.type === 'hatchery' && !e.underConstruction && ((e.eggs && e.eggs.length > 0) || e.queue.length > 0)) {
      const pulse = 1 + Math.sin(G.time * 8 + e.id) * 0.12;
      c.save();
      c.fillStyle = '#5e206e'; c.strokeStyle = '#d868ff'; c.lineWidth = 1.3;
      c.beginPath(); c.ellipse(x + 28, y + 18, 9 * pulse, 7 * pulse, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    }
    if (e.team === TEAM_PLAYER && e.def.isBuilding && !e.underConstruction && e.queue.length > 0) {
      const uDef = DEFS[e.queue[0]];
      const pct = clamp(e.prodProgress / uDef.buildTime, 0, 1);
      const pw = 48, px = x - pw / 2, py = y + e.def.h / 2 + 4;
      c.fillStyle = '#060c08'; c.fillRect(px - 1, py - 1, pw + 2, 6);
      c.fillStyle = '#f8d038'; c.fillRect(px, py, Math.ceil(pw * pct), 4);
      if (e.queue.length > 1) {
        c.save(); c.fillStyle = '#ffe878'; c.font = 'bold 9px monospace'; c.textAlign = 'left';
        c.fillText(`+${e.queue.length - 1}`, px + pw + 4, py + 5); c.restore();
      }
    }
    if (e.team === TEAM_ENEMY && (e.cloakTimer > 0 || e.def.permCloak || e.burrowed) && isDetectedBy(e, TEAM_PLAYER)) {
      c.save();
      c.strokeStyle = '#ffe058'; c.lineWidth = 1.5; c.setLineDash([4, 3]);
      c.beginPath(); c.ellipse(x, y + 4, e.def.r + 7, (e.def.r + 7) * 0.6, 0, 0, Math.PI * 2); c.stroke();
      c.setLineDash([]); c.fillStyle = '#ffe878'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
      c.fillText('显形', x, y - e.def.r - 12);
      c.restore();
    }
    if (e.flash > 0) {
      if (e.shield > 0) {
        c.save(); c.strokeStyle = 'rgba(96,248,255,0.92)'; c.lineWidth = 2.4;
        c.fillStyle = 'rgba(72,224,255,0.28)';
        c.beginPath(); c.ellipse(x, y, e.def.r * 1.08, e.def.r * 0.76, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.restore();
      } else {
        c.fillStyle = 'rgba(255,255,255,0.42)'; c.beginPath(); c.arc(x, y, e.def.r * 0.72, 0, Math.PI * 2); c.fill();
      }
    }

    if (e.type === 'firebat' && e.recoil > 0.45) {
      const ang = e.angle || 0;
      c.save();
      for (const off of [-0.22, 0.22]) {
        const a = ang + off;
        const fx = x + Math.cos(a) * 28, fy = y + Math.sin(a) * 24 - 2;
        c.strokeStyle = 'rgba(255, 118, 24, 0.85)'; c.lineWidth = 4.5;
        c.beginPath(); c.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8 - 2); c.lineTo(fx, fy); c.stroke();
        c.strokeStyle = '#fff098'; c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8 - 2); c.lineTo(fx - Math.cos(a) * 6, fy - Math.sin(a) * 6); c.stroke();
      }
      c.restore();
    }
    if ((e.type === 'ultralisk' || e.type === 'zergling') && e.recoil > 0.52) {
      const ang = e.angle || 0;
      c.save();
      c.strokeStyle = e.type === 'ultralisk' ? '#ff68b8' : '#e080ff';
      c.lineWidth = e.type === 'ultralisk' ? 3.4 : 1.8;
      c.beginPath(); c.arc(x, y - 2, e.def.r + (e.type === 'ultralisk' ? 12 : 5), ang - 0.95, ang + 0.95); c.stroke();
      c.restore();
    }
    if ((e.type === 'zealot' || e.type === 'darktemplar') && e.recoil > 0.52) {
      const ang = e.angle || 0;
      c.save();
      c.strokeStyle = e.type === 'darktemplar' ? '#ff5888' : '#78f8ff';
      c.lineWidth = 2.6;
      c.beginPath(); c.arc(x, y - 2, e.def.r + 7, ang - 0.85, ang + 0.85); c.stroke();
      c.restore();
    }
    if ((e.type === 'marine' || e.type === 'bunker' || e.type === 'turret') && !e.underConstruction && e.recoil > 0.65) {
      const ang = e.turretAngle || e.angle || 0;
      const distOut = e.type === 'bunker' ? 20 : 12;
      const mx = x + Math.cos(ang) * distOut, my = y + Math.sin(ang) * (distOut * 0.75) - 4;
      c.save();
      c.fillStyle = 'rgba(255, 224, 96, 0.9)'; c.beginPath(); c.arc(mx, my, 4.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255, 130, 32, 0.65)'; c.beginPath(); c.arc(mx, my, 7.5, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    if (e.team === TEAM_ENEMY && e.type === 'tank' && e.sieged && !e.siegeTrans) {
      c.save(); c.strokeStyle = 'rgba(255, 72, 72, 0.24)'; c.setLineDash([6, 6]); c.lineWidth = 1.2;
      c.beginPath(); c.arc(x, y, e.def.siegeRange, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    if (e.type === 'tank' && e.siegeTrans > 0) {
      c.save(); c.strokeStyle = '#ffe058'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, e.def.r + 6, -Math.PI / 2, -Math.PI / 2 + (1 - e.siegeTrans) * Math.PI * 2); c.stroke();
      c.restore();
    }
    if (e.type === 'tank' && e.sieged && e.recoil > 0.55) {
      const mx = x + Math.cos(e.turretAngle || e.angle) * 24, my = y + Math.sin(e.turretAngle || e.angle) * 18 - 4;
      c.save();
      c.fillStyle = 'rgba(255, 224, 96, 0.88)'; c.beginPath(); c.arc(mx, my, 10 * e.recoil, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255, 112, 32, 0.65)'; c.beginPath(); c.arc(mx, my, 15 * e.recoil, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    if (e.type === 'archon') {
      c.save();
      const ar = e.def.r + 5 + Math.sin(G.time * 14 + e.id) * 2.5;
      c.strokeStyle = 'rgba(120,248,255,0.68)'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y - 2, ar, 0, Math.PI * 2); c.stroke();
      c.fillStyle = 'rgba(180,252,255,0.22)';
      c.beginPath(); c.arc(x, y - 2, ar * 0.78, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    if (e.team === TEAM_PLAYER && (e.cloakTimer > 0 || e.def.permCloak) && !e.def.isBuilding) {
      if (e.cloakTimer > 0) {
        c.save(); c.fillStyle = '#88f4ff'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
        c.fillText(`隐${Math.ceil(e.cloakTimer)}s`, x, y - e.def.r - 18); c.restore();
      }
      c.save();
      c.strokeStyle = `rgba(110,232,255,${0.42 + 0.28 * Math.sin(G.time * 10 + e.id)})`; c.lineWidth = 1.4; c.setLineDash([3, 3]);
      c.beginPath(); c.ellipse(x, y + 3, e.def.r + 3, (e.def.r + 3) * 0.62, 0, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
    if (e.stimTimer > 0 && !e.def.isBuilding) {
      c.save();
      c.strokeStyle = `rgba(255,82,48,${0.55 + 0.35 * Math.sin(G.time * 16)})`; c.lineWidth = 1.8;
      c.beginPath(); c.ellipse(x, y + 4, e.def.r + 3, (e.def.r + 3) * 0.58, 0, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
    if (G.chronoTimer > 0 && e.team === TEAM_PLAYER && e.def.protoss && (e.type === 'nexus' || e.type === 'gateway') && !e.underConstruction) {
      c.save();
      c.strokeStyle = `rgba(88,248,255,${0.5 + 0.35 * Math.sin(G.time * 12)})`; c.lineWidth = 2;
      c.beginPath(); c.ellipse(x, y + 6, e.def.r + 7, (e.def.r + 7) * 0.62, 0, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
    if (e.underConstruction) {
      c.save();
      const hw = e.def.w / 2, hh = e.def.h / 2;
      if (e.def.protoss) {
        c.strokeStyle = `rgba(96,248,255,${0.48 + 0.35 * Math.sin(G.time * 10)})`; c.lineWidth = 1.5; c.setLineDash([5, 3]);
        c.strokeRect(Math.floor(x - hw), Math.floor(y - hh), e.def.w, e.def.h);
        c.setLineDash([]);
        const dr = 10 + 4 * Math.sin(G.time * 8);
        c.strokeStyle = 'rgba(140,252,255,0.75)';
        c.beginPath(); c.moveTo(x, y - dr); c.lineTo(x + dr, y); c.lineTo(x, y + dr); c.lineTo(x - dr, y); c.closePath(); c.stroke();
      } else if (e.def.zerg) {
        const pulse = 1 + 0.08 * Math.sin(G.time * 9);
        c.fillStyle = 'rgba(130, 38, 158, 0.24)';
        c.strokeStyle = `rgba(195, 90, 235, ${0.5 + 0.3 * Math.sin(G.time * 7)})`; c.lineWidth = 1.6;
        c.beginPath(); c.ellipse(x, y + 4, hw * 0.78 * pulse, hh * 0.62 * pulse, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      } else {
        c.strokeStyle = '#e8b828'; c.lineWidth = 1.8;
        const b = 9, lx = Math.floor(x - hw), ty = Math.floor(y - hh), rx = Math.floor(x + hw), by2 = Math.floor(y + hh);
        c.beginPath();
        c.moveTo(lx, ty + b); c.lineTo(lx, ty); c.lineTo(lx + b, ty);
        c.moveTo(rx - b, ty); c.lineTo(rx, ty); c.lineTo(rx, ty + b);
        c.moveTo(lx, by2 - b); c.lineTo(lx, by2); c.lineTo(lx + b, by2);
        c.moveTo(rx - b, by2); c.lineTo(rx, by2); c.lineTo(rx, by2 - b);
        c.stroke();
      }
      c.restore();
    }
    if (e.def.isBuilding && !e.underConstruction && !e.lifted && e.addon) {
      const ad = ADDON_DEFS[e.addon.id];
      const ax = Math.floor(x + e.def.w / 2 + 12), ay = Math.floor(y + 10);
      c.save();
      c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(ax - 15, ay - 11, 32, 26);
      c.fillStyle = e.addon.done ? '#465464' : 'rgba(62,82,98,0.68)';
      c.strokeStyle = e.addon.done ? (e.team === TEAM_PLAYER ? '#58c8ff' : '#ff6868') : '#ffe058';
      c.lineWidth = 1.4;
      c.fillRect(ax - 16, ay - 13, 30, 24);
      c.strokeRect(ax - 16, ay - 13, 30, 24);
      // Connector pipe to parent building
      c.fillStyle = '#323e4a'; c.fillRect(ax - 22, ay - 4, 6, 8);
      if (e.addon.done) {
        if (e.addon.id === 'comsat') {
          const rot = Math.sin(G.time * 2.4) * 0.65;
          c.save(); c.translate(ax - 1, ay - 2); c.rotate(rot);
          c.strokeStyle = '#90f4ff'; c.lineWidth = 1.8;
          c.beginPath(); c.arc(0, 0, 8, -0.9, 0.9); c.stroke();
          c.beginPath(); c.moveTo(0, 0); c.lineTo(7, 0); c.stroke();
          c.restore();
          c.fillStyle = (Math.floor(G.time * 4) % 2 === 0) ? '#58f4ff' : '#287898';
          c.fillRect(ax - 13, ay - 10, 4, 4);
        } else if (e.addon.id === 'silo') {
          c.fillStyle = '#202830'; c.fillRect(ax - 11, ay - 8, 20, 14);
          c.strokeStyle = '#e8b828'; c.lineWidth = 1; c.strokeRect(ax - 11, ay - 8, 20, 14);
          if (e.addon.nukeReady) {
            const pulse = 0.6 + 0.4 * Math.sin(G.time * 6);
            c.fillStyle = `rgba(255, 68, 56, ${pulse.toFixed(2)})`;
            c.beginPath(); c.arc(ax - 1, ay - 1, 5.5, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ffe878'; c.fillRect(ax - 2, ay - 4, 2, 4);
          } else if (e.addon.nukeArming) {
            c.fillStyle = 'rgba(4,10,8,0.9)'; c.fillRect(ax - 14, ay - 20, 26, 5);
            c.fillStyle = '#ff6848'; c.fillRect(ax - 14, ay - 20, Math.max(2, Math.ceil(26 * (e.addon.nukeProgress || 0))), 5);
            c.fillStyle = '#ff9848'; c.fillRect(ax - 6, ay - 4, 10, 6);
          } else {
            c.fillStyle = '#52606e'; c.fillRect(ax - 8, ay - 5, 14, 8);
          }
        } else {
          const glow = 0.55 + 0.45 * Math.sin(G.time * 4.2);
          c.fillStyle = `rgba(255, 184, 56, ${glow.toFixed(2)})`;
          c.fillRect(ax - 11, ay - 7, 20, 6);
          c.fillStyle = '#24303c'; c.fillRect(ax - 11, ay + 2, 20, 5);
          c.fillStyle = '#78d8ff'; c.fillRect(ax - 10 + Math.floor((Math.sin(G.time * 3) + 1) * 5), ay + 3, 6, 3);
        }
      } else {
        const bwA = 26;
        c.fillStyle = 'rgba(4,10,8,0.9)'; c.fillRect(ax - 14, ay - 20, bwA, 5);
        c.fillStyle = '#ffe058'; c.fillRect(ax - 14, ay - 20, Math.max(2, Math.ceil(bwA * (e.addon.progress || 0))), 5);
      }
      c.restore();
    }
    if (e.def.isBuilding && e.def.protoss && !e.underConstruction && !isBuildingPowered(e)) {
      const pulse = 0.55 + 0.45 * Math.sin(G.time * 5.2);
      c.save();
      c.strokeStyle = `rgba(255, 88, 72, ${pulse.toFixed(2)})`; c.lineWidth = 2;
      c.strokeRect(x - e.def.w / 2 - 2, y - e.def.h / 2 - 2, e.def.w + 4, e.def.h + 4);
      c.fillStyle = 'rgba(28, 6, 6, 0.86)'; c.fillRect(x - 28, y - 9, 56, 15);
      c.fillStyle = `rgba(255, 168, 88, ${(0.7 + 0.3 * pulse).toFixed(2)})`; c.font = 'bold 9px monospace'; c.textAlign = 'center';
      c.fillText('⚡ 未供能', x, y + 2);
      c.restore();
    }
    if (e.team === TEAM_ENEMY && !e.def.isBuilding && (e.cloakTimer > 0 || e.def.permCloak || e.burrowed || e.arbiterCloak) && isDetectedBy(e, TEAM_PLAYER)) {
      c.save();
      c.fillStyle = 'rgba(8, 28, 36, 0.86)'; c.fillRect(x - 20, y - e.def.r - 28, 40, 13);
      c.strokeStyle = '#58f4ff'; c.lineWidth = 1; c.strokeRect(x - 20, y - e.def.r - 28, 40, 13);
      c.fillStyle = '#88f8ff'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
      c.fillText('👁 显形', x, y - e.def.r - 18);
      c.restore();
    }
    if (e.shieldFlash > 0 && e.maxShield > 0) {
      const sa = clamp(e.shieldFlash / 0.22, 0, 1);
      c.save();
      c.strokeStyle = `rgba(110, 248, 255, ${(0.75 * sa).toFixed(2)})`;
      c.fillStyle = `rgba(80, 232, 255, ${(0.22 * sa).toFixed(2)})`;
      c.lineWidth = 2;
      c.beginPath(); c.ellipse(x, y, e.def.r + 5, (e.def.r + 5) * 0.82, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    } else if (e.hitFlash > 0) {
      const ha = clamp(e.hitFlash / 0.14, 0, 1);
      c.save();
      c.fillStyle = `rgba(255, 244, 200, ${(0.34 * ha).toFixed(2)})`;
      c.beginPath(); c.arc(x, y, Math.max(8, e.def.r * 0.85), 0, Math.PI * 2); c.fill();
      c.restore();
    }
    // Overhead Status-Effect Countdown Badges (v254)
    if (!e.def.isBuilding && e.hp > 0) {
      const fxList = [];
      if (e.stasisTimer > 0) fxList.push({ txt: `🧊${Math.ceil(e.stasisTimer)}s`, col: '#78f4ff' });
      if (e.lockdownTimer > 0) fxList.push({ txt: `🔒${Math.ceil(e.lockdownTimer)}s`, col: '#ff9868' });
      if (e.irradiateTimer > 0) fxList.push({ txt: `☢${Math.ceil(e.irradiateTimer)}s`, col: '#88ff58' });
      if (e.matrixTimer > 0 && (e.matrixHp || 0) > 0) fxList.push({ txt: `🛡${Math.ceil(e.matrixHp)}`, col: '#48ffd8' });
      if (e.ensnareTimer > 0) fxList.push({ txt: `🕸${Math.ceil(e.ensnareTimer)}s`, col: '#a8ff68' });
      if (e.stimTimer > 0) fxList.push({ txt: `💉${Math.ceil(e.stimTimer)}s`, col: '#ff7868' });
      if (e.blinded) fxList.push({ txt: '👁盲', col: '#ff6868' });
      if (e.parasited) fxList.push({ txt: '👁寄', col: '#d868ff' });
      if (e.isHallucination && e.team === TEAM_PLAYER) fxList.push({ txt: `◈幻${Math.ceil(e.timedLife || 0)}s`, col: '#58b8ff' });
      if (fxList.length > 0) {
        const badgeStr = fxList.slice(0, 2).map(f => f.txt).join(' ');
        const bwF = Math.max(28, badgeStr.length * 6.5 + 8);
        const byF = y - e.def.r - (e.maxShield > 0 ? 32 : 26);
        c.save();
        c.fillStyle = 'rgba(6, 12, 16, 0.88)'; c.fillRect(x - bwF / 2, byF - 10, bwF, 12);
        c.strokeStyle = fxList[0].col; c.lineWidth = 1; c.strokeRect(x - bwF / 2, byF - 10, bwF, 12);
        c.fillStyle = fxList[0].col; c.font = 'bold 8.5px monospace'; c.textAlign = 'center';
        c.fillText(badgeStr, x, byF - 1);
        c.restore();
      }
    }
    if ((!e.def.isBuilding || e.def.dmg) && e.kills >= 3) {
      const stars = e.kills >= 10 ? '★★★' : (e.kills >= 6 ? '★★' : '★');
      c.save(); c.fillStyle = '#ffe458'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
      const sy = e.def.isBuilding ? (y - e.def.h / 2 - 14) : (y - e.def.r - (e.maxShield > 0 ? 22 : 16));
      c.fillText(stars, x, sy);
      c.restore();
    }
    const altShowHp = !!(G.keys['AltLeft'] || G.keys['AltRight']);
    const modeShowHp = G.alwaysHpBars || G.hpBarMode === 'always' || (G.hpBarMode === 'friendly' && e.team === TEAM_PLAYER);
    if (altShowHp || modeShowHp || selected || e.hp < e.maxHp || (e.maxShield > 0 && e.shield < e.maxShield) || (e.matrixTimer > 0 && (e.matrixHp || 0) > 0) || e.underConstruction || (e.def.isBuilding && e.team === TEAM_PLAYER && ((e.queue && e.queue.length > 0) || (e.eggs && e.eggs.length > 0) || (G.activeResearch && G.activeResearch.bldId === e.id)))) {
      if (e.underConstruction) {
        const isHaltedTerran = !e.def.protoss && !e.def.zerg && !hasActiveBuilder(e);
        c.save(); c.fillStyle = isHaltedTerran ? '#ffaa38' : '#88f4ff'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
        c.fillText(`${isHaltedTerran ? '⏸ 暂停 ' : ''}${Math.floor((e.buildProgress || 0) * 100)}%`, x, y - e.def.h / 2 - 24);
        c.restore();
      }
      if (e.team === TEAM_PLAYER) {
        if (e.def.isBuilding && e.team === TEAM_PLAYER && (e.underConstruction || (e.queue && e.queue.length > 0) || (e.eggs && e.eggs.length > 0) || (G.activeResearch && G.activeResearch.bldId === e.id))) {
          let pRatio = 0, pCol = '#58ff78', qCnt = 0;
          if (e.underConstruction) { pRatio = clamp(e.buildProgress || 0, 0, 1); pCol = (!e.def.protoss && !e.def.zerg && !hasActiveBuilder(e)) ? '#ff9838' : '#ffe058'; }
          else if (e.queue && e.queue.length > 0) { const ud = DEFS[e.queue[0]]; pRatio = clamp((e.prodProgress || 0) / Math.max(0.1, ud?.buildTime || 1), 0, 1); pCol = '#58ff78'; qCnt = e.queue.length; }
          else if (e.eggs && e.eggs.length > 0) { const eg = e.eggs[0]; pRatio = clamp(eg.progress / Math.max(0.1, eg.buildTime || 1), 0, 1); pCol = '#e098ff'; qCnt = e.eggs.length; }
          else if (G.activeResearch && G.activeResearch.bldId === e.id) { pRatio = clamp(G.activeResearch.progress / Math.max(0.1, G.activeResearch.duration || 1), 0, 1); pCol = '#58f4ff'; }
          const hasSatPill = !e.underConstruction && (e.type === 'cc' || e.type === 'nexus' || e.type === 'hatchery' || e.type === 'refinery');
          const pbW = 64, pbH = 7;
          const pbX = x - pbW / 2, pbY = y - e.def.h / 2 - (hasSatPill ? 36 : 20);
          c.save();
          c.fillStyle = 'rgba(4, 10, 8, 0.90)'; c.fillRect(pbX - 1, pbY - 1, pbW + 2, pbH + 2);
          c.strokeStyle = pCol; c.lineWidth = 1; c.strokeRect(pbX - 1, pbY - 1, pbW + 2, pbH + 2);
          c.fillStyle = pCol; c.fillRect(pbX, pbY, Math.max(3, Math.ceil(pbW * pRatio)), pbH);
          if (qCnt > 1) {
            c.fillStyle = 'rgba(6, 16, 12, 0.92)'; c.fillRect(pbX + pbW + 3, pbY - 2, 20, 11);
            c.strokeStyle = '#ffe058'; c.lineWidth = 1; c.strokeRect(pbX + pbW + 3, pbY - 2, 20, 11);
            c.fillStyle = '#ffe058'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
            c.fillText('×' + qCnt, pbX + pbW + 13, pbY + 7);
          }
          c.restore();
        }
        if (e.team === TEAM_PLAYER && e.def.isBuilding && !e.underConstruction && (e.type === 'cc' || e.type === 'nexus' || e.type === 'hatchery' || e.type === 'refinery')) {
          const sat = getWorkerSaturation(e);
          if (sat) {
            c.save();
            const sx0 = x, sy0 = y - e.def.h / 2 - 18;
            c.fillStyle = 'rgba(10, 18, 24, 0.78)';
            c.fillRect(sx0 - 22, sy0 - 9, 44, 12);
            c.strokeStyle = sat.count > sat.max ? '#ffe058' : '#58f488'; c.lineWidth = 1;
            c.strokeRect(sx0 - 22, sy0 - 9, 44, 12);
            c.fillStyle = sat.count > sat.max ? '#ffe058' : '#78ff98';
            c.font = 'bold 9px monospace'; c.textAlign = 'center';
            c.fillText(sat.label, sx0, sy0);
            c.restore();
          }
        }
        if (e.team === TEAM_PLAYER && !e.def.isBuilding && e.kills >= 3) {
          c.save();
          const stars = e.kills >= 10 ? '★★★' : (e.kills >= 6 ? '★★' : '★');
          c.fillStyle = '#ffe458'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
          c.fillText(stars, x, y - e.def.r - 12);
          c.restore();
        }
        let gNum = 0;
        for (let gn = 1; gn <= 9; gn++) { if (G.controlGroups[gn] && G.controlGroups[gn].includes(e.id)) { gNum = gn; break; } }
        if (gNum > 0) {
          c.save();
          const gx = x - (e.def.isBuilding ? Math.min(76, e.def.w * 0.78) : Math.max(22, e.def.r * 2)) / 2 - 14;
          const gy = y - (e.def.isBuilding ? e.def.h / 2 : e.def.r) - 11;
          c.fillStyle = '#0e1e28'; c.fillRect(gx, gy, 12, 11);
          c.strokeStyle = '#68f4ff'; c.lineWidth = 1; c.strokeRect(gx, gy, 12, 11);
          c.fillStyle = '#68f4ff'; c.font = 'bold 8px monospace'; c.textAlign = 'center';
          c.fillText(String(gNum), gx + 6, gy + 8);
          c.restore();
        }
      }
      const bw = e.def.isBuilding ? Math.min(76, e.def.w * 0.78) : Math.max(22, e.def.r * 2);
      const bx = x - bw / 2, by = y - (e.def.isBuilding ? e.def.h / 2 + 10 : e.def.r + 14);
      const ratio = clamp(e.hp / e.maxHp, 0, 1);
      if (e.maxShield > 0) {
        const sr = clamp(e.shield / e.maxShield, 0, 1);
        c.fillStyle = '#000'; c.fillRect(bx - 1, by - 6, bw + 2, 5);
        c.fillStyle = '#48e8ff'; c.fillRect(bx, by - 5, Math.ceil(bw * sr), 3);
      }
      if (e.matrixTimer > 0 && (e.matrixHp || 0) > 0) {
        const mrB = clamp((e.matrixHp || 0) / 250, 0, 1);
        const mby = by - (e.maxShield > 0 ? 11 : 6);
        c.fillStyle = '#000'; c.fillRect(bx - 1, mby, bw + 2, 5);
        c.fillStyle = '#48ffd8'; c.fillRect(bx, mby + 1, Math.ceil(bw * mrB), 3);
      }
      c.fillStyle = '#000'; c.fillRect(bx - 1, by - 1, bw + 2, 6);
      c.fillStyle = ratio > 0.6 ? '#48f848' : ratio > 0.3 ? '#f8d030' : '#ff3838';
      const fillW = Math.ceil(bw * ratio);
      c.fillRect(bx, by, fillW, 4);
// Authentic 1998 SC1 Segmented Pixel Notches every 4px!
      c.fillStyle = 'rgba(0,0,0,0.45)';
      for (let nx = bx + 4; nx < bx + fillW; nx += 4) c.fillRect(nx, by, 1, 4);
      if (selected && e.maxMp > 0) {
        const mr = clamp((e.mp || 0) / e.maxMp, 0, 1);
        c.fillStyle = '#000'; c.fillRect(bx - 1, by + 5, bw + 2, 4);
        c.fillStyle = '#c068ff'; c.fillRect(bx, by + 6, Math.ceil(bw * mr), 2);
      }
      if (selected && e.team === TEAM_PLAYER) {
        const gNum = [1,2,3,4,5,6,7,8,9].find(n => (G.controlGroups[n] || []).includes(e.id));
        if (gNum) {
          c.fillStyle = '#ffe868'; c.font = 'bold 8px monospace'; c.textAlign = 'left';
          c.fillText(`#${gNum}`, bx, by - (e.maxShield > 0 ? 7 : 3));
        }
      }
      if (selected && !e.def.isBuilding && e.state === 'patrol') {
        c.fillStyle = '#58f4ff'; c.font = 'bold 8px monospace'; c.textAlign = 'right';
        c.fillText('巡', bx - 2, by + 5);
      }
      if (selected && !e.def.isBuilding && e.state === 'hold') {
        c.fillStyle = '#58e8ff'; c.font = 'bold 8px monospace'; c.textAlign = 'right';
        c.fillText('⚓', bx - 2, by + 5);
      }
      if (selected && !e.def.isBuilding && !e.def.flying && getElevation(e.x, e.y) > 0) {
        c.fillStyle = '#ffe868'; c.font = 'bold 8px monospace'; c.textAlign = 'left';
        c.fillText('▲', bx + bw + 2, by + 5);
      }
      if (e.maxMp > 0 && !e.def.isBuilding) {
        const mr = clamp((e.mp || 0) / e.maxMp, 0, 1);
        c.fillStyle = '#000'; c.fillRect(bx - 1, by + 5, bw + 2, 4);
        c.fillStyle = mr >= 0.99 ? '#f0a8ff' : '#c860ff'; c.fillRect(bx, by + 6, Math.ceil(bw * mr), 2);
      }
      if (e.kills >= 3 && !e.def.isBuilding) {
        c.fillStyle = '#ffe848'; c.font = 'bold 10px monospace';
        c.fillText(e.kills >= 10 ? '★★★' : e.kills >= 6 ? '★★' : '★', bx + bw + 3, by + 5);
      }
    }
  }

  function renderMinimap() {
    const mw = miniCanvas.width, mh = miniCanvas.height;
    const sx = mw / MAP_W, sy = mh / MAP_H;
    if (G.miniShowTerrain) {
      mctx.drawImage(miniTerrainCanvas, 0, 0, mw, mh);
    } else {
      mctx.fillStyle = '#080c10';
      mctx.fillRect(0, 0, mw, mh);
    }
    mctx.strokeStyle = G.race === 'protoss' ? 'rgba(80,220,255,0.08)' : G.race === 'zerg' ? 'rgba(255,110,70,0.08)' : 'rgba(80,220,120,0.08)';
    mctx.lineWidth = 1;
    for (let gx = 32; gx < mw; gx += 32) { mctx.beginPath(); mctx.moveTo(gx, 0); mctx.lineTo(gx, mh); mctx.stroke(); }
    for (let gy = 32; gy < mh; gy += 32) { mctx.beginPath(); mctx.moveTo(0, gy); mctx.lineTo(mw, gy); mctx.stroke(); }
    const fw = mw / FOG_COLS, fh = mh / FOG_ROWS;
    for (let r = 0; r < FOG_ROWS; r++) {
      for (let c = 0; c < FOG_COLS; c++) {
        const f = G.fog[r * FOG_COLS + c];
        if (f === 0) { mctx.fillStyle = '#000'; mctx.fillRect(c * fw, r * fh, fw + 0.6, fh + 0.6); }
        else if (f === 1) { mctx.fillStyle = 'rgba(0,0,0,0.52)'; mctx.fillRect(c * fw, r * fh, fw + 0.6, fh + 0.6); }
      }
    }
    for (const r of G.resources) {
      if (r.amount <= 0) continue;
      mctx.fillStyle = r.gold ? '#ffe040' : r.kind === 'mineral' ? '#48e0ff' : '#48f858';
      const rs = r.gold ? 4 : 3; mctx.fillRect(r.x * sx - rs / 2, r.y * sy - rs / 2, rs, rs);
    }
    // Central Xel'Naga Watchtower Diamond Beacon on Minimap
    {
      const wx = (MAP_W / 2) * sx, wy = (MAP_H / 2) * sy;
      const owned = G.entities.some(u => u.team === TEAM_PLAYER && !u.def.isBuilding && u.hp > 0 && dist(u.x, u.y, MAP_W / 2, MAP_H / 2) <= 135);
      mctx.fillStyle = owned ? '#58f4ff' : '#f8c848';
      mctx.beginPath(); mctx.moveTo(wx, wy - 4); mctx.lineTo(wx + 4, wy); mctx.lineTo(wx, wy + 4); mctx.lineTo(wx - 4, wy); mctx.closePath(); mctx.fill();
      if (owned) { mctx.strokeStyle = 'rgba(88,244,255,0.55)'; mctx.lineWidth = 1; mctx.beginPath(); mctx.arc(wx, wy, 7 + Math.sin(G.time * 5) * 1.5, 0, Math.PI * 2); mctx.stroke(); mctx.strokeStyle = 'rgba(88,244,255,0.22)'; mctx.beginPath(); mctx.arc(wx, wy, 430 * sx, 0, Math.PI * 2); mctx.stroke(); }
    }
    // Active Comsat Scanner Sweeps on Minimap
    for (const sc of G.scans) {
      const isEnScan = sc.team === TEAM_ENEMY;
      if (isEnScan && !isVisibleAt(sc.x, sc.y)) continue;
      mctx.strokeStyle = isEnScan ? '#ff6848' : '#58f4ff'; mctx.lineWidth = 1.2;
      mctx.beginPath(); mctx.arc(sc.x * sx, sc.y * sy, 260 * sx, 0, Math.PI * 2); mctx.stroke();
    }
    for (const nk of G.nukes) {
      mctx.strokeStyle = Math.floor(G.time * 12) % 2 === 0 ? '#ff2828' : '#ffe048'; mctx.lineWidth = 1.6;
      mctx.beginPath(); mctx.arc(nk.x * sx, nk.y * sy, 180 * sx, 0, Math.PI * 2); mctx.stroke();
    }
    for (const st of G.storms) {
      mctx.fillStyle = 'rgba(88,244,255,0.65)'; mctx.beginPath(); mctx.arc(st.x * sx, st.y * sy, 4, 0, Math.PI * 2); mctx.fill();
    }
    for (const sw of G.swarms) {
      mctx.fillStyle = 'rgba(248,168,56,0.58)'; mctx.beginPath(); mctx.arc(sw.x * sx, sw.y * sy, 4.5, 0, Math.PI * 2); mctx.fill();
    }
    for (const pl of G.plagues) {
      mctx.fillStyle = 'rgba(128,255,64,0.58)'; mctx.beginPath(); mctx.arc(pl.x * sx, pl.y * sy, 4, 0, Math.PI * 2); mctx.fill();
    }
    for (const e of G.entities) {
      if (e.team === TEAM_ENEMY && (!isVisibleAt(e.x, e.y) || !isDetectedBy(e, TEAM_PLAYER))) continue;
      const isHq = e.type === 'cc' || e.type === 'nexus' || e.type === 'hatchery';
      const isProd = ['barracks', 'factory', 'starport', 'gateway', 'pool', 'hydraden'].includes(e.type);
      const isSel = G.selectedIds.has(e.id);
      const isDetCloak = e.team === TEAM_ENEMY && (e.cloakTimer > 0 || e.def.permCloak || e.burrowed) && isDetectedBy(e, TEAM_PLAYER);
      mctx.fillStyle = e.team === TEAM_PLAYER ? (G.allyColorMode ? (isSel ? '#d8ff98' : '#38ff58') : (isSel ? '#78ff78' : ((e.def.flying && e.def.transportCap && e.cargo && e.cargo.length > 0) ? '#78ff98' : '#48a8ff'))) : (e.parasited ? '#d868ff' : isDetCloak ? '#ffe058' : (G.allyColorMode ? '#ff2020' : '#ff3838'));
      const bw = isHq ? 10 : isProd ? 7 : e.def.isBuilding ? 4 : (isSel ? 3 : 2);
      const bh = isHq ? 8 : isProd ? 5 : e.def.isBuilding ? 4 : (isSel ? 3 : 2);
      const ex = e.x * sx, ey = e.y * sy;
      mctx.fillRect(ex - bw / 2, ey - bh / 2, bw, bh);
      if (isHq) {
        mctx.strokeStyle = '#ffffff'; mctx.lineWidth = 1.4; mctx.strokeRect(ex - bw / 2, ey - bh / 2, bw, bh);
        mctx.fillStyle = '#ffe878'; mctx.fillRect(ex - 1, ey - 1, 2, 2);
      } else if (e.lifted) {
        mctx.strokeStyle = '#58f4ff'; mctx.lineWidth = 1.2; mctx.strokeRect(ex - bw / 2 - 0.5, ey - bh / 2 - 0.5, bw + 1, bh + 1);
      } else if (e.def.isBuilding) {
        mctx.strokeStyle = 'rgba(4,10,16,0.85)'; mctx.lineWidth = 0.9; mctx.strokeRect(ex - bw / 2, ey - bh / 2, bw, bh);
      }
      if (e.addon && !e.lifted) { mctx.fillStyle = e.addon.done ? '#58f4ff' : '#ffe058'; mctx.fillRect(ex + bw / 2 + 0.5, ey - 1.5, 4, 3); }
    }
    // Minimap Right-Click / Attack-Move Command Vector (v252)
    if (G.miniOrderLine && G.miniOrderLine.t > 0) {
      const ml = G.miniOrderLine;
      mctx.save();
      mctx.globalAlpha = clamp(ml.t / 0.45, 0, 1);
      mctx.strokeStyle = ml.color || '#48f848'; mctx.lineWidth = 1.5; mctx.setLineDash([3, 2]);
      mctx.beginPath(); mctx.moveTo(ml.x1 * sx, ml.y1 * sy); mctx.lineTo(ml.x2 * sx, ml.y2 * sy); mctx.stroke();
      mctx.setLineDash([]); mctx.fillStyle = ml.color || '#48f848';
      mctx.beginPath(); mctx.arc(ml.x2 * sx, ml.y2 * sy, 3, 0, Math.PI * 2); mctx.fill();
      mctx.restore();
    }
    // Selected Production Building Rally Lines on Minimap
    for (const id of G.selectedIds) {
      const b = getEntity(id);
      if (!b || b.hp <= 0 || b.team !== TEAM_PLAYER || !b.def.isBuilding || b.underConstruction || b.rallyX === undefined) continue;
      if (!['cc', 'barracks', 'factory', 'starport', 'nexus', 'gateway', 'hatchery'].includes(b.type)) continue;
      const rr = b.rallyResId ? G.resources.find(r => r.id === b.rallyResId && r.amount > 0) : null;
      const rc = rr ? (rr.kind === 'mineral' ? '#48e8ff' : '#58ff78') : (b.def.protoss ? '#58f4ff' : (b.def.zerg ? '#d868ff' : '#f8d038'));
      mctx.save(); mctx.strokeStyle = rc; mctx.lineWidth = 1; mctx.setLineDash([2, 2]);
      mctx.beginPath(); mctx.moveTo(b.x * sx, b.y * sy); mctx.lineTo(b.rallyX * sx, b.rallyY * sy); mctx.stroke();
      mctx.setLineDash([]); mctx.fillStyle = rc; mctx.fillRect(b.rallyX * sx - 2, b.rallyY * sy - 2, 4, 4); mctx.restore();
    }
    // Saved Camera Bookmarks (F2/F3/F4) on Minimap
    if (G.camBookmarks) {
      for (const code of ['F2', 'F3', 'F4']) {
        const bm = G.camBookmarks[code];
        if (!bm) continue;
        const bx = (bm.x + G.viewW / 2) * sx, by = (bm.y + G.viewH / 2) * sy;
        mctx.save(); mctx.strokeStyle = '#68f4ff'; mctx.lineWidth = 1; mctx.strokeRect(bx - 5, by - 4, 10, 8);
        mctx.fillStyle = '#68f4ff'; mctx.font = 'bold 7px monospace'; mctx.textAlign = 'center'; mctx.fillText(code, bx, by + 2.5); mctx.restore();
      }
    }
    // HQ White-Bordered Tactical Beacons
    for (const e of G.entities) {
      if (e.hp <= 0 || (e.team === TEAM_ENEMY && !isVisibleAt(e.x, e.y))) continue;
      if (e.type === 'cc' || e.type === 'nexus' || e.type === 'hatchery') {
        mctx.strokeStyle = '#ffffff'; mctx.lineWidth = 1;
        mctx.strokeRect(e.x * sx - 3.5, e.y * sy - 3.5, 7, 7);
      }
    }
    // Attack & Tactical Radar Pings on Minimap!
    for (const ping of G.miniPings) {
      const p = (ping.t % 0.7) / 0.7;
      const px = ping.x * sx, py = ping.y * sy;
      mctx.strokeStyle = ping.color || '#ff3838'; mctx.lineWidth = ping.tactical ? 2.0 : 1.5;
      if (ping.tactical) {
        mctx.beginPath(); mctx.moveTo(px - 5, py); mctx.lineTo(px + 5, py); mctx.moveTo(px, py - 5); mctx.lineTo(px, py + 5); mctx.stroke();
        mctx.beginPath(); mctx.arc(px, py, 3 + ((p + 0.5) % 1) * 14, 0, Math.PI * 2); mctx.stroke();
      }
      mctx.beginPath(); mctx.arc(px, py, 3 + p * 14, 0, Math.PI * 2); mctx.stroke();
      mctx.beginPath(); mctx.moveTo(px - 4, py); mctx.lineTo(px + 4, py); mctx.moveTo(px, py - 4); mctx.lineTo(px, py + 4); mctx.stroke();
    }
    const vx = G.camX * sx, vy = G.camY * sy, vw = G.viewW * sx, vh = (G.mapViewportH || getMapViewportHeight()) * sy;
    mctx.strokeStyle = 'rgba(255,255,255,0.85)'; mctx.lineWidth = 1.2;
    mctx.strokeRect(vx, vy, vw, vh);
    mctx.fillStyle = G.race === 'protoss' ? '#58f4ff' : G.race === 'zerg' ? '#ff8858' : '#ffe050';
    mctx.fillRect(vx - 1, vy - 1, 3, 3); mctx.fillRect(vx + vw - 2, vy - 1, 3, 3);
    mctx.fillRect(vx - 1, vy + vh - 2, 3, 3); mctx.fillRect(vx + vw - 2, vy + vh - 2, 3, 3);
  }

  function renderWireframe(ent, targetCtx = wctx, size = 68) {
    targetCtx.clearRect(0, 0, size, size);
    if (!ent) return;
    const ratio = ent.hp / ent.maxHp;
    const tier = ratio > 0.6 ? 2 : ratio > 0.3 ? 1 : 0;
    const artKey = (ent.type === 'tank' && ent.sieged) ? 'tank_siege' : ent.type;
    const sil = getSilhouetteWireframe(artKey, tier);
    if (sil) {
      targetCtx.drawImage(sil, 0, 0, size, size);
      if (ent.maxShield > 0 && ent.shield > 0) {
        const sr = clamp(ent.shield / ent.maxShield, 0, 1);
        targetCtx.save();
        targetCtx.strokeStyle = `rgba(88, 240, 255, ${(0.25 + 0.55 * sr).toFixed(2)})`;
        targetCtx.lineWidth = size >= 50 ? 2.2 : 1.4;
        targetCtx.beginPath();
        targetCtx.arc(size / 2, size / 2, size * 0.44, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * sr);
        targetCtx.stroke();
        targetCtx.restore();
      }
      return;
    }
    const col = ratio > 0.6 ? '#48f848' : ratio > 0.3 ? '#f8d830' : '#ff3838';
    const fill = ratio > 0.6 ? 'rgba(48,220,64,0.2)' : ratio > 0.3 ? 'rgba(220,176,36,0.22)' : 'rgba(220,48,48,0.24)';
    const k = size / 68;
    targetCtx.save(); targetCtx.scale(k, k);
    targetCtx.strokeStyle = col; targetCtx.fillStyle = fill; targetCtx.lineWidth = 1.8;

    if (ent.type === 'cc') {
      targetCtx.fillRect(10, 14, 48, 40); targetCtx.strokeRect(10, 14, 48, 40);
      targetCtx.strokeRect(6, 10, 11, 11); targetCtx.strokeRect(51, 10, 11, 11);
      targetCtx.strokeRect(6, 47, 11, 11); targetCtx.strokeRect(51, 47, 11, 11);
      targetCtx.strokeRect(21, 21, 26, 18); targetCtx.strokeRect(25, 43, 18, 11);
    } else if (ent.type === 'barracks' || ent.type === 'factory') {
      targetCtx.fillRect(12, 16, 44, 36); targetCtx.strokeRect(12, 16, 44, 36);
      targetCtx.strokeRect(17, 11, 15, 22); targetCtx.strokeRect(36, 11, 15, 22);
      targetCtx.strokeRect(25, 39, 18, 13);
    } else if (ent.def.isBuilding) {
      targetCtx.beginPath(); targetCtx.ellipse(34, 34, 24, 18, 0, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
      targetCtx.beginPath(); targetCtx.ellipse(34, 32, 13, 9, 0, 0, Math.PI * 2); targetCtx.stroke();
    } else if (ent.type === 'tank') {
      targetCtx.fillRect(14, 21, 40, 26); targetCtx.strokeRect(14, 21, 40, 26);
      targetCtx.strokeRect(11, 17, 46, 6); targetCtx.strokeRect(11, 45, 46, 6);
      targetCtx.beginPath(); targetCtx.arc(34, 34, 9, 0, Math.PI * 2); targetCtx.stroke();
      targetCtx.beginPath(); targetCtx.moveTo(40, 30); targetCtx.lineTo(59, 17); targetCtx.stroke();
    } else {
      targetCtx.beginPath(); targetCtx.arc(34, 15, 8, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
      targetCtx.fillRect(21, 24, 26, 20); targetCtx.strokeRect(21, 24, 26, 20);
      targetCtx.strokeRect(15, 26, 6, 15); targetCtx.strokeRect(47, 26, 6, 15);
      targetCtx.strokeRect(23, 44, 9, 15); targetCtx.strokeRect(36, 44, 9, 15);
    }
    targetCtx.restore();
  }

  function renderPortrait() {
    pctx.fillStyle = '#031008'; pctx.fillRect(0, 0, 76, 76);
    const sel = G.selectedIds.size > 0 ? getEntity([...G.selectedIds][0]) : null;
    const pType = sel ? sel.def.portrait : 'adjutant';
    const label = document.getElementById('portrait-label');
    const talk = G.portraitTalk > 0 ? Math.abs(Math.sin(G.portraitTick * 24)) * 3.5 : Math.abs(Math.sin(G.portraitTick * 2)) * 1;
    const blink = (Math.floor(G.portraitTick * 0.6) % 5 === 0) && (G.portraitTick % 1 < 0.14);

    const portMap = {
      scv: ART_IMG.port_scv, firebat: ART_IMG.port_firebat, tank: ART_IMG.port_tank,
      marine: ART_IMG.port_marine, zealot: ART_IMG.port_zealot,
      adjutant: ART_IMG.port_adj, zerg: ART_IMG.port_zerg
    };
    const pImg = portMap[pType] || ART_IMG.port_adj;
    const portKey = sel ? sel.type : pType;
    const portState = G.portraitTalk > 0 ? 'talk' : 'idle';
    const lpBundle = (typeof LOCAL_PORTRAITS !== 'undefined') ? (LOCAL_PORTRAITS[portKey] || LOCAL_PORTRAITS[pType]) : null;
    const lp = lpBundle ? (lpBundle[portState] || lpBundle.default || lpBundle.idle || lpBundle.talk || null) : null;
    if (pImg || lp) {
      const folEnt = G.followId ? getEntity(G.followId) : null;
      if (G.followId && (!folEnt || folEnt.hp <= 0)) G.followId = null;
      if (G.followId) {
        label.textContent = '🎥 跟随中';
        label.classList.add('following');
        label.setAttribute('aria-pressed', 'true');
      } else {
        label.textContent = pType === 'zealot' ? 'EXECUTOR' : pType === 'zerg' ? 'OVERMIND' : pType.toUpperCase();
        label.classList.remove('following');
        label.setAttribute('aria-pressed', 'false');
      }
      if (lp && lp.video && lp.video.readyState >= 2) {
        pctx.drawImage(lp.video, 0, 0, 76, 76);
      } else if (lp && lp.img) {
        const pfTotal = Math.max(1, lp.frames || 1);
        const pfFps = portState === 'talk' ? 12 : 6;
        const pfIdx = Math.floor((G.portraitTick || 0) * pfFps) % pfTotal;
        pctx.drawImage(lp.img, pfIdx * lp.fw, 0, lp.fw, lp.fh, 0, 0, 76, 76);
      } else {
        const jx = G.portraitTalk > 0 ? Math.sin(G.portraitTick * 18) * 1.2 : 0;
        const jy = G.portraitTalk > 0 ? Math.abs(Math.sin(G.portraitTick * 24)) * 1.6 : Math.sin(G.portraitTick * 2) * 0.8;
        pctx.drawImage(pImg, jx - 2, jy - 2, 80, 80);
      }
      pctx.fillStyle = pType === 'zealot' ? `rgba(60, 220, 255, ${0.06 + Math.sin(G.portraitTick * 5) * 0.03})` : pType === 'zerg' ? `rgba(255, 90, 50, ${0.06 + Math.sin(G.portraitTick * 6) * 0.03})` : `rgba(60, 255, 110, ${0.06 + Math.sin(G.portraitTick * 6) * 0.03})`;
      pctx.fillRect(0, 0, 76, 76);
      // 1998 CRT scanlines & live comms sweep
      pctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let sy = 0; sy < 76; sy += 3) pctx.fillRect(0, sy, 76, 1);
      if (G.portraitTalk > 0) {
        const sweepY = Math.floor((G.portraitTick * 90) % 76);
        pctx.fillStyle = pType === 'zealot' ? 'rgba(110, 240, 255, 0.22)' : pType === 'zerg' ? 'rgba(255, 120, 70, 0.22)' : 'rgba(90, 255, 130, 0.22)';
        pctx.fillRect(0, sweepY, 76, 4);
        pctx.fillStyle = '#ff4040'; pctx.fillRect(67, 5, 4, 4);
      } else {
        pctx.fillStyle = pType === 'zealot' ? '#48d8ff' : pType === 'zerg' ? '#ff7048' : '#44e858';
        pctx.fillRect(67, 5, 4, 4);
      }
      return;
    }
    if (false) {
      label.textContent = 'ADJUTANT';
      const jy = G.portraitTalk > 0 ? Math.abs(Math.sin(G.portraitTick * 22)) * 1.5 : Math.sin(G.portraitTick * 2) * 0.8;
      pctx.drawImage(ART_IMG.port_adj, -2, jy - 2, 80, 80);
      pctx.fillStyle = `rgba(60, 255, 130, ${0.07 + Math.sin(G.portraitTick * 5) * 0.04})`;
      pctx.fillRect(0, 0, 76, 76);
      return;
    }
    if (pType === 'marine' || pType === 'firebat' || pType === 'scv' || pType === 'tank') {
      label.textContent = pType.toUpperCase();
      pctx.fillStyle = pType === 'firebat' ? '#6a261e' : pType === 'scv' ? '#7c6220' : '#22487c';
      pctx.fillRect(8, 50, 60, 26);
      pctx.fillStyle = '#485a6c'; pctx.fillRect(15, 10, 46, 44);
      pctx.fillStyle = '#12222c'; pctx.fillRect(21, 18, 34, 28);
      pctx.fillStyle = '#cf9e7a'; pctx.fillRect(25, 21, 26, 23);
      pctx.fillStyle = '#182420';
      if (!blink) { pctx.fillRect(29, 28, 5, 3); pctx.fillRect(42, 28, 5, 3); }
      else { pctx.fillRect(29, 30, 5, 1); pctx.fillRect(42, 30, 5, 1); }
      pctx.fillStyle = '#5c2c24'; pctx.fillRect(32, 38, 12, 2 + talk);
      pctx.fillStyle = 'rgba(80, 248, 140, 0.24)'; pctx.fillRect(21, 18, 34, 8);
    } else if (pType === 'zerg' && ART_IMG.port_zerg) {
      label.textContent = 'OVERMIND';
      const jy = Math.sin(G.portraitTick * 3) * 1.2;
      pctx.drawImage(ART_IMG.port_zerg, -2, jy - 2, 80, 80);
      return;
    } else if (pType === 'zerg') {
      label.textContent = 'ZERG';
      pctx.fillStyle = '#4e183c'; pctx.beginPath(); pctx.ellipse(38, 39, 23, 27, 0, 0, Math.PI * 2); pctx.fill();
      pctx.fillStyle = '#f8d830'; pctx.fillRect(25, 29, 8, 5); pctx.fillRect(43, 29, 8, 5);
      pctx.fillStyle = '#1c0614'; pctx.fillRect(29, 45, 18, 6 + talk);
    } else {
      label.textContent = 'ADJUTANT';
      pctx.fillStyle = '#1c382c'; pctx.fillRect(12, 52, 52, 24);
      pctx.fillStyle = '#608476'; pctx.beginPath(); pctx.ellipse(38, 33, 19, 23, 0, 0, Math.PI * 2); pctx.fill();
      pctx.fillStyle = '#70ffa0';
      if (!blink) { pctx.fillRect(27, 27, 6, 3); pctx.fillRect(43, 27, 6, 3); }
      pctx.fillStyle = '#183824'; pctx.fillRect(31, 41, 14, 2 + talk);
      pctx.strokeStyle = '#38c868'; pctx.lineWidth = 2;
      pctx.beginPath(); pctx.moveTo(18, 31); pctx.lineTo(6, 66); pctx.moveTo(58, 31); pctx.lineTo(70, 66); pctx.stroke();
    }
  }

  /* ============================================================
     10. COMMAND CARD & HUD SYNC
     ============================================================ */
  let _lastCdKey = '';
  function updateTopHud() {
    syncPauseBanner();
    const selLead = G.selectedIds.size > 0 ? getEntity([...G.selectedIds][0]) : null;
    const larvaCnt = (selLead && selLead.type === 'hatchery') ? (selLead.larvaCount || 0) : -1;
    const cdKey = `${Math.ceil(G.scanCd || 0)}:${Math.ceil(G.macroCd || 0)}:${Math.floor(G.minerals / 5)}:${Math.floor(G.gas / 5)}:${G.supplyUsed}:${G.supplyMax}:${larvaCnt}:${G.activeResearch ? 1 : 0}`;
    if (cdKey !== _lastCdKey) {
      _lastCdKey = cdKey;
      if (selLead && selLead.team === TEAM_PLAYER && selLead.hp > 0 && (selLead.def.isBuilding || selLead.def.worker)) {
        refreshHud();
      }
    }
    const minEl = document.getElementById('res-minerals'), gasEl = document.getElementById('res-gas');
    minEl.textContent = Math.floor(G.minerals);
    gasEl.textContent = Math.floor(G.gas);
    const supTipEl = document.getElementById('res-supply');
    if (supTipEl) {
      const wCnt = G.entities.filter(u => u.team === TEAM_PLAYER && u.def.worker && u.hp > 0).length;
      const aSup = Math.max(0, G.supplyUsed - wCnt);
      const pSup = G.supplyPending || 0; supTipEl.title = `农民: ${wCnt} · 部队人口: ${Math.max(0, aSup - pSup)}${pSup ? ' · 训练中: ' + pSup : ''} · 上限: ${G.supplyMax} · 攻Lv.${G.upgrades.atk} 防Lv.${G.upgrades.arm}`;
    }
    const upgEl = document.getElementById('res-upg');
    const upgWrap = document.getElementById('res-upg-wrap');
    if (upgEl) {
      if (G.activeResearch) {
        const r = G.activeResearch;
        const rPct = Math.min(99, Math.floor((r.progress / Math.max(0.1, r.duration)) * 100));
        upgEl.textContent = `🔬${r.kind === 'atk' ? '攻' : '防'}→${r.level} ${rPct}%`;
        upgEl.style.color = '#68f0ff';
        if (upgWrap) upgWrap.style.borderColor = '#58d8ff';
      } else {
        const hasUpg = (G.upgrades.atk + G.upgrades.arm > 0);
        upgEl.textContent = `攻${G.upgrades.atk}/防${G.upgrades.arm}`;
        upgEl.style.color = hasUpg ? '#78ff98' : '#ffe068';
        if (upgWrap) upgWrap.style.borderColor = hasUpg ? '#52d878' : '#526b84';
      }
    }
    const minW = G.entities.filter(e => e.team === TEAM_PLAYER && e.def.worker && (e.state === 'gather' || e.state === 'returnCargo') && e.cargoType !== 'gas' && (!e.resId || (getResource(e.resId) && getResource(e.resId).kind === 'mineral'))).length;
    const gasW = G.entities.filter(e => e.team === TEAM_PLAYER && e.def.worker && (e.state === 'gather' || e.state === 'returnCargo') && (e.cargoType === 'gas' || (e.resId && getResource(e.resId) && getResource(e.resId).kind === 'geyser'))).length;
    if (minEl.parentElement) minEl.parentElement.title = `晶体矿 · 采矿农民 ${minW} 名（约 ${minW * 68} 矿/分）`;
    if (gasEl.parentElement) gasEl.parentElement.title = `高能瓦斯 · 采气农民 ${gasW} 名（约 ${gasW * 64} 气/分）`;
    const supEl = document.getElementById('res-supply');
    supEl.textContent = `${G.supplyUsed}/${G.supplyMax}`;
    supEl.classList.toggle('capped', G.supplyUsed >= G.supplyMax);
    if (supEl.parentElement) supEl.parentElement.style.borderColor = G.supplyUsed >= G.supplyMax ? '#ff4848' : '';
    const m = Math.floor(G.time / 60).toString().padStart(2, '0');
    const s = Math.floor(G.time % 60).toString().padStart(2, '0');
    document.getElementById('clock-badge').textContent = `${m}:${s}`;
    const mh = document.getElementById('mission-hud');
    if (G.scenario === 'marsara' && G.surviveGoal > 0) {
      const rem = Math.max(0, Math.ceil(G.surviveGoal - G.time));
      const rm = Math.floor(rem / 60).toString().padStart(2, '0');
      const rs = (rem % 60).toString().padStart(2, '0');
      mh.textContent = `玛萨拉防线倒计时: ${rm}:${rs}`;
      mh.style.color = rem <= 30 ? '#ff6868' : '#ffe868';
      mh.classList.add('visible');
    } else if (G.scenario !== 'melee') {
      const eLeft = G.entities.filter(e => e.team === TEAM_ENEMY && e.def.isBuilding).length;
      const eTot = Math.max(eLeft, G.aiInitBuildings || eLeft);
      const boss = G.entities.find(e => e.team === TEAM_ENEMY && e.isBoss && e.hp > 0);
      mh.textContent = boss
        ? `战役目标：斩首 ${boss.bossName} (${Math.max(1, Math.round(boss.hp / boss.maxHp * 100))}%) · 敌建筑 ${eLeft}/${eTot}`
        : `战役目标：摧毁敌方建筑 (剩余 ${eLeft}/${eTot})`;
      mh.style.color = '#88ff98';
      mh.classList.add('visible');
    } else {
      mh.classList.remove('visible');
    }

    const obs = document.getElementById('obs-panel');
    if (obs && obs.classList.contains('visible')) {
      const pArmy = G.entities.filter(e => e.team === TEAM_PLAYER && !e.def.isBuilding && !e.def.worker).length;
      const pWork = G.entities.filter(e => e.team === TEAM_PLAYER && e.def.worker).length;
      const eArmy = G.entities.filter(e => e.team === TEAM_ENEMY && !e.def.isBuilding && !e.def.worker).length;
      const eBld  = G.entities.filter(e => e.team === TEAM_ENEMY && e.def.isBuilding).length;
      const mpm = Math.round(G.stats.mined / Math.max(0.25, G.time / 60));
      const pArmyVal = G.entities.filter(e => e.team === TEAM_PLAYER && !e.def.isBuilding && !e.def.worker && e.hp > 0).reduce((s, u) => s + (u.def.minCost || 0) + (u.def.gasCost || 0), 0);
      const eArmyVal = G.entities.filter(e => e.team === TEAM_ENEMY && !e.def.isBuilding && !e.def.worker && e.hp > 0).reduce((s, u) => s + (u.def.minCost || 0) + (u.def.gasCost || 0), 0);
      obs.innerHTML =
        `<div style="color:#ffe058;font-weight:bold;border-bottom:1px solid #354a60;margin-bottom:3px;">OSL 实时战报 (LIVE)</div>` +
        `我方: <b style="color:#68b8ff;">${pArmy}</b> 战力 · <b>${pWork}</b> 农民<br>` +
        `敌方: <b style="color:#ff6868;">${eArmy}</b> 战力 · <b>${eBld}</b> 建筑<br>` +
        `战损 K/D: <b style="color:#ffe878;">${G.stats.killed || 0}</b>/<b style="color:#ff8878;">${G.stats.lost || 0}</b> · 军力值: <b style="color:#68f4ff;">${pArmyVal}</b>/<b style="color:#ff8888;">${eArmyVal}</b><br>` +
        `采集效率: <b style="color:#70f4ff;">${mpm}/分</b> · 攻防: <b>+${G.upgrades.atk}/+${G.upgrades.arm}</b><br>` +
        (() => { const pPct = Math.round((pArmyVal / Math.max(1, pArmyVal + eArmyVal)) * 100); return `<div style="display:flex;height:4px;margin:3px 0;background:#3a1414;border:1px solid #354a60;"><div style="width:${pPct}%;background:#48a8ff;"></div></div>`; })() +
        `单位总数: <b>${G.entities.length}</b>`;
      const prodRows = [];
      if (G.activeResearch) {
        const r = G.activeResearch;
        const rSpd = (G.cheats.fast ? 5 : 1) * (G.chronoTimer > 0 && G.race === 'protoss' ? 2.2 : 1);
        const rPct = Math.min(99, Math.floor((r.progress / Math.max(0.1, r.duration)) * 100));
        const rRem = Math.max(0, (r.duration - r.progress) / rSpd).toFixed(1);
        prodRows.push(`<button type="button" class="obs-prod-item" data-obs-id="${r.bldId || ''}"><span>🔬 ${r.label} Lv.${r.level}</span><span style="color:#68f0ff;">${rPct}% · ${rRem}s</span></button>`);
      }
      for (const b of G.entities) {
        if (b.team !== TEAM_PLAYER || b.hp <= 0 || !b.def.isBuilding) continue;
        if (b.underConstruction) {
          const pct = Math.floor((b.buildProgress || 0) * 100);
          const haltedT = !b.def.protoss && !b.def.zerg && !hasActiveBuilder(b);
          const rem = Math.max(0, (1 - (b.buildProgress || 0)) * (b.def.buildTime || 10)).toFixed(1);
          prodRows.push(`<button type="button" class="obs-prod-item" data-obs-id="${b.id}"><span>${haltedT ? '⏸' : '🏗'} ${b.def.cn}</span><span style="color:${haltedT ? '#ff9838' : '#ffe068'};">${pct}%${haltedT ? ' 暂停' : ' · ' + rem + 's'}</span></button>`);
        } else {
          if (b.addon && !b.addon.done) {
            const ad = ADDON_DEFS[b.addon.id];
            const pct = Math.floor((b.addon.progress || 0) * 100);
            const rem = Math.max(0, (1 - (b.addon.progress || 0)) * (b.addon.buildTime || 5.5)).toFixed(1);
            prodRows.push(`<button type="button" class="obs-prod-item" data-obs-id="${b.id}"><span>${ad.icon} ${ad.cn}</span><span style="color:#ffe068;">${pct}% · ${rem}s</span></button>`);
          } else if (b.addon && b.addon.done && b.addon.id === 'silo' && b.addon.nukeArming) {
            const pct = Math.floor((b.addon.nukeProgress || 0) * 100);
            const rem = Math.max(0, (1 - (b.addon.nukeProgress || 0)) * (b.addon.nukeTime || 6.5)).toFixed(1);
            prodRows.push(`<button type="button" class="obs-prod-item" data-obs-id="${b.id}"><span>☢ 装填核弹</span><span style="color:#ff8868;">${pct}% · ${rem}s</span></button>`);
          }
          if (b.queue && b.queue.length > 0) {
            const ud = DEFS[b.queue[0]];
            const spd = getBuildingProdSpeed(b);
            const pct = Math.floor(((b.prodProgress || 0) / Math.max(0.1, ud.buildTime || 1)) * 100);
            const rem = Math.max(0, ((ud.buildTime || 1) - (b.prodProgress || 0)) / spd).toFixed(1);
            prodRows.push(`<button type="button" class="obs-prod-item" data-obs-id="${b.id}"><span>⚙ ${ud.cn}${b.queue.length > 1 ? ' ×' + b.queue.length : ''}</span><span style="color:#78ff98;">${pct}% · ${rem}s</span></button>`);
          } else if (b.eggs && b.eggs.length > 0) {
          const eg = b.eggs[0], ud = DEFS[eg.type];
          const pct = Math.floor((eg.progress / Math.max(0.1, eg.buildTime || 1)) * 100);
          const rem = Math.max(0, (eg.buildTime || 1) - eg.progress).toFixed(1);
          prodRows.push(`<button type="button" class="obs-prod-item" data-obs-id="${b.id}"><span>🥚 ${ud.cn}${b.eggs.length > 1 ? ' ×' + b.eggs.length : ''}</span><span style="color:#e098ff;">${pct}% · ${rem}s</span></button>`);
          }
        }
      }
      const idleW = G.entities.filter(e => e.team === TEAM_PLAYER && e.def.worker && e.state === 'idle' && e.hp > 0).length;
      obs.innerHTML += `<div class="obs-prod-head">实时生产队列 (PRODUCTION · ${prodRows.length})${idleW ? ` · <span style="color:#ff7868;">闲置农民:${idleW}</span>` : ''}</div>` + (prodRows.length ? prodRows.slice(0, 5).join('') : '<div style="color:#7898b0;font-size:10px;">当前无在建/训练项目</div>');
      const eHq = G.entities.find(e => e.team === TEAM_ENEMY && (e.type === 'hatchery' || e.type === 'cc' || e.type === 'nexus'));
      const hqPct = eHq ? Math.max(1, Math.round((eHq.hp / eHq.maxHp) * 100)) + '%' : '已摧毁';
      obs.innerHTML += `<br>敌主基地: <b style="color:#ff8080;">${hqPct}</b> · <b style="color:#78ff78;">${G.fps} FPS</b>`;
    }
    const idleScvs = G.entities.filter(e => e.team === TEAM_PLAYER && e.def.worker && e.state === 'idle');
    const idleBtn = document.getElementById('btn-idle');
    const workerLbl = G.race === 'protoss' ? '探机' : G.race === 'zerg' ? '工蜂' : 'SCV';
    idleBtn.textContent = `空闲${workerLbl}:${idleScvs.length}`;
    idleBtn.classList.toggle('idle-alert', idleScvs.length > 0);
    const supBox = document.getElementById('res-supply')?.parentElement;
    if (supBox) supBox.title = G.race === 'protoss' ? '灵能上限 (Psi) · 卡人口可点击快捷提示折跃水晶塔' : G.race === 'zerg' ? '虫群控制 (Control) · 卡人口可点击快捷提示孵化领主' : '人口补给 (Supply) · 卡人口可点击快捷建造补给站';
    idleBtn.classList.toggle('idle-warn', idleScvs.length > 0);
    const armyCnt = G.entities.filter(e => e.team === TEAM_PLAYER && !e.def.isBuilding && !e.def.worker && e.hp > 0).length;
    const baseBtn = document.getElementById('btn-base');
    if (baseBtn) baseBtn.textContent = (G.upgrades.atk > 0 || G.upgrades.arm > 0) ? `基地(${G.upgrades.atk}/${G.upgrades.arm})` : '基地';
    const armyBtn = document.getElementById('btn-army');
    if (armyBtn) armyBtn.textContent = `全军:${armyCnt}`;
    const prodBuildings = G.entities.filter(e => e.team === TEAM_PLAYER && !e.underConstruction && ['barracks','factory','starport','gateway','hatchery'].includes(e.type) && e.hp > 0);
    const idleProd = G.minerals >= 100 && G.supplyUsed < G.supplyMax && prodBuildings.some(e => e.type === 'hatchery' ? ((e.larvaCount || 0) > 0 && !(e.eggs && e.eggs.length > 0)) : (!e.lifted && isBuildingPowered(e) && e.queue.length === 0));
    const prodBtn = document.getElementById('btn-prod');
    if (prodBtn) {
      prodBtn.textContent = `产兵:${prodBuildings.length}`;
      prodBtn.classList.toggle('idle-warn', idleProd);
    }
    const obsBtn = document.getElementById('btn-obs');
    if (obsBtn) {
      const eHq = G.entities.find(e => e.team === TEAM_ENEMY && (e.type === 'cc' || e.type === 'nexus' || e.type === 'hatchery'));
      obsBtn.title = eHq ? `开关 OSL 实时战报（敌方主基地血量: ${Math.max(0, Math.round((eHq.hp / eHq.maxHp) * 100))}%）` : '开关 OSL 实时战报面板';
    }
  }

  function updateSelectionHudLive() {
    if (G.selectedIds.size === 0 && G.selectedResId) {
      const res = getResource(G.selectedResId);
      if (!res || res.amount <= 0) { G.selectedResId = null; refreshHud(); return; }
      const isMin = res.kind === 'mineral';
      const maxAmt = res.maxAmount || (isMin ? 1500 : 2500);
      const pct = Math.round((res.amount / maxAmt) * 100);
      document.getElementById('unit-hp-text').textContent = `${Math.ceil(res.amount)}/${maxAmt}`;
      const badgeEl = document.getElementById('res-rem-badge');
      if (badgeEl) badgeEl.textContent = `剩余 ${Math.ceil(res.amount)} (${pct}%)`;
      return;
    }
    if (G.selectedIds.size === 1) {
      const ent = getEntity([...G.selectedIds][0]);
      if (!ent) { G.selectedIds.clear(); refreshHud(); return; }
      document.getElementById('unit-hp-text').innerHTML = ent.maxShield > 0 ? `<span style="color:#58f0ff">${Math.ceil(ent.shield)}</span>/${Math.ceil(ent.hp)}` : `${Math.ceil(ent.hp)}/${ent.maxHp}`;
      const mpEl = document.getElementById('unit-mp-badge');
      if (mpEl && ent.maxMp > 0) mpEl.textContent = `MP ${Math.floor(ent.mp || 0)}/${ent.maxMp}`;
      const larvaEl = document.getElementById('unit-larva-badge');
      if (larvaEl && ent.type === 'hatchery') {
        const lc = ent.larvaCount || 0;
        const rem = lc < 3 ? ` (下只 ${Math.max(1, Math.ceil(9 - (ent.larvaTimer || 0)))}s)` : '';
        larvaEl.textContent = `🪱 幼虫 ${lc}/3${rem}`;
      }
      const stimEl = document.getElementById('unit-stim-badge');
      if (stimEl) {
        if (ent.stimTimer > 0) stimEl.textContent = `💉 兴奋剂 ${Math.ceil(ent.stimTimer)}s`;
        else stimEl.remove();
      }
      renderWireframe(ent, wctx, 68);
      const prodBox = document.getElementById('prod-box');
      if (ent.def.isBuilding && ent.underConstruction) {
        prodBox.classList.add('active');
        const pct = clamp((ent.buildProgress || 0) * 100, 0, 100);
        const isHaltedT = !ent.def.protoss && !ent.def.zerg && !hasActiveBuilder(ent);
        const remSec = Math.max(0, (1 - (ent.buildProgress || 0)) * (ent.def.buildTime || 10)).toFixed(1);
        const verb = ent.def.protoss ? '折跃中' : (ent.def.zerg ? '变异中' : (isHaltedT ? '⏸ 施工暂停' : '建造中'));
        document.getElementById('prod-label').textContent = isHaltedT ? `${verb}: ${ent.def.cn} (${Math.floor(pct)}%)` : `${verb}: ${ent.def.cn} (${Math.floor(pct)}% · ${remSec}s)`;
        document.getElementById('prod-fill').style.width = pct + '%';
      } else if (ent.def.isBuilding && ent.type === 'hatchery' && ent.eggs && ent.eggs.length > 0) {
        prodBox.classList.add('active');
        const eg0 = ent.eggs[0], nextDef = DEFS[eg0.type];
        const pct = clamp((eg0.progress / eg0.buildTime) * 100, 0, 100);
        const remSec = Math.max(0, eg0.buildTime - eg0.progress).toFixed(1);
        document.getElementById('prod-label').textContent = `并行孵化中: ${ent.eggs.length} 蛋 · ${nextDef.cn} (${Math.floor(pct)}% · ${remSec}s)`;
        document.getElementById('prod-fill').style.width = pct + '%';
      } else if (ent.def.isBuilding && ent.queue.length > 0) {
        prodBox.classList.add('active');
        const nextDef = DEFS[ent.queue[0]];
        const spd = getBuildingProdSpeed(ent);
        const pct = clamp((ent.prodProgress / nextDef.buildTime) * 100, 0, 100);
        const remSec = Math.max(0, (nextDef.buildTime - ent.prodProgress) / spd).toFixed(1);
        const nextSup = (nextDef.supply ?? 1) * (nextDef.pairSpawn ? 2 : 1);
        const supBlocked = ent.team === TEAM_PLAYER && nextSup > 0 && (G.supplyActive ?? G.supplyUsed) + nextSup > G.supplyMax && pct >= 94;
        const chronoTag = (ent.team === TEAM_PLAYER && ent.def.protoss && G.chronoTimer > 0) ? ` ⚡×2.2 (${Math.ceil(G.chronoTimer)}s)` : '';
        const addonTag = (ent.addon && ent.addon.done && ent.addon.id === 'machineshop') ? ' ⚙×1.25' : '';
        document.getElementById('prod-label').textContent = !isBuildingPowered(ent) ? `⚡ 未供能暂停 (${nextDef.cn})` : supBlocked ? `⚠ 卡人口: 需补人口 (${nextDef.cn})` : `训练中: ${nextDef.cn} (${Math.floor(pct)}% · ${remSec}s)${addonTag}${chronoTag}`;
        document.getElementById('prod-fill').style.width = pct + '%';
      } else if (ent.def.isBuilding && ent.addon && !ent.addon.done) {
        prodBox.classList.add('active');
        const ad = ADDON_DEFS[ent.addon.id];
        const pct = clamp((ent.addon.progress || 0) * 100, 0, 100);
        const remSec = Math.max(0, (1 - (ent.addon.progress || 0)) * (ent.addon.buildTime || 5.5)).toFixed(1);
        document.getElementById('prod-label').textContent = `🔧 加建附件: ${ad.cn} (${Math.floor(pct)}% · ${remSec}s)`;
        document.getElementById('prod-fill').style.width = pct + '%';
      } else if (ent.def.isBuilding && ent.addon && ent.addon.done && ent.addon.id === 'silo' && ent.addon.nukeArming) {
        prodBox.classList.add('active');
        const pct = clamp((ent.addon.nukeProgress || 0) * 100, 0, 100);
        const remSec = Math.max(0, (1 - (ent.addon.nukeProgress || 0)) * (ent.addon.nukeTime || 6.5)).toFixed(1);
        document.getElementById('prod-label').textContent = `☢ 核弹装填中: ${Math.floor(pct)}% · ${remSec}s`;
        document.getElementById('prod-fill').style.width = pct + '%';
      } else if (ent.def.isBuilding && G.activeResearch && G.activeResearch.bldId === ent.id) {
        prodBox.classList.add('active');
        const r = G.activeResearch;
        const pct = clamp((r.progress / Math.max(0.1, r.duration)) * 100, 0, 100);
        const remSec = Math.max(0, r.duration - r.progress).toFixed(1);
        document.getElementById('prod-label').textContent = `🔬 研发中: ${r.label} Lv.${r.level} (${Math.floor(pct)}% · ${remSec}s)`;
        const pf = document.getElementById('prod-fill');
        pf.style.width = pct + '%';
        pf.style.background = 'linear-gradient(90deg, #28a8d8, #68f4ff)';
      } else { prodBox.classList.remove('active'); const pf = document.getElementById('prod-fill'); if (pf) pf.style.background = ''; }
    } else if (G.selectedIds.size > 1) {
      document.querySelectorAll('.multi-cell').forEach(cell => {
        const e = getEntity(Number(cell.dataset.id));
        if (e) {
          const fill = cell.querySelector('.multi-hp-fill');
          const ratio = clamp(e.hp / e.maxHp, 0, 1);
          fill.style.width = (ratio * 100) + '%';
          fill.style.background = ratio > 0.6 ? '#48f848' : ratio > 0.3 ? '#f8d030' : '#ff3838';
          const shFill = cell.querySelector('.multi-sh-fill');
          if (shFill && e.maxShield > 0) shFill.style.width = (clamp(e.shield / e.maxShield, 0, 1) * 100) + '%';
        }
      });
    }
  }

  function refreshHud() {
    updateTopHud();
    const selList = [...G.selectedIds].map(getEntity).filter(Boolean);
    const emptyEl = document.getElementById('info-empty');
    const singleEl = document.getElementById('info-single');
    const multiEl = document.getElementById('info-multi');

    if (selList.length === 0 && G.selectedResId) {
      const res = getResource(G.selectedResId);
      if (res && res.amount > 0) {
        emptyEl.style.display = 'none';
        multiEl.classList.remove('active');
        singleEl.classList.add('active');
        G.buildSubMenu = false;
        const isMin = res.kind === 'mineral';
        document.getElementById('unit-title').textContent = isMin ? 'Mineral Field' : 'Vespene Geyser';
        document.getElementById('unit-rank').textContent = isMin ? '晶体矿脉 · 中立资源' : '高能瓦斯泉 · 中立资源';
        const maxAmt = res.maxAmount || (isMin ? 1500 : 2500);
        const pct = Math.round((res.amount / maxAmt) * 100);
        document.getElementById('unit-hp-text').textContent = `${Math.ceil(res.amount)}/${maxAmt}`;
        document.getElementById('unit-badges').innerHTML = `<div id="res-rem-badge" class="upg-badge" style="border-color:${isMin ? '#58d8ff' : '#58ff78'};color:${isMin ? '#88f4ff' : '#88ff98'};">剩余 ${Math.ceil(res.amount)} (${pct}%)</div>` + (!isMin ? `<div class="upg-badge">${res.refineryId ? '已建精炼厂' : '可建精炼厂/吸取器'}</div>` : '');
        document.getElementById('prod-box').classList.remove('active');
        wctx.clearRect(0, 0, 68, 68);
        wctx.strokeStyle = isMin ? '#58d8ff' : '#58ff78'; wctx.lineWidth = 2;
        wctx.beginPath(); wctx.moveTo(34, 12); wctx.lineTo(54, 28); wctx.lineTo(46, 54); wctx.lineTo(22, 54); wctx.lineTo(14, 28); wctx.closePath(); wctx.stroke();
        document.getElementById('cmd-panel').innerHTML = '';
        return;
      } else { G.selectedResId = null; }
    }
    if (selList.length === 0) {
      emptyEl.style.display = 'block';
      singleEl.classList.remove('active');
      multiEl.classList.remove('active');
      G.buildSubMenu = false;
    } else if (selList.length === 1) {
      emptyEl.style.display = 'none';
      singleEl.classList.add('active');
      multiEl.classList.remove('active');
      const e = selList[0];
      document.getElementById('unit-title').textContent = e.def.name;
      document.getElementById('unit-rank').textContent = e.underConstruction
        ? `建造中 ${Math.floor(e.buildProgress * 100)}% (余 ${Math.max(0, (1 - e.buildProgress) * (e.def.buildTime || 10)).toFixed(1)}s)`
        : (!e.def.isBuilding ? `${e.def.cn} · ${getUnitKillRank(e)} · 击杀:${e.kills || 0}` : (e.def.dmg ? `${e.def.cn} · 击杀:${e.kills || 0}` : e.def.cn));

      const LORE_GEAR = {
        scv: { w: '熔焊切割器', wEn: 'Fusion Cutter', a: '工业外骨骼' },
        marine: { w: 'C-14高斯步枪', wEn: 'C-14 Gauss Rifle', a: 'CMC-300动力甲' },
        firebat: { w: '双联火焰喷射器', wEn: 'Perdition Flamethrower', a: 'CMC-660重甲' },
        medic: { w: '', wEn: '', a: 'CMC-405医疗甲' },
        ghost: { w: 'C-10霰弹步枪', wEn: 'C-10 Canister Rifle', a: '幽灵隐身服' },
        vulture: { w: '破片手雷', wEn: 'Fragmentation Grenade', a: '轻型载具甲' },
        tank: { w: '阿克莱特火炮', wEn: 'Arclite Cannon', sw: '攻城震撼炮', swEn: 'Arclite Shock Cannon', a: '重型坦克装甲' },
        goliath: { w: '自动炮/地狱火', wEn: 'Twin Autocannon / Hellfire', a: '机甲装甲' },
        wraith: { w: '爆裂激光/双子导弹', wEn: 'Burst Lasers / Gemini Missiles', a: '隐形机身甲' },
        valkyrie: { w: '光环火箭', wEn: 'HALO Rockets', a: '护卫舰装甲' },
        battlecruiser: { w: 'ATS/ATA激光', wEn: 'ATS/ATA Laser Battery', a: '战列舰船体甲' },
        turret: { w: '朗伯特导弹', wEn: 'Longbolt Missiles', a: '建筑钢甲' },
        probe: { w: '粒子光束', wEn: 'Particle Beam', a: '星灵合金甲' },
        zealot: { w: '灵能之刃', wEn: 'Psi Blades', a: '星灵战甲' },
        dragoon: { w: '相位干扰器', wEn: 'Phase Disruptor', a: '龙骑外骨骼' },
        darktemplar: { w: '曲光之刃', wEn: 'Warp Blades', a: '暗影战袍' },
        archon: { w: '灵能冲击波', wEn: 'Psionic Shockwave', a: '灵能护甲' },
        reaver: { w: '金甲圣虫', wEn: 'Scarab', a: '重型壳甲' },
        corsair: { w: '中子耀斑', wEn: 'Neutron Flare', a: '星灵舰甲' },
        scout: { w: '光子炮/反物质弹', wEn: 'Dual Photon / Antimatter', a: '星灵舰甲' },
        carrier: { w: '截击机群', wEn: 'Interceptors', a: '航母船体甲' },
        arbiter: { w: '相位干扰器', wEn: 'Phase Disruptor', a: '仲裁舰甲' },
        cannon: { w: '光子炮', wEn: 'Photon Cannon', a: '星灵建筑甲' },
        drone: { w: '酸液唾液', wEn: 'Acid Spines', a: '异虫甲壳' },
        zergling: { w: '利爪', wEn: 'Claws', a: '异虫甲壳' },
        hydralisk: { w: '针刺脊骨', wEn: 'Needle Spines', a: '异虫甲壳' },
        lurker: { w: '潜地脊刺', wEn: 'Subterranean Spines', a: '异虫甲壳' },
        mutalisk: { w: '刃虫', wEn: 'Glave Wurm', a: '飞行甲壳' },
        guardian: { w: '强酸孢子', wEn: 'Acid Spore', a: '飞行甲壳' },
        devourer: { w: '腐蚀酸液', wEn: 'Corrosive Acid', a: '飞行甲壳' },
        scourge: { w: '自爆囊', wEn: 'Suicide', a: '飞行甲壳' },
        ultralisk: { w: '凯撒之刃', wEn: 'Kaiser Blades', a: '重型甲壳' },
        infested: { w: '自爆冲击', wEn: 'Suicide', a: '异变护甲' },
        sunken: { w: '地底触手', wEn: 'Subterranean Tentacle', a: '异虫建筑甲' },
        spore: { w: '酸液孢子', wEn: 'Seeker Spores', a: '异虫建筑甲' }
      };
      const SC1_META = {
        scv: ['小型', '普通'], marine: ['小型', '普通'], firebat: ['小型', '震荡'], medic: ['小型', ''], ghost: ['小型', '震荡'],
        vulture: ['中型', '震荡'], tank: ['大型', '爆炸'], goliath: ['大型', '爆炸'], wraith: ['大型', '普通'], valkyrie: ['大型', '爆炸'],
        dropship: ['大型', ''], vessel: ['大型', ''], battlecruiser: ['大型', '普通'], turret: ['大型', '爆炸'], bunker: ['大型', '普通'],
        probe: ['小型', '普通'], zealot: ['小型', '普通'], dragoon: ['大型', '爆炸'], templar: ['小型', ''], darktemplar: ['小型', '普通'],
        archon: ['大型', '普通'], darkarchon: ['大型', ''], reaver: ['大型', '爆炸'], shuttle: ['大型', ''], observer: ['小型', ''],
        corsair: ['中型', '爆炸'], scout: ['大型', '爆炸'], carrier: ['大型', '普通'], arbiter: ['大型', '爆炸'], cannon: ['大型', '爆炸'],
        drone: ['小型', '普通'], zergling: ['小型', '普通'], hydralisk: ['中型', '爆炸'], lurker: ['中型', '普通'], mutalisk: ['小型', '普通'],
        guardian: ['大型', '爆炸'], devourer: ['大型', '爆炸'], scourge: ['小型', '爆炸'], queen: ['中型', ''], defiler: ['中型', ''],
        ultralisk: ['大型', '普通'], overlord: ['大型', ''], broodling: ['小型', '普通'], infested: ['小型', '爆炸'], sunken: ['大型', '爆炸'], spore: ['大型', '爆炸']
      };
      const [uSize, uDmgType] = SC1_META[e.type] || [e.def.isBuilding ? '大型' : '中型', (e.def.dmg || e.def.siegeDmg) ? '普通' : ''];
      const dmgTypeTip = uDmgType === '震荡' ? '震荡弹 (Concussive)：对小型 100% · 中型 50% · 大型 25%' : uDmgType === '爆炸' ? '爆炸弹 (Explosive)：对小型 50% · 中型 75% · 大型 100%' : '普通弹 (Normal)：对全尺寸 100% 伤害';
      const sizeTip = uSize === '小型' ? '小型单位 (Small)：受爆炸弹伤害减半 (50%)' : uSize === '中型' ? '中型单位 (Medium)：受震荡 50% · 爆炸 75%' : '大型单位 (Large)：受震荡弹仅 25% 伤害';
      const gear = LORE_GEAR[e.type] || {};
      const atkLvl = e.team === TEAM_PLAYER ? G.upgrades.atk : 0;
      const armLvl = e.team === TEAM_PLAYER ? G.upgrades.arm : 0;
      const baseDmg = e.sieged ? (e.def.siegeDmg || 0) : (e.def.dmg || 0);
      const dmgBonus = dmgOrZero(e) ? atkLvl * (e.sieged ? 5 : 2) : 0;
      const dmg = baseDmg + dmgBonus;
      const arm = (e.def.armor || 0) + armLvl;
      const wName = e.sieged && gear.sw ? gear.sw : (gear.w || '火力');
      const wEn = e.sieged && gear.swEn ? gear.swEn : (gear.wEn || '');
      const wTip = `${wName}${wEn ? ' (' + wEn + ')' : ''} · 基础 ${baseDmg}${dmgBonus ? ' + 科技 +' + dmgBonus : ''} · 射程 ${e.sieged ? (e.def.siegeRange || e.def.range || 0) : (e.def.range || 0)}`;
      const aTip = `${gear.a || '护甲'} · 基础 ${e.def.armor || 0}${armLvl ? ' + 科技 +' + armLvl : ''}`;
      document.getElementById('unit-badges').innerHTML = (e.team === TEAM_ENEMY ? '<div class="upg-badge" style="border-color:#ff4848;color:#ff8888;">敌方目标</div>' : '') +
        `<div class="upg-badge" title="${aTip}">🛡 护甲 <span>${arm}</span> (Lv.${armLvl})</div>` +
        (dmg ? `<div class="upg-badge" title="${wTip}">⚔ ${wName} <span>${dmg}${e.def.airDmg ? ' / 空' + e.def.airDmg : ''}</span> (Lv.${atkLvl})</div>` : '') + (!e.def.isBuilding ? `<div class="upg-badge" style="border-color:#446880;color:#9cd8f8;" title="${sizeTip}${uDmgType ? ' | ' + dmgTypeTip : ''}">${uSize}${uDmgType ? '·' + uDmgType + '弹' : ''}</div>` : '') +
        (e.def.isBuilding && e.maxMp > 0 ? `<div id="unit-mp-badge" class="upg-badge" style="border-color:#b858ff;color:#e098ff;">MP ${Math.floor(e.mp)}/${e.maxMp}</div>` : '') + ((!e.underConstruction && e.def.detector) ? (e.blinded ? '<div class="upg-badge" style="border-color:#ff6848;color:#ff9878;">👁 致盲失效</div>' : (e.stasisTimer > 0 || e.lockdownTimer > 0) ? '<div class="upg-badge" style="border-color:#ff6848;color:#ff9878;">👁 冰封/锁定失效</div>' : isBuildingPowered(e) ? '<div class="upg-badge" style="border-color:#58f4ff;color:#88f8ff;">👁 反隐侦测 (245)</div>' : '') : '') + ((() => { const sat = getWorkerSaturation(e); return sat ? `<div class="upg-badge" style="border-color:${sat.count > sat.max ? '#ffe058' : '#58f488'};color:${sat.count > sat.max ? '#ffe058' : '#78ff98'};">${sat.badge}</div>` : ''; })()) + (e.underConstruction ? (() => { const pct = Math.floor((e.buildProgress || 0) * 100); const rm = Math.floor((e.def.minCost || 0) * 0.75), rg = Math.floor((e.def.gasCost || 0) * 0.75); const halted = !e.def.protoss && !e.def.zerg && !hasActiveBuilder(e); return `<div class="upg-badge" style="border-color:${halted ? '#ff9838' : '#ffe058'};color:${halted ? '#ffb858' : '#ffe878'};">${halted ? `⏸ 施工暂停 ${pct}%（右键SCV继续）` : `🔨 建造中 ${pct}% · 取消退还 ${rm}矿${rg ? '/' + rg + '气' : ''}`}</div>`; })() : '') + (!e.underConstruction && !e.lifted && e.addon ? (() => { const ad = ADDON_DEFS[e.addon.id]; if (!e.addon.done) return `<div class="upg-badge" style="border-color:#ffe058;color:#ffe878;">🔧 加建${ad.cn} ${Math.floor((e.addon.progress || 0) * 100)}%</div>`; if (e.addon.id === 'silo') { const st = e.addon.nukeReady ? '<div class="upg-badge" style="border-color:#ff5248;color:#ff8878;">☢ 核弹就绪 (1/1)</div>' : e.addon.nukeArming ? `<div class="upg-badge" style="border-color:#ff9848;color:#ffb868;">☢ 装填中 ${Math.floor((e.addon.nukeProgress || 0) * 100)}%</div>` : ''; return `<div class="upg-badge" style="border-color:#e8b828;color:#ffe878;">☢ 附件:核弹发射井</div>${st}`; } return `<div class="upg-badge" style="border-color:#58f4ff;color:#88f8ff;">${ad.icon} 附件:${ad.cn} (${ad.bonusTxt})</div>`; })() : '') + (e.lifted ? '<div class="upg-badge" style="border-color:#58f4ff;color:#88f8ff;">✈ 浮空中</div>' + (e.landTarget ? `<div class="upg-badge" style="border-color:#58ff78;color:#88ff98;">🛬 飞往降落 (${Math.round(e.landTarget.x)},${Math.round(e.landTarget.y)})</div>` : '') : '') + ((!e.underConstruction && e.def.supplyAdd) ? `<div class="upg-badge" style="border-color:#48a8e8;color:#88e0ff;">${e.def.protoss ? '灵能' : (e.def.zerg ? '控制' : '供给')} +${e.def.supplyAdd}</div>` : '') + ((!e.underConstruction && e.type === 'pylon') ? (() => { const pw = G.entities.filter(o => o.team === e.team && o.hp > 0 && !o.underConstruction && (o.type === 'gateway' || o.type === 'cannon' || o.type === 'battery') && dist(e.x, e.y, o.x, o.y) <= 215).length; return `<div class="upg-badge" style="border-color:#58f4ff;color:#98f8ff;">⚡ 供能 ${pw} 栋</div>`; })() : '') + ((!e.underConstruction && e.def.protoss && (e.type === 'gateway' || e.type === 'cannon' || e.type === 'battery') && !isBuildingPowered(e)) ? '<div class="upg-badge" style="border-color:#ff5248;color:#ff8878;">⚡ 未供能 (需水晶塔)</div>' : '') + ((!e.underConstruction && e.type === 'hatchery') ? (() => { const lc = e.larvaCount || 0; const rem = lc < 3 ? ` (下只 ${Math.max(1, Math.ceil(9 - (e.larvaTimer || 0)))}s)` : ''; return `<div id="unit-larva-badge" class="upg-badge" style="border-color:#c868ff;color:#e8a8ff;">🪱 幼虫 ${lc}/3${rem}</div>`; })() : '') + ((e.def.isBuilding && !e.underConstruction && !e.lifted && e.rallyX !== undefined && ['cc','barracks','factory','starport','nexus','gateway','hatchery'].includes(e.type)) ? (() => { const rr = e.rallyResId ? G.resources.find(r => r.id === e.rallyResId && r.amount > 0) : null; return `<div class="upg-badge" style="border-color:${rr ? (rr.kind === 'mineral' ? '#48e8ff' : '#58ff78') : '#d8b448'};color:${rr ? (rr.kind === 'mineral' ? '#88f4ff' : '#88ff98') : '#ffe878'};">🚩 ${rr ? (rr.kind === 'mineral' ? '集结:矿脉' : '集结:瓦斯') : '集结:' + Math.round(e.rallyX) + ',' + Math.round(e.rallyY)}</div>`; })() : '') + (e.def.transportCap ? `<div class="upg-badge" style="border-color:#58f4ff;color:#88f8ff;">载员 ${e.cargo.length}/${e.def.transportCap} (${e.cargo.map(c => DEFS[c.type].cn.slice(0,2)).join('·')})</div>` : '') + (!e.def.isBuilding ? (() => {
        const stMap = { gather: '采矿', returnCargo: '交矿', build: '建造', repair: '维修', attack: '接战', attackMove: '攻击移动', hold: '固守', patrol: '巡逻', move: '移动', idle: '待命' };
        const lbl = e.healTargetId ? '治疗中' : e.burrowed ? '潜地' : e.sieged ? '架设' : (e.cloakTimer > 0 || e.def.permCloak) ? '隐形' : (stMap[e.state] || '待命');
        const hg = (!e.def.flying && getElevation(e.x, e.y) > 0) ? '<div class="upg-badge" style="border-color:#c8a838;color:#ffe868;" title="高地掩体：低地远程攻击有 30% 几率 MISS">▲高地</div>' : '';
        const cr = (e.def.zerg && !e.def.flying && G.entities.some(b => b.def.creep && !b.underConstruction && dist(e.x, e.y, b.x, b.y) <= b.def.creep)) ? '<div class="upg-badge" style="border-color:#9848b8;color:#e098ff;" title="菌毯加成：地面移速 +18% · 快速再生 +1.8 HP/s">✦菌毯 (+18%速 · +1.8回血/s)</div>' : '';
        const mpBadge = e.maxMp > 0 ? `<div id="unit-mp-badge" class="upg-badge" style="border-color:#9858d8;color:#e098ff;">MP ${Math.floor(e.mp || 0)}/${e.maxMp}</div>` : '';
        const cgNum = [1,2,3,4,5,6,7,8,9].find(n => (G.controlGroups[n] || []).includes(e.id));
        const techBonus = (e.team === TEAM_PLAYER && G.upgrades.atk >= 1 && ['marine','dragoon','hydralisk','zealot','zergling'].includes(e.type))
          ? `<div class="upg-badge" style="border-color:#d8b448;color:#ffe868;">✦${(e.type === 'zealot' || e.type === 'zergling') ? '提速+34%' : '射程+34'}</div>` : '';
        const cgBadge = cgNum ? `<div class="upg-badge" style="border-color:#d8b448;color:#ffe878;">编队#${cgNum}</div>` : '';
        const stimBadge = e.stimTimer > 0 ? `<div id="unit-stim-badge" class="upg-badge" style="border-color:#ff5248;color:#ff8878;">💉 兴奋剂 ${Math.ceil(e.stimTimer)}s</div>` : '';
        const fxBadges = (e.matrixTimer > 0 && (e.matrixHp || 0) > 0 ? `<div class="upg-badge" style="border-color:#48ffd8;color:#88ffe8;">🛡 矩阵 ${Math.ceil(e.matrixHp)}/250</div>` : '') + (e.stasisTimer > 0 ? `<div class="upg-badge" style="border-color:#68f4ff;color:#a8f8ff;">🧊 冰封 ${Math.ceil(e.stasisTimer)}s</div>` : '') + (e.lockdownTimer > 0 ? `<div class="upg-badge" style="border-color:#ff9848;color:#ffc488;">🔒 锁定 ${Math.ceil(e.lockdownTimer)}s</div>` : '') + (e.parasited ? '<div class="upg-badge" style="border-color:#d868ff;color:#eab0ff;">👁 已寄生</div>' : '') + (e.blinded && !e.def.detector ? '<div class="upg-badge" style="border-color:#ff6848;color:#ff9878;">👁 致盲</div>' : '') + (e.isHallucination && e.team === TEAM_PLAYER ? `<div class="upg-badge" style="border-color:#58b8ff;color:#98d8ff;">◈ 幻象 ${Math.ceil(e.timedLife || 0)}s</div>` : '');
        const mineBadge = e.type === 'vulture' ? `<div class="upg-badge" style="border-color:#d8a838;color:#ffe478;">蜘蛛雷 ${e.minesLeft || 0}/3</div>` : (e.type === 'carrier' ? `<div class="upg-badge" style="border-color:#58f4ff;color:#88f8ff;">截击机 ${e.interceptors || 0}/8</div>` : '');
        return `<div class="upg-badge" style="border-color:#3a6a44;color:#98ff98;">${lbl}</div>${mpBadge}${cgBadge}${techBonus}${mineBadge}${stimBadge}${fxBadges}${hg}${cr}`;
      })() : '') + (e.type === 'hatchery' && e.team === TEAM_PLAYER && !e.underConstruction && e.eggs && e.eggs.length ? `<div class="upg-badge" style="border-color:#88ff98;color:#b4ffbe;">孵化中 ${e.eggs.length}蛋</div>` : '')  + (e.type === 'refinery' && e.team === TEAM_PLAYER && !e.underConstruction ? (() => {
        const gRes = G.resources.find(r => r.kind === 'geyser' && r.refineryId === e.id);
        const gw = G.entities.filter(w => w.team === TEAM_PLAYER && w.def.worker && (w.state === 'gather' || w.state === 'returnCargo') && gRes && w.resId === gRes.id).length;
        return `<div class="upg-badge" style="border-color:${gw >= 3 ? '#58ff88' : '#f8d038'};color:${gw >= 3 ? '#78ff98' : '#ffe878'};">采气 ${gw}/3${gRes ? ` · 余${Math.ceil(gRes.amount)}` : ''}</div>`;
      })() : '');

      renderWireframe(e, wctx, 68);
      document.getElementById('unit-hp-text').textContent = `${Math.ceil(e.hp)}/${e.maxHp}`;

      const slots = document.getElementById('queue-slots');
      slots.innerHTML = '';
      const qItems = (e.type === 'hatchery' && e.eggs) ? e.eggs.map(eg => eg.type) : e.queue;
      for (let i = 0; i < 5; i++) {
        const hasItem = !!qItems[i];
        const s = document.createElement(hasItem ? 'button' : 'div');
        if (hasItem) s.type = 'button';
        s.className = 'q-slot' + (hasItem ? ' filled' : '');
        s.textContent = hasItem ? DEFS[qItems[i]].cn[0] : (i + 1);
        if (hasItem) {
          const ud = DEFS[qItems[i]];
          const act = e.type === 'hatchery' ? '孵化' : '训练';
          const costStr = `${ud.minCost} 矿${ud.gasCost ? ' / ' + ud.gasCost + ' 气' : ''}`;
          s.title = `点击取消${act} ${ud.cn}（全额退还 ${costStr}）`;
          s.setAttribute('aria-label', `取消${act} ${ud.cn} (退还 ${costStr})`);
          s.addEventListener('click', ev => { ev.stopPropagation(); cancelQueueItem(e, i); });
        }
        slots.appendChild(s);
      }
      updateSelectionHudLive();
    } else {
      emptyEl.style.display = 'none';
      singleEl.classList.remove('active');
      multiEl.classList.add('active');
      const totKills = selList.reduce((acc, u) => acc + (u.kills || 0), 0);
      const compMap = {};
      selList.forEach(u => { compMap[u.def.cn.slice(0, 2)] = (compMap[u.def.cn.slice(0, 2)] || 0) + 1; });
      const compTxt = Object.entries(compMap).slice(0, 3).map(([k, v]) => `${k}×${v}`).join(' ');
      const hasMultiTypes = Object.keys(compMap).length > 1;
      document.getElementById('multi-header').textContent = `编队 ${selList.length} (${compTxt}) · ▶当前:${selList[0].def.cn}${hasMultiTypes ? ' [Tab切换]' : ''} · 杀${totKills}`;
      const grid = document.getElementById('multi-grid');
      grid.innerHTML = '';
      selList.slice(0, 12).forEach(e => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'multi-cell'; cell.dataset.id = e.id;
        cell.setAttribute('aria-label', `${e.def.cn} ${Math.ceil(e.hp)}/${e.maxHp}${e.maxShield ? ' 护盾' + Math.ceil(e.shield) : ''}${e.kills ? ' 击杀' + e.kills : ''}`);
        if (e.type === selList[0].type) { cell.style.borderColor = '#58f4ff'; cell.style.boxShadow = '0 0 6px rgba(88,244,255,0.65)'; }
        cell.title = `${e.def.cn} (${Math.ceil(e.hp)}/${e.maxHp}${e.maxShield ? ' · 盾' + Math.ceil(e.shield) : ''}${e.kills ? ' · 击杀' + e.kills : ''})\n点击聚焦 · Shift+点击剔除 · Ctrl+点击仅选同兵种`;
        const wf = document.createElement('canvas');
        wf.className = 'multi-mini-wf'; wf.width = 26; wf.height = 26;
        renderWireframe(e, wf.getContext('2d'), 26);
        if (e.maxShield > 0) {
          const sbar = document.createElement('div'); sbar.className = 'multi-hp-bar'; sbar.style.marginBottom = '1px';
          const sfill = document.createElement('div'); sfill.className = 'multi-sh-fill';
          sfill.style.height = '100%'; sfill.style.background = '#58f0ff';
          sfill.style.width = `${clamp(e.shield / e.maxShield, 0, 1) * 100}%`;
          sbar.appendChild(sfill); cell.appendChild(sbar);
        }
        const bar = document.createElement('div'); bar.className = 'multi-hp-bar';
        const fill = document.createElement('div'); fill.className = 'multi-hp-fill';
        const hpRatio = e.hp / e.maxHp;
        fill.style.width = `${hpRatio * 100}%`;
        fill.style.background = hpRatio > 0.66 ? '#48f848' : (hpRatio > 0.33 ? '#f8d438' : '#f83838');
        bar.appendChild(fill);
        cell.appendChild(wf); cell.appendChild(bar);
        cell.addEventListener('click', ev => {
          const liveSel = [...G.selectedIds].map(id => getEntity(id)).filter(u => u && u.hp > 0);
          if (ev.shiftKey && (ev.ctrlKey || ev.metaKey)) {
            const rem = liveSel.filter(u => u.type !== e.type);
            if (rem.length > 0) G.selectedIds = new Set(rem.map(u => u.id));
          } else if (ev.ctrlKey || ev.metaKey) {
            const same = liveSel.filter(u => u.type === e.type);
            if (same.length > 0) G.selectedIds = new Set(same.map(u => u.id));
          } else if (ev.shiftKey) {
            const rem = liveSel.filter(u => u.id !== e.id);
            if (rem.length > 0) G.selectedIds = new Set(rem.map(u => u.id));
          } else {
            const cur = getEntity(e.id);
            if (cur && cur.hp > 0) G.selectedIds = new Set([cur.id]);
            else G.selectedIds = new Set(liveSel.filter(u => u.id !== e.id).map(u => u.id));
          }
          const nextLead = getEntity([...G.selectedIds][0]);
          G.activeSubType = nextLead ? nextLead.type : null;
          G.buildSubMenu = false;
          G.cmdMode = 'normal';
          G.pendingBuild = null;
          SFX.click(); recordAction(); refreshHud(); renderPortrait();
        });
        grid.appendChild(cell);
      });
    }
    renderCommandCard(selList);
    if (typeof updateCgTabs === 'function') updateCgTabs();
  }

  function dmgOrZero(e) { return e.sieged ? e.def.siegeDmg : (e.def.dmg || 0); }

  function getCommandsForSelection(selList) {
    const slots = new Array(9).fill(null);
    if (selList.length === 0 || selList[0].team !== TEAM_PLAYER) return slots;
    const primary = selList[0];

    if (G.cmdMode === 'build') {
      slots[8] = { iconKind: 'cancel', label: '取消', key: 'Escape', keyText: 'ESC', tip: '取消建筑放置', fn: cancelModes };
      return slots;
    }

    if (primary.def.isBuilding && primary.underConstruction) {
      const rm = Math.floor((primary.def.minCost || 0) * 0.75), rg = Math.floor((primary.def.gasCost || 0) * 0.75);
      if (!primary.def.protoss && !primary.def.zerg) {
        const activeB = hasActiveBuilder(primary);
        slots[0] = {
          iconKind: 'stop', label: activeB ? '暂停施工' : '已暂停', key: 'KeyH', keyText: 'H', disabled: !activeB,
          tip: activeB ? '暂停人族建筑施工 (Halt Construction)：立即释放 SCV，建筑保留当前进度，后续右键可派 SCV 继续建造' : '当前无 SCV 施工，请选中 SCV 右键本工地恢复建造',
          fn: () => {
            let released = 0;
            G.entities.forEach(w => { if (w.buildTargetId === primary.id) { w.buildTargetId = null; w.state = 'idle'; released++; } });
            if (released > 0) {
              SFX.click(); recordAction();
              addAlert(`⏸ 已暂停 ${primary.def.cn} 施工（释放 ${released} 名 SCV，右键可恢复施工）`, 'info');
              updateTopHud(); refreshHud();
            }
          }
        };
      }
      slots[8] = {
        iconKind: 'cancel', label: '取消建造', key: 'Escape', keyText: 'ESC',
        tip: `取消正在建造的建筑并退还 75% 资源（+${rm} 矿${rg ? ' / +' + rg + ' 气' : ''}）`,
        fn: () => {
          if (primary.hp <= 0 || !primary.underConstruction) return;
          G.minerals += rm; G.gas += rg;
          G.floatTexts.push({ x: primary.x, y: primary.y - 20, text: `+${rm}矿${rg ? ` +${rg}气` : ''}`, color: '#78f4ff', life: 1.1 });
          G.entities.forEach(w => {
            if (w.buildTargetId === primary.id) {
              w.buildTargetId = null; w.state = 'idle'; w.tx = w.x; w.ty = w.y; w.waypoints = [];
            }
          });
          if (primary.type === 'refinery') G.resources.forEach(r => { if (r.refineryId === primary.id) r.refineryId = null; });
          const wasZerg = !!primary.def.zerg, px = primary.x, py = primary.y, pTeam = primary.team;
          primary.hp = 0; primary.underConstruction = false;
          G.selectedIds.delete(primary.id);
          for (let cg = 1; cg <= 9; cg++) {
            if (Array.isArray(G.controlGroups[cg])) G.controlGroups[cg] = G.controlGroups[cg].filter(id => id !== primary.id);
          }
          G.cmdMode = 'normal'; G.buildSubMenu = false; G.pendingBuild = null;
          G.entities = G.entities.filter(e => e.id !== primary.id);
          if (wasZerg) spawnEntity('drone', px, py, pTeam);
          SFX.click(); recordAction(); updateSupply(); updateCgTabs();
          addAlert(`↩ 已取消建造 ${primary.def.cn}（退还 ${rm} 矿${rg ? ' / ' + rg + ' 气' : ''}${wasZerg ? ' · 返还 1 名工蜂' : ''}）`, 'info');
          updateTopHud(); refreshHud(); renderPortrait();
        }
      };
      return slots;
    }
    if (primary.def.isBuilding && !primary.underConstruction) {
      if (primary.lifted) {
        slots[0] = {
          iconKind: 'move', label: '飞行移动', key: 'KeyM', keyText: 'M', active: G.cmdMode === 'move',
          tip: '飞行移动（M+左键 或 右键点击任意空地，可跨越悬崖！）',
          fn: () => { G.cmdMode = G.cmdMode === 'move' ? 'normal' : 'move'; SFX.click(); recordAction(); refreshHud(); }
        };
        slots[1] = {
          iconKind: 'stop', label: '停止', key: 'KeyS', keyText: 'S',
          tip: '停止飞行并原地悬停 (Stop)',
          fn: () => { primary.state = 'idle'; primary.landTarget = null; primary.waypoints = []; SFX.order(); recordAction(); refreshHud(); }
        };
        slots[8] = {
          iconKind: primary.type, label: '降落', key: 'KeyL', keyText: 'L', active: G.cmdMode === 'land',
          tip: '降落建筑 (Land)：左键选择绿格平地飞抵降落，或再次按 L 原地降落',
          fn: () => {
            if (G.cmdMode === 'land') { completeBuildingLanding(primary); return; }
            G.cmdMode = 'land'; SFX.click(); recordAction();
            addAlert('🛬 请左键点击绿格平地降落建筑（再次按 L 可原地降落）', 'info');
            refreshHud();
          }
        };
        return slots;
      }
      if (primary.type === 'hatchery') {
        slots[0] = makeTrainCmd('drone', 'D', 'drone');
        slots[1] = makeTrainCmd('zergling', 'Z', 'zergling');
        slots[2] = makeTrainCmd('hydralisk', 'H', 'hydralisk');
        slots[3] = makeTrainCmd('mutalisk', 'M', 'mutalisk');
        slots[4] = makeTrainCmd('overlord', 'O', 'overlord');
        slots[5] = makeTrainCmd('lurker', 'L', 'lurker');
        slots[6] = makeTrainCmd('ultralisk', 'U', 'ultralisk');
        slots[8] = makeTrainCmd('defiler', 'F', 'hydralisk');
        slots[7] = makeUpgradeCmd('arm', 'A', '甲壳升级');
      } else if (primary.type === 'nexus') {
        slots[0] = makeTrainCmd('probe', 'P', 'probe');
        slots[1] = makeTrainCmd('corsair', 'R', 'carrier');
        slots[2] = makeTrainCmd('reaver', 'V', 'dragoon');
        slots[3] = makeTrainCmd('shuttle', 'H', 'carrier');
        slots[4] = makeTrainCmd('scout', 'S', 'carrier');
        slots[5] = makeRallyCmd();
        slots[8] = makeMineralRallyCmd('KeyG', 'G');
        const cReady = G.macroCd <= 0;
        slots[7] = {
          iconKind: 'upgrade', label: cReady ? '星空加速' : `${Math.ceil(G.macroCd)}s`, key: 'KeyC', keyText: 'C', disabled: !cReady, active: G.chronoTimer > 0,
          tip: '星空加速 (Chrono Boost)：10 秒内所有星灵传送门与枢纽生产速度提升 2.2 倍！(冷却24秒)',
          fn: () => {
            if (G.macroCd > 0 || primary.hp <= 0 || primary.stasisTimer > 0) { SFX.error(); return; }
            G.macroCd = 24; G.chronoTimer = 10;
            G.ripples.push({ x: primary.x, y: primary.y, t: 0, maxT: 1.0, color: '#58f4ff', maxR: 85 });
            G.floatTexts.push({ x: primary.x, y: primary.y - 26, text: '⚡星空加速 2.2x!', color: '#78f4ff', life: 1.1 }); SFX.warp(); addAlert('[星空加速] 星灵建筑产兵速度提升 2.2 倍 (持续10秒)！', 'info'); refreshHud();
          }
        };
        const scanReady = G.scanCd <= 0;
        slots[6] = {
          iconKind: 'patrol', label: scanReady ? '灵能侦测' : `${Math.ceil(G.scanCd)}s`, key: 'KeyN', keyText: 'N',
          disabled: !scanReady, active: G.cmdMode === 'scan',
          tip: '星灵观测扫描：揭开全图任意区域迷雾 9 秒！(冷却20秒)',
          fn: () => { G.cmdMode = G.cmdMode === 'scan' ? 'normal' : 'scan'; SFX.click(); recordAction(); refreshHud(); }
        };
      } else if (primary.type === 'hydraden') {
        slots[0] = makeTrainCmd('scourge', 'S', 'mutalisk');
        slots[1] = makeTrainCmd('queen', 'Q', 'mutalisk');
        slots[2] = makeTrainCmd('infested', 'I', 'zergling');
        slots[6] = makeUpgradeCmd('atk', 'W', '武器升级');
        slots[7] = makeUpgradeCmd('arm', 'A', '护甲升级');
      } else if (primary.type === 'gateway') {
        slots[0] = makeTrainCmd('zealot', 'Z', 'zealot');
        slots[1] = makeTrainCmd('dragoon', 'D', 'dragoon');
        slots[2] = makeTrainCmd('templar', 'T', 'templar');
        slots[3] = makeTrainCmd('darktemplar', 'K', 'zealot');
        slots[4] = makeTrainCmd('carrier', 'C', 'carrier');
        slots[5] = makeTrainCmd('observer', 'O', 'carrier');
        slots[8] = makeTrainCmd('arbiter', 'J', 'carrier');
        slots[6] = makeUpgradeCmd('atk', 'W', '武器升级');
        slots[7] = makeUpgradeCmd('arm', 'A', '护盾升级');
      } else if (primary.type === 'cc') {
        slots[0] = makeTrainCmd('scv', 'T', 'scv');
        if (!primary.addon) {
          const ad = ADDON_DEFS.comsat, adSilo = ADDON_DEFS.silo;
          slots[1] = { iconKind: 'patrol', label: '建雷达站', key: 'KeyC', keyText: 'C', tip: ad.tip, fn: () => startAddonBuild(primary, 'comsat') };
          slots[2] = { iconKind: 'attack', label: '建核弹井', key: 'KeyN', keyText: 'N', tip: adSilo.tip, fn: () => startAddonBuild(primary, 'silo') };
        } else if (!primary.addon.done) {
          const isSilo = primary.addon.id === 'silo';
          slots[isSilo ? 2 : 1] = { iconKind: isSilo ? 'attack' : 'patrol', label: `${isSilo ? '核井' : '雷达'}${Math.floor(primary.addon.progress * 100)}%`, key: isSilo ? 'KeyN' : 'KeyC', keyText: isSilo ? 'N' : 'C', disabled: true, tip: `正在指挥中心右侧建造${ADDON_DEFS[primary.addon.id].cn}附件...` };
        } else if (primary.addon.id === 'silo') {
          const armed = !!primary.addon.nukeReady, arming = !!primary.addon.nukeArming;
          slots[2] = {
            iconKind: 'attack', label: armed ? '核弹1/1' : arming ? `装填${Math.floor((primary.addon.nukeProgress || 0) * 100)}%` : '装填核弹',
            key: 'KeyN', keyText: 'N', disabled: armed || arming,
            tip: armed ? '核弹已装填就绪 (1/1)：选中幽灵按 N 可免费引导核打击！' : arming ? '正在核弹发射井内安装战术核弹...' : '装填战术核弹 (Arm Nuclear Silo)：100矿 / 100气 · 耗时 6.5s，完成后幽灵发射免资源且冷却仅 10s',
            fn: () => startNukeArming(primary)
          };
        }
        slots[4] = makeMineralRallyCmd();
        slots[5] = makeRallyCmd();
        const mReady = G.macroCd <= 0;
        slots[7] = {
          iconKind: 'gather', label: mReady ? '空投补给' : `${Math.ceil(G.macroCd)}s`, key: 'KeyM', keyText: 'M', disabled: !mReady,
          tip: '轨道空投补给 (Calldown)：空投高纯度矿舱，立即获得 +75 晶体矿！(冷却28秒)',
          fn: () => {
            if (G.macroCd > 0 || primary.hp <= 0 || primary.lifted || primary.stasisTimer > 0) { SFX.error(); return; }
            G.macroCd = 28; G.minerals += 75; G.stats.mined += 75;
            G.floatTexts.push({ x: primary.x, y: primary.y - 28, text: '+75 轨道矿舱!', color: '#ffe878', life: 1.2 });
            G.ripples.push({ x: primary.x, y: primary.y, t: 0, maxT: 0.85, color: '#60f0ff', maxR: 72 });
            for (let k = 0; k < 10; k++) G.particles.push({ x: primary.x + (Math.random() - 0.5) * 28, y: primary.y - 45 - Math.random() * 45, vx: 0, vy: 110 + Math.random() * 40, life: 0.42, maxLife: 0.42, color: k % 2 === 0 ? '#78f4ff' : '#ffe878', size: 3 });
            SFX.ready(); recordAction(); addAlert('📦 [轨道空投] 高纯度矿舱着陆：+75 晶体矿（冷却 28s）', 'info'); refreshHud(); updateTopHud();
          }
        };
        const scanReady = G.scanCd <= 0;
        slots[6] = {
          iconKind: 'patrol', label: scanReady ? '雷达扫描' : `${Math.ceil(G.scanCd)}s`, key: 'KeyS', keyText: 'S',
          disabled: !scanReady, active: G.cmdMode === 'scan',
          tip: `卫星雷达扫描 (Scanner Sweep)：瞬间揭开全图任意区域的战争迷雾 9 秒！(冷却${hasCompletedAddon('comsat', TEAM_PLAYER) ? '12' : '20'}秒${hasCompletedAddon('comsat', TEAM_PLAYER) ? ' · 雷达站加速' : ''})`, 
          fn: () => { G.cmdMode = G.cmdMode === 'scan' ? 'normal' : 'scan'; SFX.click(); recordAction(); refreshHud(); }
        };
      } else if (primary.type === 'barracks') {
        slots[0] = makeTrainCmd('marine', 'M', 'marine');
        slots[1] = makeTrainCmd('firebat', 'F', 'firebat');
        slots[2] = makeTrainCmd('medic', 'C', 'medic');
        slots[3] = makeTrainCmd('ghost', 'G', 'ghost');
        slots[5] = makeRallyCmd();
        slots[6] = makeUpgradeCmd('atk', 'W', '武器升级');
        slots[7] = makeUpgradeCmd('arm', 'A', '护甲升级');
      } else if (primary.type === 'starport') {
        slots[0] = makeTrainCmd('dropship', 'D', 'battlecruiser');
        slots[1] = makeTrainCmd('battlecruiser', 'B', 'battlecruiser');
        slots[2] = makeTrainCmd('vessel', 'V', 'battlecruiser');
        slots[3] = makeTrainCmd('wraith', 'R', 'battlecruiser');
        slots[4] = makeTrainCmd('valkyrie', 'K', 'battlecruiser');
        slots[5] = makeRallyCmd();
        slots[6] = makeUpgradeCmd('atk', 'W', '武器升级');
        slots[7] = makeUpgradeCmd('arm', 'A', '护甲升级');
      } else if (primary.type === 'bunker') {
        slots[8] = {
          iconKind: 'gather', label: '回收(+75)', key: 'KeyX', keyText: 'X',
          tip: '拆解回收地堡 (Salvage)：拆除防御地堡并退还 75 晶体矿！',
          fn: () => {
            if (primary.hp <= 0 || primary.stasisTimer > 0) { SFX.error(); return; }
            primary.hp = 0; unloadBunker(primary); G.minerals += 75;
            G.floatTexts.push({ x: primary.x, y: primary.y - 20, text: '+75 回收!', color: '#78f4ff', life: 1.0 });
            SFX.ready(); addAlert('防御地堡已回收 (+75 晶体矿)', 'info'); refreshHud();
          }
        };
      } else if (primary.type === 'factory') {
        slots[0] = makeTrainCmd('vulture', 'V', 'vulture');
        slots[1] = makeTrainCmd('tank', 'T', 'tank');
        slots[2] = makeTrainCmd('goliath', 'G', 'tank');
        if (!primary.addon) {
          const ad = ADDON_DEFS.machineshop;
          slots[3] = { iconKind: 'repair', label: '机械车间', key: 'KeyC', keyText: 'C', tip: ad.tip, fn: () => startAddonBuild(primary, 'machineshop') };
        } else if (!primary.addon.done) {
          slots[3] = { iconKind: 'repair', label: `车间${Math.floor(primary.addon.progress * 100)}%`, key: 'KeyC', keyText: 'C', disabled: true, tip: '正在重工厂右侧建造机械车间附件...' };
        }
        slots[5] = makeRallyCmd();
        slots[6] = makeUpgradeCmd('atk', 'W', '武器升级');
        slots[7] = makeUpgradeCmd('arm', 'A', '护甲升级');
      }
      if (['cc', 'barracks', 'factory', 'starport'].includes(primary.type) && primary.queue.length === 0 && !(primary.addon && !primary.addon.done) && !(G.activeResearch && G.activeResearch.bldId === primary.id)) {
        slots[8] = {
          iconKind: 'move', label: '起飞', key: 'KeyL', keyText: 'L',
          tip: '建筑起飞 (Lift Off)：点燃引擎升空转移阵地或跨越悬崖开分矿！',
          fn: () => { if (primary.hp <= 0 || primary.stasisTimer > 0 || primary.underConstruction || (primary.queue && primary.queue.length > 0) || (primary.addon && !primary.addon.done) || (G.activeResearch && G.activeResearch.bldId === primary.id)) { SFX.error(); addAlert('⚠ 建筑生产/研发/建造中无法起飞！', 'warn'); return; } const hadAddon = primary.addon ? ADDON_DEFS[primary.addon.id]?.cn : null; primary.addon = null; primary.lifted = true; primary.isFly = true; primary.state = 'idle'; SFX.liftoff(); addAlert(hadAddon ? `🔌 ${primary.def.cn} 脱离 ${hadAddon} 附件并点火起飞！(Lift Off)` : `${primary.def.cn} 引擎点火起飞！(Lift Off)`, 'info'); updateTopHud(); refreshHud(); }
        };
      }
      if (primary.queue.length > 0) {
        slots[8] = { iconKind: 'cancel', label: '取消', key: 'Escape', keyText: 'ESC', tip: '取消最后一个训练队列并退还资源', fn: () => cancelQueueItem(primary, primary.queue.length - 1) };
      }
      else if (G.activeResearch && G.activeResearch.bldId === primary.id) {
        const r = G.activeResearch;
        slots[8] = { iconKind: 'cancel', label: '取消研发', key: 'Escape', keyText: 'ESC', tip: `取消 ${r.label} Lv.${r.level} 并全额退还 ${r.costM} 矿 / ${r.costG} 气`, fn: () => cancelActiveResearch() };
      }
      if (primary.type === 'bunker') {
        slots[6] = {
          iconKind: 'move', label: `进驻(${primary.cargo.length}/4)`, key: 'KeyL', keyText: 'L', disabled: primary.cargo.length >= 4,
          tip: '进驻附近己方步兵（机枪兵/火蝠/幽灵/医疗兵，最多4人）强化地堡火力！',
          fn: () => {
            let loaded = 0;
            for (let i = G.entities.length - 1; i >= 0 && primary.cargo.length < 4; i--) {
              const u = G.entities[i];
              if (u.team === TEAM_PLAYER && ['marine','firebat','ghost','medic'].includes(u.type) && dist(primary.x, primary.y, u.x, u.y) <= 130) {
                if (loadUnitIntoBunker(primary, u)) loaded++;
              }
            }
            if (loaded > 0) { SFX.order(); addAlert(`地堡已进驻 ${loaded} 名步兵！(当前 ${primary.cargo.length}/4)`, 'info'); refreshHud(); }
            else { SFX.error(); addAlert('附近 130px 内没有可进驻的己方步兵！', 'warn'); }
          }
        };
        slots[7] = {
          iconKind: 'attack', label: '全员撤出', key: 'KeyU', keyText: 'U', disabled: primary.cargo.length === 0,
          tip: '全员撤出地堡 (Unload All)',
          fn: () => {
            const cnt = unloadBunker(primary);
            if (cnt > 0) { SFX.order(); addAlert(`地堡已撤出 ${cnt} 名步兵！`, 'info'); refreshHud(); }
          }
        };
      }
      return slots;
    }

    if (G.buildSubMenu && selList.some(u => u.type === 'drone')) {
      slots[0] = makeBuildCmd('pool', 'S', 'pool');
      slots[1] = makeBuildCmd('hydraden', 'D', 'hydraden');
      slots[2] = makeBuildCmd('refinery', 'E', 'refinery');
      slots[3] = makeBuildCmd('sunken', 'U', 'sunken');
      slots[4] = makeBuildCmd('hatchery', 'H', 'hatchery');
      slots[5] = makeBuildCmd('spore', 'C', 'sunken');
      slots[8] = { iconKind: 'cancel', label: '返回', key: 'Escape', keyText: 'ESC', tip: '返回单位指令菜单', fn: () => { G.buildSubMenu = false; refreshHud(); } };
      return slots;
    }
    if (G.buildSubMenu && selList.some(u => u.type === 'probe')) {
      slots[0] = makeBuildCmd('pylon', 'P', 'pylon');
      slots[1] = makeBuildCmd('gateway', 'G', 'gateway');
      slots[2] = makeBuildCmd('refinery', 'A', 'refinery');
      slots[3] = makeBuildCmd('cannon', 'C', 'cannon');
      slots[4] = makeBuildCmd('nexus', 'N', 'nexus');
      slots[5] = makeBuildCmd('battery', 'B', 'pylon');
      slots[8] = { iconKind: 'cancel', label: '返回', key: 'Escape', keyText: 'ESC', tip: '返回单位指令菜单', fn: () => { G.buildSubMenu = false; refreshHud(); } };
      return slots;
    }
    if (G.buildSubMenu && selList.some(u => u.type === 'scv')) {
      slots[0] = makeBuildCmd('depot', 'S', 'depot');
      slots[1] = makeBuildCmd('barracks', 'B', 'barracks');
      slots[2] = makeBuildCmd('refinery', 'R', 'refinery');
      slots[3] = makeBuildCmd('bunker', 'U', 'bunker');
      slots[4] = makeBuildCmd('factory', 'F', 'factory');
      slots[5] = makeBuildCmd('starport', 'P', 'starport');
      slots[6] = makeBuildCmd('turret', 'E', 'turret');
      slots[7] = makeBuildCmd('cc', 'C', 'cc');
      slots[8] = { iconKind: 'cancel', label: '返回', key: 'Escape', keyText: 'ESC', tip: '返回单位指令菜单', fn: () => { G.buildSubMenu = false; refreshHud(); } };
      return slots;
    }

    slots[0] = { iconKind: 'move', label: '移动', key: 'KeyM', keyText: 'M', active: G.cmdMode === 'move', tip: '移动到指定位置（M+左键 或 直接右键；Shift 可排路径点）', fn: () => { G.cmdMode = G.cmdMode === 'move' ? 'normal' : 'move'; SFX.click(); recordAction(); refreshHud(); } };
    slots[1] = { iconKind: 'stop', label: '停止', key: 'KeyS', keyText: 'S', tip: '停止当前指令 (Stop)', fn: () => { selList.forEach(u => { u.state = 'idle'; u.targetId = null; u.healTargetId = null; u.transportTargetId = null; u.bunkerTargetId = null; u.buildTargetId = null; if (u.landTarget) u.landTarget = null; u.waypoints = []; }); SFX.order(); recordAction(); refreshHud(); } };
    slots[2] = { iconKind: 'attack', label: '攻击', key: 'KeyA', keyText: 'A', active: G.cmdMode === 'attack', tip: '攻击移动：点击后左键指定目标区域，部队沿途自动交火', fn: () => { G.cmdMode = G.cmdMode === 'attack' ? 'normal' : 'attack'; SFX.click(); recordAction(); refreshHud(); } };
    slots[3] = { iconKind: 'patrol', label: '巡逻', key: 'KeyP', keyText: 'P', active: G.cmdMode === 'patrol', tip: '巡逻：点击后左键指定折返点，部队在两点间自动巡逻接战', fn: () => { G.cmdMode = G.cmdMode === 'patrol' ? 'normal' : 'patrol'; SFX.click(); recordAction(); refreshHud(); } };
    slots[4] = { iconKind: 'hold', label: '固守', key: 'KeyH', keyText: 'H', active: selList.length > 0 && selList.every(u => u.state === 'hold'), tip: '原地固守：不追击敌人，只攻击射程内目标（守高地坡道神器）', fn: () => { selList.forEach(u => { if (!u.def.isBuilding) u.state = 'hold'; u.targetId = null; u.healTargetId = null; u.transportTargetId = null; u.bunkerTargetId = null; u.buildTargetId = null; if (u.landTarget) u.landTarget = null; u.waypoints = []; }); SFX.order(); recordAction(); addAlert('⚓ 部队进入原地固守状态 (Hold Position)', 'info'); refreshHud(); } };
    const activeSub = selList[0] ? selList.filter(u => u.type === selList[0].type) : selList;

    if (activeSub.some(u => u.type === 'drone')) {
      slots[6] = { iconKind: 'build', label: '变异建筑', key: 'KeyB', keyText: 'B', tip: '打开异虫变异建筑菜单', fn: () => { G.buildSubMenu = true; SFX.click(); recordAction(); refreshHud(); } };
      slots[7] = {
        iconKind: 'gather', label: '采矿', key: 'KeyG', keyText: 'G', tip: '命令工蜂采集最近晶体矿',
        fn: () => { activeSub.filter(u => u.type === 'drone').forEach(u => { const m = findNearestResource(u.x, u.y, 'mineral'); if (m) { u.state = 'gather'; u.resId = m.id; u.targetId = null; u.transportTargetId = null; u.buildTargetId = null; u.waypoints = []; } }); SFX.order(); recordAction(); }
      };
    }
    if (activeSub.some(u => u.type === 'probe')) {
      slots[6] = { iconKind: 'build', label: '折跃建筑', key: 'KeyB', keyText: 'B', tip: '打开星灵折跃建筑菜单（探机放下即可继续采矿！）', fn: () => { G.buildSubMenu = true; SFX.click(); recordAction(); refreshHud(); } };
      slots[7] = {
        iconKind: 'gather', label: '采矿', key: 'KeyG', keyText: 'G', tip: '命令探机采集最近晶体矿',
        fn: () => { activeSub.filter(u => u.type === 'probe').forEach(u => { const m = findNearestResource(u.x, u.y, 'mineral'); if (m) { u.state = 'gather'; u.resId = m.id; u.targetId = null; u.transportTargetId = null; u.buildTargetId = null; u.waypoints = []; } }); SFX.order(); recordAction(); }
      };
    }
    if (activeSub.some(u => u.type === 'medic')) {
      const med = activeSub.find(u => u.type === 'medic');
      slots[6] = {
        iconKind: 'hold', label: '防护矩阵', key: 'KeyD', keyText: 'D', disabled: med.mp < 40,
        tip: '防护矩阵 (Defensive Matrix)：消耗 40 MP，为附近友军施加 +150 护盾与绿色能量罩！',
        fn: () => {
          const ally = G.entities.find(a => a.team === TEAM_PLAYER && !a.def.isBuilding && a.id !== med.id && dist(med.x, med.y, a.x, a.y) <= 190);
          if (!ally) { SFX.error(); addAlert('附近没有可施加防护矩阵的友军！', 'warn'); return; }
          med.mp -= 40; ally.maxShield = Math.max(ally.maxShield || 0, 150); ally.shield = Math.min(ally.maxShield, (ally.shield || 0) + 150); ally.matrixTimer = 14;
          SFX.warp(); addAlert(`[防护矩阵] 已为 ${ally.def.cn} 附加 +150 临时护盾！`, 'info'); refreshHud();
        }
      };
      slots[7] = {
        iconKind: 'attack', label: '致盲闪光', mpCost: 75, key: 'KeyF', keyText: 'F',
        disabled: med.mp < 75, active: G.cmdMode === 'flare',
        tip: '致盲闪光弹 (Optical Flare)：消耗 75 MP，永久致盲目标敌军并剥夺其反隐侦测能力！',
        fn: () => { G.cmdMode = G.cmdMode === 'flare' ? 'normal' : 'flare'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[8] = {
        iconKind: 'hold', label: '净化驱散', mpCost: 50, key: 'KeyR', keyText: 'R',
        disabled: med.mp < 50, active: G.cmdMode === 'restoration',
        tip: '净化驱散 (Restoration)：消耗 50 MP，清除目标友军的辐射、锁定、诱捕、静止、致盲与寄生状态！',
        fn: () => { G.cmdMode = G.cmdMode === 'restoration' ? 'normal' : 'restoration'; SFX.click(); recordAction(); refreshHud(); }
      };
    }
    if (activeSub.some(u => u.type === 'overlord')) {
      const ov = activeSub.find(u => u.type === 'overlord');
      const ready = ov.plagueCd <= 0;
      const swReady = ov.swarmCd <= 0;
      slots[7] = {
        iconKind: 'hold', label: swReady ? '黑暗虫群' : `${Math.ceil(ov.swarmCd)}s`, key: 'KeyW', keyText: 'W',
        disabled: !swReady, active: G.cmdMode === 'swarm',
        tip: '黑暗虫群 (Dark Swarm)：释放 9 秒橙色虫雾，雾内单位完全免疫一切远程火力！(冷却20秒)',
        fn: () => { G.cmdMode = G.cmdMode === 'swarm' ? 'normal' : 'swarm'; SFX.click(); refreshHud(); }
      };
      slots[6] = {
        iconKind: 'attack', label: ready ? '瘟疫毒云' : `${Math.ceil(ov.plagueCd)}s`, key: 'KeyQ', keyText: 'Q',
        disabled: !ready, active: G.cmdMode === 'plague',
        tip: '异虫瘟疫 (Plague)：点击敌方集群释放 5 秒强酸血雾，将范围内敌军血量腐蚀至 1！(冷却18秒)',
        fn: () => { G.cmdMode = G.cmdMode === 'plague' ? 'normal' : 'plague'; SFX.click(); refreshHud(); }
      };
    }
    if (activeSub.some(u => u.def.flying && u.def.transportCap)) {
      const ds = activeSub.find(u => u.def.flying && u.def.transportCap);
      slots[6] = {
        iconKind: 'move', label: `装载(${ds.cargo.length}/6)`, key: 'KeyL', keyText: 'L', disabled: ds.cargo.length >= 6,
        tip: '装载附近己方地面部队（最多 6 人/含攻城坦克）以便跨崖空投！',
        fn: () => {
          if (ds.stasisTimer > 0 || ds.lockdownTimer > 0) { SFX.error(); addAlert('运输机处于冰封/锁定状态，无法装载！', 'warn'); return; }
          let loaded = 0;
          for (let i = G.entities.length - 1; i >= 0 && ds.cargo.length < ds.def.transportCap; i--) {
            const u = G.entities[i];
            if (u.team === TEAM_PLAYER && u.hp > 0 && !u.def.isBuilding && !u.def.flying && !u.sieged && !u.burrowed && !u.isHallucination && !(u.stasisTimer > 0) && u.id !== ds.id && dist(ds.x, ds.y, u.x, u.y) <= 130) {
              ds.cargo.push(u); G.selectedIds.delete(u.id); G.entities.splice(i, 1); loaded++;
            }
          }
          if (loaded > 0) { SFX.order(); addAlert(`运输机已装载 ${loaded} 名部队！(当前 ${ds.cargo.length}/6)`, 'info'); refreshHud(); }
          else { SFX.error(); addAlert('附近 130px 内没有可装载的地面单位！', 'warn'); }
        }
      };
      slots[7] = {
        iconKind: 'attack', label: '空投卸载', key: 'KeyU', keyText: 'U', disabled: ds.cargo.length === 0,
        tip: '空投卸载 (Unload All)：在当前位置释放所有机载部队（不可在悬崖上卸载）',
        fn: () => {
          if (ds.stasisTimer > 0 || ds.lockdownTimer > 0) { SFX.error(); addAlert('运输机处于冰封/锁定状态，无法空投卸载！', 'warn'); return; }
          if (isCliffBlocked(ds.x, ds.y)) { SFX.error(); addAlert('悬崖上无法空投！请飞到平地卸载', 'warn'); return; }
          const cnt = ds.cargo.length;
          ds.cargo.forEach((u, idx) => {
            const ang = (idx / Math.max(1, cnt)) * Math.PI * 2;
            u.x = clamp(ds.x + Math.cos(ang) * 28, 24, MAP_W - 24);
            u.y = clamp(ds.y + Math.sin(ang) * 28, 24, MAP_H - 24);
            u.state = 'idle'; G.entities.push(u);
          });
          ds.cargo = []; ds.unloadFlash = 0.55; SFX.ready();
          addAlert(`[空投完成] 已成功空投 ${cnt} 名突击部队！`, 'info'); refreshHud();
        }
      };
    }
    if (activeSub.some(u => u.type === 'vulture')) {
      const vuls = activeSub.filter(u => u.type === 'vulture');
      const totalMines = vuls.reduce((s, u) => s + (u.minesLeft || 0), 0);
      const canPlant = vuls.some(u => (u.minesLeft || 0) > 0 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
      slots[6] = {
        iconKind: 'attack', label: `蜘蛛雷(${totalMines})`, key: 'KeyI', keyText: 'I', disabled: !canPlant,
        tip: '埋设蜘蛛雷 (Spider Mine)：敌方地面单位靠近时自动钻出追击并造成 110 范围爆炸伤害！',
        fn: () => {
          const v = activeSub.find(u => u.type === 'vulture' && u.minesLeft > 0 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
          if (!v) { SFX.error(); return; }
          v.minesLeft--; v.mineDeployTimer = 0.55;
          const mx = v.x + (Math.random()-0.5)*14, my = v.y + (Math.random()-0.5)*14;
          G.mines.push({ x: mx, y: my, team: TEAM_PLAYER, triggered: false, targetId: null });
          G.ripples.push({ x: mx, y: my, t: 0, maxT: 0.4, color: '#ffe058', maxR: 22 });
          SFX.burrow(); addAlert(`秃鹫战车已埋设蜘蛛雷！(剩余 ${v.minesLeft})`, 'info'); refreshHud();
        }
      };
    }
    if (activeSub.some(u => u.type === 'templar')) {
      const ht = activeSub.find(u => u.type === 'templar');
      const htCount = activeSub.filter(u => u.type === 'templar').length;
      slots[6] = {
        iconKind: 'attack', label: '灵能风暴', mpCost: 75, key: 'KeyT', keyText: 'T', disabled: ht.mp < 75, active: G.cmdMode === 'storm',
        tip: '灵能风暴 (Psionic Storm)：消耗 75 MP，召唤 4 秒高能雷暴融化成群敌军！',
        fn: () => { G.cmdMode = G.cmdMode === 'storm' ? 'normal' : 'storm'; SFX.click(); refreshHud(); }
      };
      slots[5] = {
        iconKind: 'hold', label: '冰冻力场', mpCost: 60, key: 'KeyF', keyText: 'F', disabled: ht.mp < 60, active: G.cmdMode === 'stasis',
        tip: '冰冻力场 (Stasis Field)：消耗 60 MP，将目标区域敌军冰封在水晶力场中 6 秒无法行动！',
        fn: () => { G.cmdMode = G.cmdMode === 'stasis' ? 'normal' : 'stasis'; SFX.click(); refreshHud(); }
      };
      slots[7] = {
        iconKind: 'archon', label: '合体执政官', key: 'KeyR', keyText: 'R', disabled: htCount < 2,
        tip: '执政官合体 (Archon Warp)：选中至少 2 名高阶圣堂武士，融合为 360 护盾强力范围输出执政官！',
        fn: () => {
          const hts = activeSub.filter(u => u.type === 'templar' && !u.isHallucination && !(u.stasisTimer > 0) && u.hp > 0);
          if (hts.length < 2) { SFX.error(); addAlert('需要同时选中至少 2 名高阶圣堂武士！', 'warn'); return; }
          const a = hts[0], b = hts[1];
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          a.hp = 0; b.hp = 0;
          const ar = spawnEntity('archon', mx, my, TEAM_PLAYER);
          G.selectedIds.delete(a.id); G.selectedIds.delete(b.id); G.selectedIds.add(ar.id);
          G.ripples.push({ x: mx, y: my, t: 0, maxT: 0.9, color: '#60f8ff', maxR: 60 });
          SFX.warp(); SFX.speak('Power overwhelming');
          addAlert('[合体完成] 执政官降临！(Power overwhelming!)', 'info'); refreshHud();
        }
      };
      slots[8] = {
        iconKind: 'upgrade', label: '幻象分身', mpCost: 100, key: 'KeyU', keyText: 'U',
        disabled: ht.mp < 100, active: G.cmdMode === 'hallucination',
        tip: '幻象分身 (Hallucination)：消耗 100 MP，为目标友军制造 2 个持续 30 秒的全息幻象（无伤害、承伤 2 倍）！',
        fn: () => { G.cmdMode = G.cmdMode === 'hallucination' ? 'normal' : 'hallucination'; SFX.click(); recordAction(); refreshHud(); }
      };
    }
    if (activeSub.some(u => u.type === 'carrier')) {
      const carriers = activeSub.filter(u => u.type === 'carrier');
      const car = carriers.slice().sort((a, b) => (a.interceptors || 0) - (b.interceptors || 0))[0];
      slots[5] = {
        iconKind: 'attack', label: `截击机(${car.interceptors || 0}/8)`, minCost: 25, gasCost: 0, key: 'KeyI', keyText: 'I',
        disabled: (car.interceptors || 0) >= 8 || G.minerals < 25,
        tip: '制造截击机 (Build Interceptor)：消耗 25 晶体矿，每架+6火力（多选航母自动补齐最少者，上限8架）',
        fn: () => {
          const tgtCar = carriers.slice().sort((a, b) => (a.interceptors || 0) - (b.interceptors || 0))[0];
          if (!tgtCar || (tgtCar.interceptors || 0) >= 8) { SFX.error(); return; }
          if (G.minerals < 25) { SFX.error(); addAlert('晶体矿不足 25！', 'warn'); return; }
          G.minerals -= 25; tgtCar.interceptors = (tgtCar.interceptors || 0) + 1;
          SFX.warp(); recordAction(); refreshHud();
        }
      };
      const recReady = car.recallCd <= 0;
      slots[6] = {
        iconKind: 'gateway', label: recReady ? '集体召回' : `${Math.ceil(car.recallCd)}s`, key: 'KeyE', keyText: 'E',
        disabled: !recReady,
        tip: '集体召回 (Mass Recall)：将己方最多 8 名地面主力瞬间折跃传送到航母下方空降奇袭！(冷却22秒)',
        fn: () => {
          if (isCliffBlocked(car.x, car.y)) { SFX.error(); addAlert('悬崖上无法执行集体召回！请飞到平地', 'warn'); return; }
          const ground = G.entities
            .filter(u => u.team === TEAM_PLAYER && !u.def.isBuilding && !u.def.flying && !u.def.worker && dist(u.x, u.y, car.x, car.y) > 90)
            .sort((a, b) => dist(a.x, a.y, car.x, car.y) - dist(b.x, b.y, car.x, car.y))
            .slice(0, 8);
          if (ground.length === 0) { SFX.error(); addAlert('没有可召回的地面战斗部队！', 'warn'); return; }
          car.recallCd = 22;
          ground.forEach((u, idx) => {
            const ang = (idx / ground.length) * Math.PI * 2;
            u.x = clamp(car.x + Math.cos(ang) * 34, 24, MAP_W - 24);
            u.y = clamp(car.y + Math.sin(ang) * 34, 24, MAP_H - 24);
            u.state = 'attackMove'; u.tx = u.x; u.ty = u.y;
          });
          G.ripples.push({ x: car.x, y: car.y, t: 0, maxT: 1.0, color: '#58f4ff', maxR: 78 });
          SFX.warp(); SFX.speak('Recall complete');
          addAlert(`[集体召回] 已瞬间折跃 ${ground.length} 名星灵主力降临战场！`, 'info'); refreshHud();
        }
      };
      const ready = car.stormCd <= 0;
      slots[7] = {
        iconKind: 'attack', label: ready ? '灵能风暴' : `${Math.ceil(car.stormCd)}s`, key: 'KeyT', keyText: 'T',
        disabled: !ready, active: G.cmdMode === 'storm',
        tip: '灵能风暴 (Psionic Storm)：点击目标区域召唤 4 秒毁灭雷暴，融化成群异虫！',
        fn: () => { G.cmdMode = G.cmdMode === 'storm' ? 'normal' : 'storm'; SFX.click(); recordAction(); refreshHud(); }
      };
    }
    if (activeSub.some(u => u.type === 'scv')) {
      slots[5] = { iconKind: 'repair', label: '维修', key: 'KeyR', keyText: 'R', active: G.cmdMode === 'repair', tip: '维修受损的人族建筑或机械单位（点击目标）', fn: () => { G.cmdMode = G.cmdMode === 'repair' ? 'normal' : 'repair'; SFX.click(); recordAction(); refreshHud(); } };
      slots[6] = { iconKind: 'build', label: '建造', key: 'KeyB', keyText: 'B', tip: '打开人族建筑菜单', fn: () => { G.buildSubMenu = true; SFX.click(); recordAction(); refreshHud(); } };
      slots[7] = {
        iconKind: 'gather', label: '采矿', key: 'KeyG', keyText: 'G', tip: '命令 SCV 采集最近晶体矿',
        fn: () => {
          activeSub.filter(u => u.type === 'scv').forEach(u => {
            const m = findNearestResource(u.x, u.y, 'mineral');
            if (m) { u.state = 'gather'; u.resId = m.id; }
          });
          SFX.order(); recordAction();
        }
      };
    }

    if (activeSub.some(u => u.def.bio)) {
      slots[6] = {
        iconKind: 'stim', label: '兴奋剂', key: 'KeyT', keyText: 'T',
        tip: '使用兴奋剂 (Stimpack)：消耗 10 HP，10秒内攻速与移速提升 +60%！',
        fn: () => triggerStimpack(selList)
      };
    }

    if (activeSub.some(u => u.type === 'zergling' || u.type === 'hydralisk' || u.type === 'lurker')) {
      const anyBur = activeSub.some(u => u.burrowed);
      slots[6] = {
        iconKind: 'hold', label: anyBur ? '钻出地面' : '潜地埋伏', key: 'KeyU', keyText: 'U', active: anyBur,
        tip: '异虫潜地 (Burrow)：钻入地下隐身伏击并加速回血，再次按下钻出地面突袭！',
        fn: () => {
          const next = !anyBur;
          activeSub.filter(u => (u.type === 'zergling' || u.type === 'hydralisk' || u.type === 'lurker') && !(u.stasisTimer > 0)).forEach(u => { u.burrowed = next; u.state = 'idle'; u.waypoints = []; u.targetId = null; });
          SFX.burrow(); addAlert(next ? '异虫已潜入地下隐蔽！(Burrowed)' : '异虫破土而出发起突袭！', 'info'); refreshHud();
        }
      };
    }
    if (activeSub.some(u => u.type === 'wraith')) {
      const wr = activeSub.find(u => u.type === 'wraith');
      slots[5] = {
        iconKind: 'cloak', label: wr.cloakTimer > 0 ? '显形' : '隐形力场', mpCost: wr.cloakTimer > 0 ? 0 : 25, key: 'KeyC', keyText: 'C',
        disabled: wr.cloakTimer <= 0 && wr.mp < 25, active: wr.cloakTimer > 0,
        tip: '隐形力场 (Cloaking Field)：消耗 25 MP 使幽灵战机隐身 12 秒！',
        fn: () => {
          if (wr.cloakTimer > 0) { wr.cloakTimer = 0; addAlert('幽灵战机已解除隐形。', 'info'); }
          else if (wr.mp >= 25) { wr.mp -= 25; wr.cloakTimer = 12; SFX.cloak(); addAlert('幽灵战机已开启隐形力场！', 'ok'); }
          recordAction(); refreshHud();
        }
      };
    }

    if (activeSub.some(u => u.type === 'ghost')) {
      const gh = activeSub.find(u => u.type === 'ghost');
      slots[5] = {
        iconKind: 'ghost', label: gh.cloakTimer > 0 ? '隐形中' : '隐形', key: 'KeyC', keyText: 'C',
        active: gh.cloakTimer > 0,
        tip: '启动光学隐形 (Cloak)：12 秒内异虫无法侦测并攻击幽灵特工！',
        fn: () => {
          activeSub.filter(u => u.type === 'ghost').forEach(u => { u.cloakTimer = 12; });
          SFX.cloak(); addAlert('幽灵特工已启动光学隐形！(Cloak Engaged)', 'info'); refreshHud();
        }
      };
      const empReady = gh.empCd <= 0;
      slots[6] = {
        iconKind: 'patrol', label: empReady ? 'EMP脉冲' : `${Math.ceil(gh.empCd)}s`, key: 'KeyE', keyText: 'E',
        disabled: !empReady, active: G.cmdMode === 'emp',
        tip: 'EMP 电磁脉冲波：瞬间清零目标区域所有敌军（尤其是星灵/执政官）的能量护盾与 MP！(冷却16秒)',
        fn: () => { G.cmdMode = G.cmdMode === 'emp' ? 'normal' : 'emp'; SFX.click(); refreshHud(); }
      };
      const nukeReady = G.nukeCd <= 0;
      slots[7] = {
        iconKind: 'attack', label: nukeReady ? '核弹打击' : `${Math.ceil(G.nukeCd)}s`, key: 'KeyN', keyText: 'N',
        disabled: !nukeReady, active: G.cmdMode === 'nuke',
        tip: '战术核打击 (Nuclear Strike)：消耗 100 矿 / 100 气，3.5 秒后对目标区域造成 500 点毁灭性核爆！',
        fn: () => { G.cmdMode = G.cmdMode === 'nuke' ? 'normal' : 'nuke'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[8] = {
        iconKind: 'hold', label: '机械锁定', mpCost: 100, key: 'KeyO', keyText: 'O',
        disabled: gh.mp < 100, active: G.cmdMode === 'lockdown',
        tip: '机械锁定 (Lockdown)：消耗 100 MP，瘫痪目标敌方机械单位 10 秒（期间可被攻击）！',
        fn: () => { G.cmdMode = G.cmdMode === 'lockdown' ? 'normal' : 'lockdown'; SFX.click(); recordAction(); refreshHud(); }
      };
    }

    if (activeSub.some(u => ['zergling', 'hydralisk', 'defiler'].includes(u.type))) {
      const bz = activeSub.filter(u => ['zergling', 'hydralisk', 'defiler'].includes(u.type));
      const anyBur = bz.some(u => u.burrowed);
      slots[8] = {
        iconKind: 'hold', label: anyBur ? '钻出地面' : '潜地隐身', key: 'KeyB', keyText: 'B',
        active: anyBur,
        tip: '潜地 (Burrow)：钻入地下进入隐身状态并加速回血，需反隐单位才能侦测！',
        fn: () => {
          const nextState = !anyBur;
          bz.filter(u => !(u.stasisTimer > 0)).forEach(u => { u.burrowed = nextState; u.state = 'idle'; u.waypoints = []; u.targetId = null; });
          SFX.click(); recordAction(); addAlert(nextState ? '异虫单位已潜地隐身！' : '异虫单位已钻出地面！', 'info'); refreshHud();
        }
      };
    }

    if (activeSub.some(u => u.type === 'mutalisk')) {
      const muta = activeSub.find(u => u.type === 'mutalisk');
      slots[5] = {
        iconKind: 'mutalisk', label: '变守护者', key: 'KeyG', keyText: 'G',
        disabled: G.minerals < 50 || G.gas < 100,
        tip: '变异为守护者 (Morph to Guardian)：消耗 50 矿 / 100 气，进化为 285px 超远对地攻城空军！',
        fn: () => {
          if (G.minerals < 50 || G.gas < 100) { SFX.error(); addAlert('变异守护者需要 50 矿 / 100 气！', 'warn'); return; }
          G.minerals -= 50; G.gas -= 100;
          const x = muta.x, y = muta.y, team = muta.team;
          muta.hp = 0; G.selectedIds.delete(muta.id);
          const g = spawnEntity('guardian', x, y, team);
          G.selectedIds.add(g.id);
          G.ripples.push({ x, y, t: 0, maxT: 0.7, color: '#d868ff', maxR: 46 });
          SFX.ready(); recordAction(); addAlert('飞龙已变异为守护者 (285px 对地攻城)！', 'ok'); refreshHud();
        }
      };
      slots[6] = {
        iconKind: 'mutalisk', label: '变吞噬者', key: 'KeyD', keyText: 'D',
        disabled: G.minerals < 150 || G.gas < 50,
        tip: '变异为吞噬者 (Morph to Devourer)：消耗 150 矿 / 50 气，进化为 250 HP 重甲对空溅射空军！',
        fn: () => {
          if (G.minerals < 150 || G.gas < 50) { SFX.error(); addAlert('变异吞噬者需要 150 矿 / 50 气！', 'warn'); return; }
          G.minerals -= 150; G.gas -= 50;
          const x = muta.x, y = muta.y, team = muta.team;
          muta.hp = 0; G.selectedIds.delete(muta.id);
          const dv = spawnEntity('devourer', x, y, team);
          G.selectedIds.add(dv.id);
          G.ripples.push({ x, y, t: 0, maxT: 0.7, color: '#58ff68', maxR: 46 });
          SFX.ready(); recordAction(); addAlert('飞龙已变异为吞噬者 (250 HP 对空腐蚀溅射)！', 'ok'); refreshHud();
        }
      };
    }

    if (activeSub.some(u => u.type === 'queen')) {
      const qn = activeSub.find(u => u.type === 'queen');
      slots[5] = {
        iconKind: 'hold', label: '诱捕减速', mpCost: 75, key: 'KeyE', keyText: 'E',
        disabled: qn.mp < 75, active: G.cmdMode === 'ensnare',
        tip: '诱捕 (Ensnare)：消耗 75 MP，使目标 90px 范围内敌军移速减半 10 秒！',
        fn: () => { G.cmdMode = G.cmdMode === 'ensnare' ? 'normal' : 'ensnare'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[6] = {
        iconKind: 'patrol', label: '寄生视野', mpCost: 75, key: 'KeyR', keyText: 'R',
        disabled: qn.mp < 75, active: G.cmdMode === 'parasite',
        tip: '寄生 (Parasite)：消耗 75 MP，感染敌军并永久共享其周围视野！',
        fn: () => { G.cmdMode = G.cmdMode === 'parasite' ? 'normal' : 'parasite'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[7] = {
        iconKind: 'attack', label: '孵化寄生虫', mpCost: 150, key: 'KeyB', keyText: 'B',
        disabled: qn.mp < 150, active: G.cmdMode === 'broodling',
        tip: '孵化寄生虫 (Spawn Broodling)：消耗 150 MP，秒杀敌方非首领地面单位并孵化 2 只友方寄生虫 (25s)！',
        fn: () => { G.cmdMode = G.cmdMode === 'broodling' ? 'normal' : 'broodling'; SFX.click(); recordAction(); refreshHud(); }
      };
    }

    if (activeSub.some(u => u.type === 'defiler')) {
      const df = activeSub.find(u => u.type === 'defiler');
      slots[5] = {
        iconKind: 'hold', label: '黑暗虫群', mpCost: 100, key: 'KeyW', keyText: 'W',
        disabled: df.mp < 100, active: G.cmdMode === 'swarm',
        tip: '黑暗虫群 (Dark Swarm)：消耗 100 MP，在目标区域生成阻挡远程伤害的橙色虫云！',
        fn: () => { G.cmdMode = G.cmdMode === 'swarm' ? 'normal' : 'swarm'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[6] = {
        iconKind: 'attack', label: '瘟疫', mpCost: 150, key: 'KeyG', keyText: 'G',
        disabled: df.mp < 150, active: G.cmdMode === 'plague',
        tip: '瘟疫 (Plague)：消耗 150 MP，使目标区域敌军持续失血至 1 HP！',
        fn: () => { G.cmdMode = G.cmdMode === 'plague' ? 'normal' : 'plague'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[7] = {
        iconKind: 'patrol', label: '吞噬(+50)', key: 'KeyC', keyText: 'C',
        disabled: df.mp >= (df.def.maxMp || 200), active: G.cmdMode === 'consume',
        tip: '吞噬 (Consume)：吞噬一名友方跳虫以立即恢复 +50 MP！',
        fn: () => { G.cmdMode = G.cmdMode === 'consume' ? 'normal' : 'consume'; SFX.click(); recordAction(); refreshHud(); }
      };
    }

    if (activeSub.filter(u => u.type === 'darktemplar' && !u.isHallucination && !(u.stasisTimer > 0) && u.hp > 0).length >= 2) {
      const dts = activeSub.filter(u => u.type === 'darktemplar' && !u.isHallucination && !(u.stasisTimer > 0) && u.hp > 0);
      slots[5] = {
        iconKind: 'upgrade', label: '合体黑执政', key: 'KeyR', keyText: 'R',
        tip: '合体黑暗执政官 (Dark Archon Warp)：融合 2 名黑暗圣堂武士，诞生掌控反噬/心控/精神风暴的黑暗执政官！',
        fn: () => {
          const a = dts[0], b = dts[1];
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, team = a.team;
          a.hp = 0; b.hp = 0; G.selectedIds.delete(a.id); G.selectedIds.delete(b.id);
          const da = spawnEntity('darkarchon', mx, my, team);
          G.selectedIds.add(da.id);
          G.ripples.push({ x: mx, y: my, t: 0, maxT: 0.75, color: '#ff3878', maxR: 54 });
          SFX.stasis(); recordAction(); addAlert('两名黑暗圣堂已合体为黑暗执政官！', 'ok'); refreshHud();
        }
      };
    }

    if (activeSub.some(u => u.type === 'darkarchon')) {
      const da = activeSub.find(u => u.type === 'darkarchon');
      slots[5] = {
        iconKind: 'attack', label: '能量反噬', mpCost: 50, key: 'KeyF', keyText: 'F',
        disabled: da.mp < 50, active: G.cmdMode === 'feedback',
        tip: '能量反噬 (Feedback)：消耗 50 MP，抽干敌方法师全部能量并造成等额伤害！',
        fn: () => { G.cmdMode = G.cmdMode === 'feedback' ? 'normal' : 'feedback'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[6] = {
        iconKind: 'patrol', label: '心灵控制', mpCost: 150, key: 'KeyC', keyText: 'C',
        disabled: da.mp < 150, active: G.cmdMode === 'mindcontrol',
        tip: '心灵控制 (Mind Control)：消耗 150 MP 并清空自身护盾，永久夺取目标敌方单位控制权！',
        fn: () => { G.cmdMode = G.cmdMode === 'mindcontrol' ? 'normal' : 'mindcontrol'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[7] = {
        iconKind: 'hold', label: '精神风暴', mpCost: 100, key: 'KeyL', keyText: 'L',
        disabled: da.mp < 100, active: G.cmdMode === 'maelstrom',
        tip: '精神风暴 (Maelstrom)：消耗 100 MP，瘫痪目标 85px 范围内敌方生物单位 5 秒！',
        fn: () => { G.cmdMode = G.cmdMode === 'maelstrom' ? 'normal' : 'maelstrom'; SFX.click(); recordAction(); refreshHud(); }
      };
    }

    if (activeSub.some(u => u.type === 'corsair')) {
      const cs = activeSub.find(u => u.type === 'corsair');
      slots[5] = {
        iconKind: 'hold', label: '干扰网', mpCost: 125, key: 'KeyD', keyText: 'D',
        disabled: cs.mp < 125, active: G.cmdMode === 'dweb',
        tip: '干扰网 (Disruption Web)：消耗 125 MP，在目标 95px 区域铺设 10 秒电磁干扰网，使网内地面单位与建筑无法开火！',
        fn: () => { G.cmdMode = G.cmdMode === 'dweb' ? 'normal' : 'dweb'; SFX.click(); recordAction(); refreshHud(); }
      };
    }

    if (activeSub.some(u => u.type === 'arbiter')) {
      const arb = activeSub.find(u => u.type === 'arbiter');
      slots[5] = {
        iconKind: 'hold', label: '静止力场', mpCost: 100, key: 'KeyT', keyText: 'T',
        disabled: arb.mp < 100, active: G.cmdMode === 'stasis',
        tip: '静止力场 (Stasis Field)：消耗 100 MP，冰封目标 90px 范围内所有单位 8 秒！',
        fn: () => { G.cmdMode = G.cmdMode === 'stasis' ? 'normal' : 'stasis'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[6] = {
        iconKind: 'patrol', label: '群体召回', mpCost: 150, key: 'KeyR', keyText: 'R',
        disabled: arb.mp < 150, active: G.cmdMode === 'arbiter_recall',
        tip: '群体召回 (Recall)：消耗 150 MP，将目标 120px 内的友军传送至仲裁者位置！',
        fn: () => { G.cmdMode = G.cmdMode === 'arbiter_recall' ? 'normal' : 'arbiter_recall'; SFX.click(); recordAction(); refreshHud(); }
      };
    }

    if (activeSub.some(u => u.type === 'vessel')) {
      const sv = activeSub.find(u => u.type === 'vessel');
      slots[5] = {
        iconKind: 'hold', label: '防御矩阵', mpCost: 50, key: 'KeyD', keyText: 'D',
        disabled: sv.mp < 50, active: G.cmdMode === 'matrix',
        tip: '防御矩阵 (Defensive Matrix)：消耗 50 MP，点击友军施加 +250 临时护盾 14 秒！',
        fn: () => { G.cmdMode = G.cmdMode === 'matrix' ? 'normal' : 'matrix'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[6] = {
        iconKind: 'attack', label: '辐射毒云', mpCost: 75, key: 'KeyI', keyText: 'I',
        disabled: sv.mp < 75, active: G.cmdMode === 'irradiate',
        tip: '辐射 (Irradiate)：消耗 75 MP，点击敌方生物单位造成 9 秒 24/s 范围生物辐射！',
        fn: () => { G.cmdMode = G.cmdMode === 'irradiate' ? 'normal' : 'irradiate'; SFX.click(); recordAction(); refreshHud(); }
      };
      slots[7] = {
        iconKind: 'patrol', label: 'EMP震荡波', mpCost: 100, key: 'KeyE', keyText: 'E',
        disabled: sv.mp < 100, active: G.cmdMode === 'vessel_emp',
        tip: 'EMP 震荡波 (EMP Shockwave)：消耗 100 MP，清零目标 110px 范围内所有单位护盾与能量！',
        fn: () => { G.cmdMode = G.cmdMode === 'vessel_emp' ? 'normal' : 'vessel_emp'; SFX.click(); recordAction(); refreshHud(); }
      };
    }

    if (activeSub.some(u => u.type === 'battlecruiser')) {
      const bc = activeSub.find(u => u.type === 'battlecruiser');
      const ready = bc.yamatoCd <= 0;
      slots[8] = {
        iconKind: 'attack', label: ready ? '大和炮' : `${Math.ceil(bc.yamatoCd)}s`, key: 'KeyY', keyText: 'Y',
        disabled: !ready, active: G.cmdMode === 'yamato',
        tip: '大和炮 (Yamato Cannon)：点击敌方目标发射 260 点高能等离子毁灭光束！(冷却16秒)',
        fn: () => { G.cmdMode = G.cmdMode === 'yamato' ? 'normal' : 'yamato'; SFX.click(); recordAction(); refreshHud(); }
      };
    }

    if (activeSub.some(u => u.type === 'tank')) {
      const tanks = activeSub.filter(u => u.type === 'tank');
      const anySieged = tanks.some(u => u.sieged);
      const readyTanks = tanks.filter(u => u.siegeTrans <= 0 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
      const anyTrans = tanks.some(u => u.siegeTrans > 0);
      slots[7] = {
        iconKind: 'siege', label: (readyTanks.length === 0 && anyTrans) ? '变形中' : (anySieged ? '机动' : '架设'), key: 'KeyO', keyText: 'O', active: anySieged, disabled: readyTanks.length === 0,
        tip: '切换攻城模式：固定机身，射程大幅提升并造成 70 点范围溅射伤害',
        fn: () => toggleSiegeMode(selList)
      };
    }
    if (selList.length >= 2 && !slots[7]) {
      slots[7] = { iconKind: 'move', label: '散阵', key: 'KeyX', keyText: 'X', tip: '战术散阵 (Scatter)：将选中部队向外辐射分散，躲避灵能风暴/坦克溅射', fn: () => scatterSelectedUnits() };
    }
    return slots;
  }

  function makeTrainCmd(unitType, keyLetter, iconKind) {
    const d = DEFS[unitType];
    const sel0 = [...G.selectedIds].map(getEntity).find(Boolean);
    const noLarva = sel0 && sel0.type === 'hatchery' && (sel0.larvaCount || 0) <= 0;
    const unpowered = sel0 && sel0.def.isBuilding && sel0.def.protoss && !isBuildingPowered(sel0);
    const frozen = sel0 && sel0.stasisTimer > 0;
    const qFull = sel0 && sel0.def.isBuilding && sel0.type !== 'hatchery' && Array.isArray(sel0.queue) && sel0.queue.length >= 5;
    const spd = sel0 ? getBuildingProdSpeed(sel0) : 1;
    const effTime = ((d.buildTime || 6) / spd).toFixed(1);
    const timeTxt = spd > 1.01 ? ` · 耗时 ${effTime}s (原${(d.buildTime || 6).toFixed(1)}s ×${spd.toFixed(2)})` : ` · 耗时 ${(d.buildTime || 6).toFixed(1)}s`;
    const disReason = frozen ? '（❄ 冰封中）' : unpowered ? '（⚡ 未供能：需水晶塔）' : noLarva ? '（⚠ 幼虫耗尽）' : qFull ? '（队列已满 5/5）' : '';
    return { iconKind, label: d.cn.slice(0, 4), minCost: d.minCost, gasCost: d.gasCost, key: 'Key' + keyLetter, keyText: keyLetter, disabled: noLarva || unpowered || frozen || qFull, tip: `训练 ${d.cn}：${d.minCost} 矿` + (d.gasCost ? ` · ${d.gasCost} 气` : '') + ` · ${d.supply} 人口` + timeTxt + disReason, fn: () => queueUnitTraining(unitType) };
  }
  function makeUpgradeCmd(kind, keyLetter, label) {
    const lore = getRaceUpgradeLore(kind, G.race);
    const loreName = lore.cn;
    const lvl = G.upgrades[kind];
    const maxed = lvl >= 3;
    const busy = !!G.activeResearch;
    const isThis = busy && G.activeResearch.kind === kind;
    const costM = 100 + lvl * 75, costG = 75 + lvl * 50;
    const dur = 5.5 + lvl * 2.0;
    return {
      iconKind: 'upgrade', label: maxed ? '已满级' : isThis ? '研发中' : `${label}${lvl + 1}`, key: 'Key' + keyLetter, keyText: keyLetter, disabled: maxed || busy, active: isThis,
      tip: maxed ? `${loreName} (${lore.en}) 已达最高 Lv.3` : isThis ? `正在研发 ${loreName} Lv.${lvl + 1}...` : busy ? `正在研发 ${G.activeResearch.label}，请等待完成` : `研发 ${loreName} (${lore.en}) Lv.${lvl + 1}：${costM} 矿 · ${costG} 气 · 耗时 ${dur.toFixed(1)}s（全军永久生效）`,
      fn: () => {
        if (G.activeResearch) { SFX.error(); addAlert(`正在研发 ${G.activeResearch.label}，请等待完成！`, 'warn'); return; }
        if (G.upgrades[kind] >= 3) { SFX.error(); return; }
        const bld = [...G.selectedIds].map(getEntity).find(b => b && b.team === TEAM_PLAYER && b.def.isBuilding && b.hp > 0 && !b.underConstruction && !b.lifted && !(b.stasisTimer > 0) && isBuildingPowered(b));
        if (!bld) { SFX.error(); addAlert('建筑未供能、浮空或处于冰封状态，无法启动科技研发！', 'warn'); return; }
        if (G.minerals < costM || G.gas < costG) { SFX.error(); addAlert(`升级 ${loreName} 需要 ${costM} 矿 / ${costG} 气！`, 'warn'); return; }
        G.minerals -= costM; G.gas -= costG;
        G.activeResearch = { kind, label: loreName, enLabel: lore.en, level: lvl + 1, progress: 0, duration: dur, costM, costG, bldId: bld.id };
        SFX.click(); recordAction();
        addAlert(`🔬 开始研发：${loreName} (${lore.en}) Lv.${lvl + 1}（预计 ${dur.toFixed(1)}s）`, 'info');
        refreshHud(); updateTopHud();
      }
    };
  }
  function updateActiveResearch(dt) {
    const r = G.activeResearch;
    if (!r) return;
    if (r.bldId) {
      const rb = getEntity(r.bldId);
      if (!rb || rb.hp <= 0) { const rM = Math.floor((r.costM || 0) * 0.75), rG = Math.floor((r.costG || 0) * 0.75); G.minerals += rM; G.gas += rG; G.activeResearch = null; updateTopHud(); addAlert(`⚠ 研发建筑已被摧毁，科技研发中断（按原作规则退还 75%：${rM}矿${rG ? "/" + rG + "气" : ""}）！`, "warn"); return; }
      if (rb.lifted || rb.stasisTimer > 0 || !isBuildingPowered(rb)) return;
    }
    const speedMult = (G.cheats.fast ? 5 : 1) * (G.chronoTimer > 0 && G.race === 'protoss' ? 2.2 : 1);
    r.progress += dt * speedMult;
    if (r.progress >= r.duration) {
      G.upgrades[r.kind] = Math.min(3, (G.upgrades[r.kind] || 0) + 1);
      const doneLbl = r.label, doneEn = r.enLabel || '', doneKind = r.kind, doneLvl = G.upgrades[doneKind], doneBld = r.bldId ? getEntity(r.bldId) : null;
      G.activeResearch = null;
      SFX.ready();
      if (doneBld && doneBld.hp > 0) {
        G.ripples.push({ x: doneBld.x, y: doneBld.y, t: 0, maxT: 1.4, color: '#58f4ff', maxR: 84 });
        G.floatTexts.push({ x: doneBld.x, y: doneBld.y - 26, text: `✦ ${doneLbl} Lv.${doneLvl}!`, color: '#78f8ff', life: 2.4 });
      }
      const bonusNote = (doneKind === 'atk' && doneLvl === 1)
        ? (G.race === 'zerg' ? '（已解锁：跳虫狗速 + 刺蛇射程！）' : G.race === 'protoss' ? '（已解锁：狂热者腿速 + 龙骑射程！）' : '（已解锁：机枪兵 U-238 射程强化！）')
        : '';
      recordTechMilestone(`🔬 ${doneLbl} Lv.${doneLvl}`);
      addAlert(`✅ ${doneLbl}${doneEn ? ' (' + doneEn + ')' : ''} 研发完成！当前 Lv.${doneLvl} ${bonusNote}`, 'ok');
      SFX.speak(G.race === 'zerg' ? 'Evolution complete' : 'Upgrade complete');
      refreshHud(); updateTopHud();
    }
  }
  function cancelActiveResearch() {
    const r = G.activeResearch;
    if (!r) return;
    G.activeResearch = null;
    G.minerals += r.costM; G.gas += r.costG;
    SFX.click(); recordAction();
    addAlert(`↩ 已取消研发：${r.label} Lv.${r.level}（退还 ${r.costM} 矿 / ${r.costG} 气）`, 'info');
    refreshHud(); updateTopHud();
  }
  function makeMineralRallyCmd(keyCode = 'KeyR', keyChar = 'R') {
    return {
      iconKind: 'gather', label: '集结矿脉', key: keyCode, keyText: keyChar,
      tip: '一键集结至最近晶体矿脉 (Auto-Rally Minerals)：新训练农民出厂后立即自动采矿',
      fn: () => {
        const bases = [...G.selectedIds].map(getEntity).filter(b => b && b.team === TEAM_PLAYER && b.def.isBuilding && !b.lifted);
        let snapped = null;
        for (const b of bases) {
          const m = findNearestResource(b.x, b.y, 'mineral');
          if (m) { b.rallyX = m.x; b.rallyY = m.y; b.rallyResId = m.id; snapped = m; }
        }
        if (!snapped) { SFX.error(); addAlert('附近没有可采集的晶体矿脉', 'warn'); return; }
        G.cmdMode = 'normal';
        G.ripples.push({ x: snapped.x, y: snapped.y, t: 0, maxT: 0.48, color: '#48e8ff', maxR: 26 });
        SFX.order(); recordAction();
        addAlert('🚩 集结点已锁定：晶体矿脉（新农民自动采集）', 'info');
        refreshHud();
      }
    };
  }
  function makeRallyCmd() {
    return {
      iconKind: 'move', label: '集结点', key: 'KeyY', keyText: 'Y', active: G.cmdMode === 'rally',
      tip: '设置集结点 (Set Rally Point)：左键点击地面、矿脉或瓦斯泉（也可直接右键设置）',
      fn: () => { G.cmdMode = G.cmdMode === 'rally' ? 'normal' : 'rally'; SFX.click(); recordAction(); refreshHud(); }
    };
  }
  function makeBuildCmd(bType, keyLetter, iconKind) {
    const d = DEFS[bType], reqMet = !d.req || hasCompletedBuilding(d.req, TEAM_PLAYER);
    const reqName = d.req && DEFS[d.req] ? DEFS[d.req].cn : '';
    return {
      iconKind, label: reqMet ? d.cn.slice(0, 4) : ('🔒' + d.cn.slice(0, 3)),
      ariaLabel: reqMet ? `${keyLetter} ${d.cn} (${d.minCost}矿${d.gasCost ? '/' + d.gasCost + '气' : ''})` : `${keyLetter} ${d.cn} (锁定 · 需先建 ${reqName})`,
      minCost: d.minCost, gasCost: d.gasCost, key: 'Key' + keyLetter, keyText: keyLetter, disabled: !reqMet,
      tip: `建造 ${d.cn}：${d.minCost} 矿` + (d.gasCost ? ` · ${d.gasCost} 气` : '') + (reqMet ? '' : `（🔒 需先建 ${reqName}）`),
      fn: () => startBuildPlacement(bType)
    };
  }

  function renderCommandCard(selList) {
    const panel = document.getElementById('cmd-panel'), tooltip = document.getElementById('cmd-tooltip');
    tooltip.classList.remove('visible'); panel.innerHTML = '';
    getCommandsForSelection(selList).forEach(cmd => {
      const btn = document.createElement('button');
      if (!cmd) { btn.className = 'cmd-btn empty'; btn.disabled = true; }
      else {
        btn.className = 'cmd-btn' + (cmd.active ? ' active-mode' : '');
        btn.disabled = !!cmd.disabled;
        if (cmd.ariaLabel) btn.setAttribute('aria-label', cmd.ariaLabel);
        const keySpan = document.createElement('span'); keySpan.className = 'cmd-hotkey'; keySpan.textContent = cmd.keyText;
        const cvs = document.createElement('canvas'); cvs.className = 'cmd-icon-cvs'; cvs.width = 32; cvs.height = 28;
        drawPixelCommandIcon(cvs, cmd.iconKind);
        const lbl = document.createElement('span'); lbl.className = 'cmd-label'; lbl.textContent = cmd.label;
        btn.appendChild(keySpan); btn.appendChild(cvs); btn.appendChild(lbl);
        if (cmd.mpCost > 0) {
          const mpSpan = document.createElement('span');
          mpSpan.style.cssText = 'position:absolute;top:1px;right:2px;font-size:8px;line-height:1;font-weight:bold;pointer-events:none;text-shadow:0 1px 1px #000;';
          mpSpan.innerHTML = `<span style="color:${cmd.disabled ? '#ff6868' : '#e088ff'}">${cmd.mpCost}MP</span>`;
          btn.appendChild(mpSpan);
        } else if (cmd.minCost > 0) {
          const costSpan = document.createElement('span');
          costSpan.style.cssText = 'position:absolute;top:1px;right:2px;font-size:8px;line-height:1;font-weight:bold;pointer-events:none;text-shadow:0 1px 1px #000;';
          const okM = G.minerals >= cmd.minCost, okG = G.gas >= (cmd.gasCost || 0);
          costSpan.innerHTML = `<span style="color:${okM ? '#68e8ff' : '#ff6868'}">${cmd.minCost}</span>` + (cmd.gasCost ? `<span style="color:${okG ? '#68ff88' : '#ff6868'}">/${cmd.gasCost}</span>` : '');
          btn.appendChild(costSpan);
        }
        btn.addEventListener('click', () => { SFX.unlock(); if (!cmd.disabled) cmd.fn(); });
        btn.addEventListener('mouseenter', () => { tooltip.textContent = cmd.tip; tooltip.classList.add('visible'); });
        btn.addEventListener('mouseleave', () => tooltip.classList.remove('visible'));
      }
      panel.appendChild(btn);
    });
    document.getElementById('build-banner').classList.toggle('visible', G.cmdMode === 'build');
  }

  /* ============================================================
     11. PLAYER ACTIONS & PIXEL-LEVEL INTERACTION LOGIC
     ============================================================ */
  function triggerStimpack(selList) {
    const bios = selList.filter(u => u.def.bio && u.hp > 11 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
    if (bios.length === 0) { SFX.error(); addAlert('生命值过低，无法注射兴奋剂！', 'warn'); return; }
    bios.forEach(u => {
      u.hp -= 10; u.stimTimer = 10;
      G.floatTexts.push({ x: u.x, y: u.y - 14, text: 'STIM!', color: '#ff7048', life: 0.7 });
    });
    SFX.stim(); G.portraitTalk = 0.8;
    addAlert('兴奋剂已注射！(Ah, that\'s the stuff!)', 'info');
    refreshHud();
  }

  const BUILDING_TRAINS = {
    cc: ['scv'],
    barracks: ['marine', 'firebat', 'medic', 'ghost'],
    factory: ['vulture', 'tank', 'goliath'],
    starport: ['wraith', 'dropship', 'vessel', 'valkyrie', 'battlecruiser'],
    nexus: ['probe'],
    gateway: ['zealot', 'dragoon', 'templar', 'darktemplar', 'archon', 'darkarchon', 'observer', 'carrier', 'arbiter', 'corsair', 'reaver', 'shuttle', 'scout'],
    hatchery: ['drone', 'zergling', 'hydralisk', 'mutalisk', 'guardian', 'devourer', 'scourge', 'queen', 'overlord', 'lurker', 'ultralisk', 'defiler']
  };
  function buildingCanTrain(b, unitType) {
    if (!b || !b.def || !b.def.isBuilding) return false;
    const list = BUILDING_TRAINS[b.type];
    return !list || list.includes(unitType);
  }
  function queueUnitTraining(unitType) {
    const sel = [...G.selectedIds].map(getEntity).filter(e => e && e.hp > 0 && e.team === TEAM_PLAYER && e.def.isBuilding && !e.underConstruction && !e.lifted && !(e.stasisTimer > 0) && buildingCanTrain(e, unitType) && (!e.def.protoss || e.type === 'nexus' || e.type === 'pylon' || isBuildingPowered(e)));
    if (sel.length === 0) { SFX.error(); addAlert('⚠ 所选建筑已升空、未供能、冰封或无法生产该兵种！', 'warn'); return; }
    const hatches = sel.filter(e => e.type === 'hatchery');
    const b = hatches.length > 0
      ? hatches.slice().sort((a, x) => (x.larvaCount || 0) - (a.larvaCount || 0))[0]
      : sel.slice().sort((a, x) => a.queue.length - x.queue.length)[0];
    const uDef = DEFS[unitType];
    if (b.type === 'hatchery') {
      if ((b.larvaCount || 0) <= 0) { SFX.error(); addAlert('⚠ 孵化场幼虫已耗尽！等待再生或扩建母巢', 'warn'); return; }
    } else if (b.queue.length >= 5) { SFX.error(); addAlert('生产队列已满', 'warn'); return; }
    if (G.minerals < uDef.minCost) { SFX.error(); flashResourceHud('res-minerals'); addAlert('晶体矿不足！(Not enough minerals)', 'warn'); SFX.speak('Not enough minerals'); return; }
    if (G.gas < uDef.gasCost) { SFX.error(); flashResourceHud('res-gas'); addAlert('高能瓦斯不足！(Need more Vespene gas)', 'warn'); SFX.speak('Require more vespene gas'); return; }
    updateSupply();
    const reqSup = (uDef.supply || 0) * (uDef.pairSpawn ? 2 : 1);
    if (reqSup > 0 && G.supplyUsed + reqSup > G.supplyMax) {
      SFX.error(); flashResourceHud('res-supply');
      const supEn = G.race === 'protoss' ? 'You must construct additional pylons' : G.race === 'zerg' ? 'Spawn more overlords' : 'Additional supply depots required';
      const supCn = G.race === 'protoss' ? '你必须建造更多水晶塔' : G.race === 'zerg' ? '孵化更多异虫领主' : '需要更多补给站';
      addAlert(`人口不足！${supCn} (${supEn})`, 'warn'); SFX.speak(supEn); return;
    }
    G.minerals -= uDef.minCost; G.gas -= uDef.gasCost;
    if (b.type === 'hatchery') {
      b.larvaCount--;
      b.eggs.push({ type: unitType, progress: 0, buildTime: uDef.buildTime });
      SFX.burrow();
    } else {
      b.queue.push(unitType);
      SFX.click();
    }
    updateSupply();
    G.portraitTalk = 0.8; recordAction(); updateTopHud(); refreshHud();
  }

  function cancelQueueItem(b, idx) {
    if (!b || b.hp <= 0 || b.team !== TEAM_PLAYER) return;
    if (b.type === 'hatchery' && b.eggs && b.eggs[idx]) {
      const uDef = DEFS[b.eggs[idx].type];
      b.eggs.splice(idx, 1);
      b.larvaCount = Math.min(3, (b.larvaCount || 0) + 1);
      G.minerals += uDef.minCost; G.gas += uDef.gasCost;
      updateSupply(); SFX.click(); recordAction();
      addAlert(`↩ 已取消孵化 ${uDef.cn}（退还 ${uDef.minCost} 矿${uDef.gasCost ? ' / ' + uDef.gasCost + ' 气' : ''}）`, 'info');
      updateTopHud(); refreshHud(); return;
    }
    if (!b.queue[idx]) return;
    const uDef = DEFS[b.queue[idx]];
    b.queue.splice(idx, 1); if (idx === 0) b.prodProgress = 0;
    G.minerals += uDef.minCost; G.gas += uDef.gasCost;
    updateSupply(); SFX.click(); recordAction();
    addAlert(`↩ 已取消训练 ${uDef.cn}（退还 ${uDef.minCost} 矿${uDef.gasCost ? ' / ' + uDef.gasCost + ' 气' : ''}）`, 'info');
    updateTopHud(); refreshHud();
  }

  function canLandBuildingAt(b, gx, gy) {
    if (!b || !b.def) return false;
    if (gx < 48 || gx > MAP_W - 48 || gy < 48 || gy > MAP_H - 48) return false;
    if (isCliffBlocked(gx, gy)) return false;
    const blockedBld = G.entities.some(o => o.id !== b.id && o.hp > 0 && o.def.isBuilding && !o.lifted && dist(gx, gy, o.x, o.y) < (b.def.r + o.def.r - 4));
    if (blockedBld) return false;
    const blockedRes = G.resources.some(r => r.amount > 0 && dist(gx, gy, r.x, r.y) < (b.def.r + 18));
    return !blockedRes;
  }
  function completeBuildingLanding(b, snapX, snapY) {
    if (!b || b.hp <= 0 || b.stasisTimer > 0) return false;
    const tx = snapX !== undefined ? snapX : b.x;
    const ty = snapY !== undefined ? snapY : b.y;
    if (!canLandBuildingAt(b, tx, ty)) {
      b.landTarget = null; b.state = 'idle';
      SFX.error(); addAlert('⚠ 无法在此降落：下方存在悬崖、建筑或矿脉阻挡！', 'warn');
      refreshHud(); return false;
    }
    b.x = tx; b.y = ty; b.lifted = false; b.isFly = false; b.landTarget = null; b.state = 'idle'; b.waypoints = [];
    G.cmdMode = 'normal'; SFX.liftoff(); recordAction();
    addAlert(`🛬 ${b.def.cn} 已安全降落！(Landed)`, 'info');
    refreshHud(); return true;
  }
  function confirmBuildingLand(wx, wy) {
    const b = [...G.selectedIds].map(getEntity).find(u => u && u.team === TEAM_PLAYER && u.def.isBuilding && u.lifted);
    if (!b) { G.cmdMode = 'normal'; refreshHud(); return; }
    const gx = Math.round(wx / 16) * 16, gy = Math.round(wy / 16) * 16;
    if (!canLandBuildingAt(b, gx, gy)) {
      G.ripples.push({ x: gx, y: gy, t: 0, maxT: 0.45, color: '#ff4848', maxR: 26 });
      SFX.error(); addAlert('⚠ 无法在此降落：下方存在悬崖、建筑或矿脉阻挡！', 'warn');
      return;
    }
    if (dist(b.x, b.y, gx, gy) <= 18) { completeBuildingLanding(b, gx, gy); return; }
    b.landTarget = { x: gx, y: gy };
    b.state = 'move'; b.tx = gx; b.ty = gy; b.waypoints = [];
    G.cmdMode = 'normal';
    G.ripples.push({ x: gx, y: gy, t: 0, maxT: 0.48, color: '#58ff78', maxR: 24 });
    SFX.order(); recordAction();
    addAlert(`🛬 ${b.def.cn} 正在飞往 (${gx}, ${gy}) 降落...`, 'info');
    refreshHud();
  }
  function startBuildPlacement(bType) {
    const d = DEFS[bType];
    if (G.minerals < d.minCost) { SFX.error(); flashResourceHud('res-minerals'); addAlert('晶体矿不足！', 'warn'); return; }
    if (G.gas < d.gasCost) { SFX.error(); flashResourceHud('res-gas'); addAlert('高能瓦斯不足！', 'warn'); return; }
    G.cmdMode = 'build'; G.pendingBuild = bType; SFX.click(); recordAction(); refreshHud();
  }

  function isOnFriendlyCreep(gx, gy, team = TEAM_PLAYER) {
    return G.entities.some(b => b.team === team && b.hp > 0 && !b.underConstruction && typeof b.def.creep === 'number' && b.def.creep > 0 && dist(gx, gy, b.x, b.y) <= b.def.creep);
  }
  function canPlaceBuilding(bType, gx, gy) {
    const d = DEFS[bType];
    if (gx - d.w / 2 < 24 || gx + d.w / 2 > MAP_W - 24 || gy - d.h / 2 < 24 || gy + d.h / 2 > MAP_H - 24) return false;
    if (isCliffBlocked(gx, gy)) return false;
    if (['gateway', 'cannon', 'battery', 'robotics', 'stargate'].includes(bType) && !G.entities.some(py => py.team === TEAM_PLAYER && py.type === 'pylon' && !py.underConstruction && py.hp > 0 && dist(gx, gy, py.x, py.y) <= 215)) return false;
    if (['pool', 'hydraden', 'sunken', 'spore'].includes(bType) && !isOnFriendlyCreep(gx, gy, TEAM_PLAYER)) return false;
    if (d.onGeyser) return !!G.resources.find(r => r.kind === 'geyser' && !r.refineryId && dist(gx, gy, r.x, r.y) < 55);
    for (const e of G.entities) if (e.def.isBuilding && !e.lifted && e.hp > 0 && dist(gx, gy, e.x, e.y) < e.def.r + d.r + 8) return false;
    for (const r of G.resources) if (r.amount > 0 && dist(gx, gy, r.x, r.y) < r.r + d.r + 14) return false;
    return true;
  }

  function confirmBuildPlacement(wx, wy) {
    const bType = G.pendingBuild, d = DEFS[bType];
    let gx = Math.round(wx / 16) * 16, gy = Math.round(wy / 16) * 16, targetGeyser = null;
    if (d.onGeyser) {
      targetGeyser = G.resources.find(r => r.kind === 'geyser' && !r.refineryId && dist(gx, gy, r.x, r.y) < 55);
      if (targetGeyser) { gx = targetGeyser.x; gy = targetGeyser.y; }
    }
    if (!canPlaceBuilding(bType, gx, gy)) {
      SFX.error();
      const pylonBlock = ['gateway', 'cannon', 'battery', 'robotics', 'stargate'].includes(bType) && !G.entities.some(py => py.team === TEAM_PLAYER && py.type === 'pylon' && !py.underConstruction && py.hp > 0 && dist(gx, gy, py.x, py.y) <= 215);
      const creepBlock = ['pool', 'hydraden', 'sunken', 'spore'].includes(bType) && !isOnFriendlyCreep(gx, gy, TEAM_PLAYER);
      addAlert(d.onGeyser ? '精炼厂必须建在瓦斯泉眼上！' : pylonBlock ? '星灵建筑必须折跃在水晶塔灵能场内！' : creepBlock ? '异虫建筑必须建造在菌毯 (Creep) 上！' : '此处无法建造！', 'warn');
      return;
    }
    if (G.minerals < d.minCost || G.gas < d.gasCost) { SFX.error(); cancelModes(); return; }
    const scv = [...G.selectedIds].map(getEntity).find(u => u && u.hp > 0 && !(u.stasisTimer > 0) && (u.type === 'scv' || u.type === 'probe' || u.type === 'drone'));
    if (!scv) { cancelModes(); return; }

    G.minerals -= d.minCost; G.gas -= d.gasCost;
    const site = spawnEntity(bType, gx, gy, TEAM_PLAYER, true);
    if (targetGeyser) targetGeyser.refineryId = site.id;
    G.cmdMode = 'normal'; G.pendingBuild = null; G.buildSubMenu = false; G.portraitTalk = 0.9;
    recordAction();
    if (scv.type === 'drone') {
      const idx = G.entities.indexOf(scv);
      if (idx !== -1) G.entities.splice(idx, 1);
      G.selectedIds.delete(scv.id);
      G.ripples.push({ x: gx, y: gy, t: 0, maxT: 0.65, color: '#c058e8', maxR: d.r + 14 });
      SFX.burrow();
      updateSupply();
      addAlert(`工蜂已化茧进化为 ${d.cn}！(消耗 1 名工蜂)`, 'info');
    } else if (scv.type === 'probe') {
      SFX.warp();
      addAlert(`星灵 ${d.cn} 折跃光束已开启！(探机已解放)`, 'info');
    } else {
      scv.state = 'build'; scv.buildTargetId = site.id;
      SFX.order();
      addAlert(`SCV 正在前往建造 ${d.cn}...`, 'info');
    }
    refreshHud();
  }

  function toggleSiegeMode(selList) {
    const tanks = selList.filter(u => u.type === 'tank' && u.siegeTrans <= 0 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
    if (tanks.length === 0) return;
    const nextState = !tanks[0].sieged;
    tanks.forEach(t => { if (t.sieged !== nextState) { t.sieged = nextState; t.siegeTrans = 0.85; t.state = 'idle'; t.waypoints = []; t.targetId = null; t.attackAnimActive = false; t.attackAnimTime = 0; } });
    G.cmdMode = 'normal';
    SFX.siege(); G.portraitTalk = 0.7;
    addAlert(nextState ? '攻城坦克已架设！(Siege Mode)' : '攻城坦克切换为机动模式', 'info');
    refreshHud(); renderPortrait();
  }

  function scatterSelectedUnits() {
    const units = [...G.selectedIds].map(getEntity).filter(u => u && u.team === TEAM_PLAYER && !u.def.isBuilding && u.hp > 0);
    if (units.length < 2) {
      if (units.length === 1) { SFX.error(); addAlert('战术散阵需要选中至少 2 个单位 (X)', 'warn'); }
      return false;
    }
    const cx = units.reduce((s, u) => s + u.x, 0) / units.length;
    const cy = units.reduce((s, u) => s + u.y, 0) / units.length;
    units.forEach((u, idx) => {
      let dx = u.x - cx, dy = u.y - cy;
      let len = Math.hypot(dx, dy);
      let ang = len > 2 ? Math.atan2(dy, dx) : (idx / units.length) * Math.PI * 2;
      const spreadDist = 64;
      let tx = clamp(u.x + Math.cos(ang) * spreadDist, 28, MAP_W - 28);
      let ty = clamp(u.y + Math.sin(ang) * spreadDist, 28, MAP_H - 28);
      if (!u.def.flying && isCliffBlocked(tx, ty)) {
        tx = clamp(u.x + Math.cos(ang) * 28, 28, MAP_W - 28);
        ty = clamp(u.y + Math.sin(ang) * 28, 28, MAP_H - 28);
      }
      u.state = 'move'; u.tx = tx; u.ty = ty; u.targetId = null; u.waypoints = [];
      G.ripples.push({ x: tx, y: ty, t: 0, maxT: 0.38, color: '#58ff88', maxR: 16 });
    });
    SFX.order(); recordAction();
    addAlert(`💥 战术散阵已下达 (反溅射分散 · ${units.length} 个单位)`, 'info');
    refreshHud();
    return true;
  }
  function cancelModes() { G.cmdMode = 'normal'; G.pendingBuild = null; G.buildSubMenu = false; refreshHud(); }

  function castScannerSweep(wx, wy, panCamera = false) {
    if (G.scanCd > 0) { SFX.error(); G.cmdMode = 'normal'; refreshHud(); return; }
    const sx = clamp(wx, 40, MAP_W - 40), sy = clamp(wy, 40, MAP_H - 40);
    G.scanCd = hasCompletedAddon('comsat', TEAM_PLAYER) ? 12 : 20;
    G.scans.push({ x: sx, y: sy, t: 0, maxT: 9, team: TEAM_PLAYER });
    G.ripples.push({ x: sx, y: sy, t: 0, maxT: 0.75, color: '#58f4ff', maxR: 75 });
    G.cmdMode = 'normal';
    SFX.scan(); recordAction(); updateFog();
    if (panCamera) centerCameraOn(sx, sy);
    addAlert(`📡 [雷达扫描] Comsat Scanner Sweep 已开启 (${Math.round(sx)}, ${Math.round(sy)}) · 9秒反隐视野！`, 'info');
    refreshHud();
  }
  function issueSmartCommand(wx, wy, mode = 'smart', queueShift = false) {
    const sel = [...G.selectedIds].map(getEntity).filter(e => e && e.team === TEAM_PLAYER);
    if (sel.length === 0) return;
    G.portraitTalk = 0.75;

    if (mode === 'scan') { castScannerSweep(wx, wy, false); return; }
    if (mode === 'rally' || sel.every(s => s.def.isBuilding && !s.lifted)) {
      const prods = sel.filter(s => s.def.isBuilding && !s.lifted);
      if (prods.length > 0) {
        let hitRes = null, bestResD = 999;
        for (const r of G.resources) {
          if (r.amount <= 0) continue;
          const dR = dist(wx, wy, r.x, r.y);
          if (dR <= (r.kind === 'mineral' ? 28 : 30) && dR < bestResD) { bestResD = dR; hitRes = r; }
        }
        if (!hitRes) {
          const hitRef = G.entities.find(b => b.team === TEAM_PLAYER && b.type === 'refinery' && b.hp > 0 && dist(wx, wy, b.x, b.y) <= 34);
          if (hitRef) hitRes = G.resources.find(r => r.refineryId === hitRef.id && r.amount > 0);
        }
        const rx = hitRes ? hitRes.x : clamp(wx, 20, MAP_W - 20);
        const ry = hitRes ? hitRes.y : clamp(wy, 20, MAP_H - 20);
        prods.forEach(s => { s.rallyX = rx; s.rallyY = ry; s.rallyResId = hitRes ? hitRes.id : null; });
        const rCol = hitRes ? (hitRes.kind === 'mineral' ? '#48e8ff' : '#58ff78') : (G.race === 'protoss' ? '#58f4ff' : (G.race === 'zerg' ? '#d868ff' : '#f8d038'));
        G.ripples.push({ x: rx, y: ry, t: 0, maxT: 0.48, color: rCol, maxR: hitRes ? 26 : 22 });
        if (hitRes) addAlert(`🚩 集结点已锁定：${hitRes.kind === 'mineral' ? '晶体矿脉' : '高能瓦斯'}（新农民自动采集）`, 'info');
        else if (mode === 'rally') addAlert(`🚩 集结点已设于 (${Math.round(rx)}, ${Math.round(ry)})`, 'info');
        SFX.order(); recordAction(); refreshHud(); return;
      }
    }

    const units = sel.filter(u => !u.def.isBuilding || u.lifted);
    if (units.length === 0) return;

    if (mode === 'move') {
      units.forEach(u => {
        if (queueShift && (u.state === 'move' || u.state === 'attackMove' || u.state === 'attack')) { u.waypoints = u.waypoints || []; u.waypoints.push({ x: clamp(wx, 20, MAP_W - 20), y: clamp(wy, 20, MAP_H - 20), mode: 'move' }); }
        else { u.targetId = null; u.bunkerTargetId = null; u.transportTargetId = null; u.gatherResId = null; if (u.landTarget) u.landTarget = null; u.waypoints = []; u.state = 'move'; u.tx = clamp(wx, 20, MAP_W - 20); u.ty = clamp(wy, 20, MAP_H - 20); }
      });
      G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.45, color: '#48f848', maxR: 22 });
      SFX.order(); recordAction(); return;
    }
    if (mode === 'patrol') {
      units.forEach(u => {
        u.targetId = null; u.bunkerTargetId = null; u.transportTargetId = null; u.waypoints = []; if (u.landTarget) u.landTarget = null;
        u.state = 'patrol'; u.patrolAx = u.x; u.patrolAy = u.y;
        u.patrolBx = clamp(wx, 20, MAP_W - 20); u.patrolBy = clamp(wy, 20, MAP_H - 20); u.patrolDir = 1;
      });
      G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.45, color: '#60e8ff', maxR: 22 });
      SFX.order(); recordAction(); return;
    }

    if (mode === 'smart') {
      const friendlyTr = G.entities.find(t => t.team === TEAM_PLAYER && t.def.flying && t.def.transportCap && t.hp > 0 && !(t.stasisTimer > 0) && !(t.lockdownTimer > 0) && dist(wx, wy, t.x, t.y) <= t.def.r + 18);
      if (friendlyTr) {
        const boarders = units.filter(u => !u.def.isBuilding && !u.def.flying && !u.sieged && !u.burrowed && !u.isHallucination && !(u.stasisTimer > 0) && u.id !== friendlyTr.id);
        if (boarders.length > 0) {
          let boarded = 0;
          boarders.forEach(u => {
            if (friendlyTr.cargo.length < friendlyTr.def.transportCap && dist(u.x, u.y, friendlyTr.x, friendlyTr.y) <= friendlyTr.def.r + u.def.r + 36) {
              friendlyTr.cargo.push(u); G.selectedIds.delete(u.id);
              const idxU = G.entities.indexOf(u); if (idxU !== -1) G.entities.splice(idxU, 1);
              boarded++;
            } else {
              u.transportTargetId = friendlyTr.id; u.state = 'move'; u.tx = friendlyTr.x; u.ty = friendlyTr.y;
            }
          });
          SFX.order(); recordAction();
          if (boarded > 0) addAlert(`${friendlyTr.def.cn} 已登机 ${boarded} 名单位 (${friendlyTr.cargo.length}/${friendlyTr.def.transportCap})！`, 'info');
          refreshHud(); return;
        }
      }
      const friendlyBnk = G.entities.find(b => b.team === TEAM_PLAYER && b.type === 'bunker' && !b.underConstruction && b.hp > 0 && !(b.stasisTimer > 0) && dist(wx, wy, b.x, b.y) <= b.def.r + 12);
      if (friendlyBnk) {
        const inf = units.filter(u => ['marine','firebat','ghost','medic'].includes(u.type) && !u.isHallucination && !(u.stasisTimer > 0));
        if (inf.length > 0) {
          inf.forEach(u => {
            if (dist(u.x, u.y, friendlyBnk.x, friendlyBnk.y) <= friendlyBnk.def.r + u.def.r + 18) loadUnitIntoBunker(friendlyBnk, u);
            else { u.bunkerTargetId = friendlyBnk.id; u.state = 'move'; u.tx = friendlyBnk.x; u.ty = friendlyBnk.y; }
          });
          SFX.order(); recordAction(); refreshHud(); return;
        }
      }
    }
    if (mode === 'nuke') {
      const gh = units.find(u => u.type === 'ghost' && u.hp > 0 && !(u.stasisTimer > 0));
      if (!gh) { SFX.error(); addAlert('需要选中幽灵特工才能引导核打击！', 'warn'); return; }
      if (G.nukeCd > 0) { SFX.error(); addAlert(`核弹发射井冷却中 (${Math.ceil(G.nukeCd)}s)`, 'warn'); return; }
      const armedSilo = findArmedSilo(TEAM_PLAYER);
      if (!armedSilo && (G.minerals < 100 || G.gas < 100)) { SFX.error(); addAlert('核弹打击需要 100 晶体矿 与 100 高能瓦斯（或先在核弹发射井装填核弹）！', 'warn'); return; }
      if (!isVisibleAt(wx, wy)) { SFX.error(); addAlert('请先点亮目标区域视野再引导核打击！', 'warn'); return; }
      if (dist(gh.x, gh.y, wx, wy) > 420) {
        gh.state = 'move'; gh.tx = wx; gh.ty = wy;
        addAlert('幽灵特工正在前往 420px 核弹引导射程内…', 'info');
        SFX.order(); return;
      }
      if (armedSilo) { armedSilo.addon.nukeReady = false; G.nukeCd = 10; }
      else { G.minerals -= 100; G.gas -= 100; G.nukeCd = 28; }
      G.nukes.push({ x: wx, y: wy, t: 0, maxT: 3.5, ghostId: gh.id });
      G.ripples.push({ x: wx, y: wy, t: 0, maxT: 1.0, color: '#ff3838', maxR: 180 });
      SFX.order(); recordAction();
      addAlert(armedSilo ? '☢ [核弹发射井] 免费发射预装核弹（消耗0矿/0气，冷却10s）· 3.5 秒后核爆打击！' : '☢ Nuclear Launch Detected!（消耗100矿/100气，冷却28s）· 3.5 秒后核爆打击！', 'warn');
      refreshHud(); return;
    }
    if (mode === 'matrix') {
      const sv = units.find(u => u.type === 'vessel' && u.mp >= 50 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
      const ally = G.entities.find(e => e.team === TEAM_PLAYER && !e.def.isBuilding && e.hp > 0 && !(e.stasisTimer > 0) && dist(e.x, e.y, wx, wy) <= e.def.r + 32);
      if (sv && ally) {
        sv.mp -= 50;
        ally.matrixHp = 250;
        ally.matrixTimer = 14;
        G.ripples.push({ x: ally.x, y: ally.y, t: 0, maxT: 0.65, color: '#68f4ff', maxR: 48 });
        SFX.matrix(); recordAction(); addAlert(`🛡 科学球为 ${ally.def.cn} 施加防御矩阵 (250 吸收护盾 · 14s)！`, 'info'); refreshHud();
      } else { SFX.error(); addAlert('需要科学球至少 50 能量并点击未冰封的友军单位！', 'warn'); }
      return;
    }
    if (mode === 'irradiate') {
      const sv = units.find(u => u.type === 'vessel' && u.mp >= 75 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
      const tgt = G.entities.find(e => e.team === TEAM_ENEMY && !e.def.isBuilding && e.hp > 0 && !(e.stasisTimer > 0) && isDetectedBy(e, TEAM_PLAYER) && (e.def.bio || e.def.zerg) && dist(e.x, e.y, wx, wy) <= e.def.r + 36);
      if (sv && tgt) {
        sv.mp -= 75;
        tgt.irradiateTimer = 9;
        G.ripples.push({ x: tgt.x, y: tgt.y, t: 0, maxT: 0.7, color: '#58ff48', maxR: 65 });
        SFX.irradiate(); recordAction(); addAlert(`☢ 科学球对 ${tgt.def.cn} 施放辐射 (9s 生物范围伤害)！`, 'info'); refreshHud();
      } else { SFX.error(); addAlert('需要科学球至少 75 能量并点击敌方生物单位！', 'warn'); }
      return;
    }
    if (mode === 'restoration') {
      const med = units.find(u => u.type === 'medic' && u.mp >= 50 && !(u.stasisTimer > 0));
      const ally = G.entities.filter(e => e.team === TEAM_PLAYER && !e.def.isBuilding && e.hp > 0 && !(e.stasisTimer > 0) && dist(e.x, e.y, wx, wy) <= e.def.r + 36).sort((a,b) => dist(a.x,a.y,wx,wy) - dist(b.x,b.y,wx,wy))[0];
      if (med && ally) {
        med.mp -= 50;
        ally.irradiateTimer = 0; ally.ensnareTimer = 0; ally.lockdownTimer = 0; ally.blinded = false; ally.parasited = false;
        G.ripples.push({ x: ally.x, y: ally.y, t: 0, maxT: 0.6, color: '#68ffaa', maxR: 36 });
        G.floatTexts.push({ x: ally.x, y: ally.y - 18, text: 'RESTORED!', color: '#78ffb8', life: 0.9 });
        SFX.heal(); recordAction(); addAlert(`医疗兵已净化 ${ally.def.cn} 的全部负面状态！`, 'ok');
      } else { SFX.error(); addAlert('需要医疗兵至少 50 能量并点击友军单位！', 'warn'); }
      return;
    }
    if (mode === 'hallucination') {
      const ht = units.find(u => u.type === 'templar' && u.mp >= 100 && !(u.stasisTimer > 0));
      const ally = G.entities.filter(e => e.team === TEAM_PLAYER && !e.def.isBuilding && !e.isHallucination && e.hp > 0 && !(e.stasisTimer > 0) && dist(e.x, e.y, wx, wy) <= e.def.r + 36).sort((a,b) => dist(a.x,a.y,wx,wy) - dist(b.x,b.y,wx,wy))[0];
      if (ht && ally) {
        ht.mp -= 100;
        for (let k = -1; k <= 1; k += 2) {
          const h = spawnEntity(ally.type, ally.x + k * 20, ally.y + 12, TEAM_PLAYER);
          h.isHallucination = true; h.timedLife = 30;
        }
        G.ripples.push({ x: ally.x, y: ally.y, t: 0, maxT: 0.65, color: '#58b8ff', maxR: 44 });
        SFX.stasis(); recordAction(); addAlert(`高阶圣堂为 ${ally.def.cn} 制造了 2 个全息幻象 (30s)！`, 'ok');
      } else { SFX.error(); addAlert('需要高阶圣堂至少 100 能量并点击非幻象友军！', 'warn'); }
      return;
    }
    if (mode === 'broodling') {
      const qn = units.find(u => u.type === 'queen' && u.mp >= 150 && !(u.stasisTimer > 0));
      const tgt = G.entities.filter(e => e.team === TEAM_ENEMY && !e.def.isBuilding && !e.def.flying && !e.lifted && !e.def.boss && !['probe','reaver','archon','darkarchon'].includes(e.type) && e.hp > 0 && !(e.stasisTimer > 0) && isDetectedBy(e, TEAM_PLAYER) && dist(e.x, e.y, wx, wy) <= e.def.r + 36).sort((a,b) => dist(a.x,a.y,wx,wy) - dist(b.x,b.y,wx,wy))[0];
      if (qn && tgt) {
        qn.mp -= 150;
        const bx = tgt.x, by = tgt.y;
        tgt.hp = 0; G.selectedIds.delete(tgt.id);
        for (let k = -1; k <= 1; k += 2) {
          const br = spawnEntity('broodling', bx + k * 12, by + 6, TEAM_PLAYER);
          br.timedLife = 25;
        }
        G.ripples.push({ x: bx, y: by, t: 0, maxT: 0.7, color: '#a848ff', maxR: 42 });
        G.floatTexts.push({ x: bx, y: by - 18, text: 'BROODLINGS!', color: '#c878ff', life: 1.0 });
        SFX.explode(); recordAction(); addAlert(`虫后秒杀 ${tgt.def.cn} 并孵化 2 只寄生虫！`, 'ok');
      } else { SFX.error(); addAlert('需要虫后至少 150 能量并点击敌方地面非首领单位！', 'warn'); }
      return;
    }
    if (mode === 'lockdown') {
      const gh = units.find(u => u.type === 'ghost' && u.mp >= 100 && !(u.stasisTimer > 0));
      const tgt = G.entities.filter(e => e.team === TEAM_ENEMY && !e.def.isBuilding && e.def.mech && e.hp > 0 && !(e.stasisTimer > 0) && isDetectedBy(e, TEAM_PLAYER) && dist(e.x, e.y, wx, wy) <= e.def.r + 36).sort((a,b) => dist(a.x,a.y,wx,wy) - dist(b.x,b.y,wx,wy))[0];
      if (gh && tgt) {
        gh.mp -= 100; tgt.lockdownTimer = 10;
        G.ripples.push({ x: tgt.x, y: tgt.y, t: 0, maxT: 0.7, color: '#48c8ff', maxR: 40 });
        G.floatTexts.push({ x: tgt.x, y: tgt.y - 18, text: 'LOCKDOWN!', color: '#68e8ff', life: 1.0 });
        SFX.stasis(); recordAction(); addAlert(`幽灵锁定了敌方 ${tgt.def.cn} (瘫痪 10 秒)！`, 'ok');
      } else { SFX.error(); addAlert('需要幽灵特工至少 100 能量并点击敌方机械单位！', 'warn'); }
      return;
    }
    if (mode === 'flare') {
      const med = units.find(u => u.type === 'medic' && u.mp >= 75 && !(u.stasisTimer > 0));
      const tgt = G.entities.filter(e => e.team === TEAM_ENEMY && !e.def.isBuilding && e.hp > 0 && !(e.stasisTimer > 0) && isDetectedBy(e, TEAM_PLAYER) && dist(e.x, e.y, wx, wy) <= e.def.r + 36).sort((a,b) => dist(a.x,a.y,wx,wy) - dist(b.x,b.y,wx,wy))[0];
      if (med && tgt) {
        med.mp -= 75; tgt.blinded = true;
        G.ripples.push({ x: tgt.x, y: tgt.y, t: 0, maxT: 0.65, color: '#ff8838', maxR: 38 });
        G.floatTexts.push({ x: tgt.x, y: tgt.y - 18, text: 'BLINDED!', color: '#ff9848', life: 1.0 });
        SFX.scan(); recordAction(); addAlert(`致盲闪光弹命中 ${tgt.def.cn}，已剥夺其反隐侦测能力！`, 'ok');
      } else { SFX.error(); addAlert('需要医疗兵至少 75 能量并点击敌方单位！', 'warn'); }
      return;
    }
    if (mode === 'feedback') {
      const da = units.find(u => u.type === 'darkarchon' && u.mp >= 50 && !(u.stasisTimer > 0));
      const tgt = G.entities.filter(e => e.team === TEAM_ENEMY && e.hp > 0 && !(e.stasisTimer > 0) && isDetectedBy(e, TEAM_PLAYER) && (e.mp || 0) > 0 && dist(e.x, e.y, wx, wy) <= e.def.r + 36).sort((a,b) => dist(a.x,a.y,wx,wy) - dist(b.x,b.y,wx,wy))[0];
      if (da && tgt) {
        da.mp -= 50;
        const drained = Math.floor(tgt.mp);
        tgt.mp = 0;
        dealDamage(da, tgt, drained, 0);
        G.ripples.push({ x: tgt.x, y: tgt.y, t: 0, maxT: 0.65, color: '#ff3878', maxR: 42 });
        G.floatTexts.push({ x: tgt.x, y: tgt.y - 18, text: `FEEDBACK -${drained}!`, color: '#ff5888', life: 1.0 });
        SFX.stasis(); recordAction(); addAlert(`能量反噬抽干 ${tgt.def.cn} ${drained} MP 并造成等额伤害！`, 'ok');
      } else { SFX.error(); addAlert('需要黑暗执政官至少 50 能量并点击可见、未冰封且拥有能量的敌军！', 'warn'); }
      return;
    }
    if (mode === 'mindcontrol') {
      const da = units.find(u => u.type === 'darkarchon' && u.mp >= 150 && !(u.stasisTimer > 0));
      const tgt = G.entities.filter(e => e.team === TEAM_ENEMY && !e.def.isBuilding && e.hp > 0 && !(e.stasisTimer > 0) && isDetectedBy(e, TEAM_PLAYER) && dist(e.x, e.y, wx, wy) <= e.def.r + 36).sort((a,b) => dist(a.x,a.y,wx,wy) - dist(b.x,b.y,wx,wy))[0];
      if (da && tgt) {
        da.mp -= 150; da.shield = 0;
        tgt.team = TEAM_PLAYER; tgt.targetId = null; tgt.state = 'idle';
        updateSupply();
        G.ripples.push({ x: tgt.x, y: tgt.y, t: 0, maxT: 0.75, color: '#ff3878', maxR: 48 });
        G.floatTexts.push({ x: tgt.x, y: tgt.y - 18, text: 'MIND CONTROL!', color: '#ff68a0', life: 1.1 });
        SFX.stasis(); recordAction(); addAlert(`黑暗执政官已永久心灵控制敌方 ${tgt.def.cn}！`, 'ok');
      } else { SFX.error(); addAlert('需要黑暗执政官至少 150 能量并点击可见且未冰封的敌方非建筑单位！', 'warn'); }
      return;
    }
    if (mode === 'maelstrom') {
      const da = units.find(u => u.type === 'darkarchon' && u.mp >= 100 && !(u.stasisTimer > 0));
      if (da) {
        da.mp -= 100;
        let stunned = 0;
        for (const e of G.entities) {
          if (e.team === TEAM_ENEMY && !e.def.isBuilding && e.hp > 0 && !(e.stasisTimer > 0) && (e.def.bio || e.def.zerg) && dist(e.x, e.y, wx, wy) <= 85) {
            e.lockdownTimer = Math.max(e.lockdownTimer || 0, 5); stunned++;
          }
        }
        G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.75, color: '#d838ff', maxR: 85 });
        SFX.stasis(); recordAction(); addAlert(`精神风暴瘫痪了 ${stunned} 个敌方生物单位 (5秒，可被集火击杀)！`, 'ok');
      } else { SFX.error(); addAlert('需要黑暗执政官至少 100 能量！', 'warn'); }
      return;
    }
    if (mode === 'dweb') {
      const cs = units.find(u => u.type === 'corsair' && u.mp >= 125 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
      if (cs) {
        cs.mp -= 125;
        G.dwebs.push({ x: wx, y: wy, t: 0, maxT: 10, r: 95, team: cs.team });
        G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.75, color: '#a878ff', maxR: 95 });
        SFX.stasis(); recordAction();
        addAlert('海盗船已铺设干扰网，网内地面单位无法攻击！', 'ok');
      } else { SFX.error(); addAlert('需要海盗船至少 125 能量！', 'warn'); }
      return;
    }
    if (mode === 'ensnare') {
      const qn = units.find(u => u.type === 'queen' && u.mp >= 75 && !(u.stasisTimer > 0));
      if (qn) {
        qn.mp -= 75;
        let hit = 0;
        for (const e of G.entities) {
          if (e.team === TEAM_ENEMY && !e.def.isBuilding && e.hp > 0 && !(e.stasisTimer > 0) && dist(e.x, e.y, wx, wy) <= 90) {
            e.ensnareTimer = 10; hit++;
          }
        }
        G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.75, color: '#58ff68', maxR: 90 });
        SFX.plague(); recordAction();
        addAlert(`虫后诱捕减速命中 ${hit} 个敌方单位 (10秒 -50% 移速)！`, 'ok');
      } else { SFX.error(); addAlert('需要虫后至少 75 能量！', 'warn'); }
      return;
    }
    if (mode === 'parasite') {
      const qn = units.find(u => u.type === 'queen' && u.mp >= 75 && !(u.stasisTimer > 0));
      const tgt = G.entities.filter(e => e.team === TEAM_ENEMY && !e.def.isBuilding && e.hp > 0 && !(e.stasisTimer > 0) && isDetectedBy(e, TEAM_PLAYER) && dist(e.x, e.y, wx, wy) <= e.def.r + 36).sort((a,b) => dist(a.x,a.y,wx,wy) - dist(b.x,b.y,wx,wy))[0];
      if (qn && tgt) {
        qn.mp -= 75;
        tgt.parasited = true;
        G.ripples.push({ x: tgt.x, y: tgt.y, t: 0, maxT: 0.65, color: '#d868ff', maxR: 34 });
        SFX.consume(); recordAction();
        addAlert(`虫后已寄生 ${tgt.def.cn}，永久共享其周围视野！`, 'ok');
      } else { SFX.error(); addAlert('需要虫后至少 75 能量并点击敌方单位！', 'warn'); }
      return;
    }
    if (mode === 'swarm') {
      const df = units.find(u => u.type === 'defiler' && u.mp >= 100 && !(u.stasisTimer > 0));
      if (df) {
        df.mp -= 100;
        G.swarms.push({ x: wx, y: wy, t: 0, maxT: 14, r: 95, team: df.team });
        G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.75, color: '#e89040', maxR: 95 });
        SFX.swarm();
        addAlert('黑暗虫群已释放，云雾内免疫远程攻击！', 'ok');
      } else { addAlert('需要污染者至少 100 能量！', 'warn'); }
      return;
    }
    if (mode === 'plague') {
      const df = units.find(u => u.type === 'defiler' && u.mp >= 150 && !(u.stasisTimer > 0));
      if (df) {
        df.mp -= 150;
        G.plagues.push({ x: wx, y: wy, t: 0, maxT: 8, r: 85, team: df.team });
        G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.75, color: '#78ff58', maxR: 85 });
        SFX.plague();
        addAlert('瘟疫毒云已散布！', 'ok');
      } else { addAlert('需要污染者至少 150 能量！', 'warn'); }
      return;
    }
    if (mode === 'consume') {
      const df = units.find(u => u.type === 'defiler' && !(u.stasisTimer > 0));
      const ling = G.entities.find(e => e.team === TEAM_PLAYER && e.type === 'zergling' && e.hp > 0 && !e.isEgg && !(e.stasisTimer > 0) && dist(e.x, e.y, wx, wy) <= e.def.r + 34);
      if (df && ling) {
        ling.hp = 0; G.selectedIds.delete(ling.id); updateSupply(); G.particles.push({ x: ling.x, y: ling.y, vx: 0, vy: -10, life: 0.35, maxLife: 0.35, color: '#c83078', size: 6 });
        df.mp = Math.min(df.def.maxMp || 200, df.mp + 50);
        G.ripples.push({ x: df.x, y: df.y, t: 0, maxT: 0.5, color: '#80ff58', maxR: 30 });
        SFX.consume();
        addAlert('吞噬跳虫成功，污染者恢复 +50 MP！', 'ok');
      } else { addAlert('请点击友方跳虫进行吞噬！', 'warn'); }
      return;
    }
    if (mode === 'stasis') {
      const arb = units.find(u => u.type === 'arbiter' && u.mp >= 100 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
      if (arb) {
        arb.mp -= 100;
        let frozen = 0;
        for (const e of G.entities) {
          if (e.hp > 0 && !e.def.isBuilding && dist(e.x, e.y, wx, wy) <= 90) {
            e.stasisTimer = 8; frozen++;
          }
        }
        G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.75, color: '#68f4ff', maxR: 90 });
        SFX.stasis();
        addAlert(`静止力场冻结了 ${frozen} 个单位！`, 'ok');
      } else { addAlert('需要仲裁者至少 100 能量！', 'warn'); }
      return;
    }
    if (mode === 'arbiter_recall') {
      const arb = units.find(u => u.type === 'arbiter' && u.mp >= 150 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
      if (arb) {
        arb.mp -= 150;
        let recalled = 0;
        for (const e of G.entities) {
          if (e !== arb && e.team === TEAM_PLAYER && !e.def.isBuilding && e.hp > 0 && !(e.stasisTimer > 0) && dist(e.x, e.y, wx, wy) <= 120) {
            e.x = arb.x + (Math.random() - 0.5) * 44;
            e.y = arb.y + (Math.random() - 0.5) * 44;
            e.flash = 0.35; recalled++;
          }
        }
        G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.65, color: '#68f4ff', maxR: 120 });
        G.ripples.push({ x: arb.x, y: arb.y, t: 0, maxT: 0.65, color: '#68f4ff', maxR: 80 });
        SFX.stasis();
        addAlert(`仲裁者群体召回了 ${recalled} 个友军单位！`, 'ok');
      } else { addAlert('需要仲裁者至少 150 能量！', 'warn'); }
      return;
    }
    if (mode === 'vessel_emp') {
      const sv = units.find(u => u.type === 'vessel' && u.mp >= 100 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
      if (sv) {
        sv.mp -= 100;
        G.entities.forEach(e => {
          if (e !== sv && e.hp > 0 && !(e.stasisTimer > 0) && dist(e.x, e.y, wx, wy) <= 110) {
            e.shield = 0; e.mp = 0; e.flash = 0.28;
          }
        });
        G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.75, color: '#68b8ff', maxR: 110 });
        SFX.scan(); recordAction(); addAlert('⚡ 科学球 EMP 震荡波清零范围护盾与能量！', 'info'); refreshHud();
      } else { SFX.error(); addAlert('需要科学球至少 100 能量！', 'warn'); }
      return;
    }
    if (mode === 'emp') {
      const gh = units.find(u => u.type === 'ghost' && u.empCd <= 0 && !(u.stasisTimer > 0));
      if (gh) {
        gh.empCd = 16;
        G.entities.forEach(e => {
          if (e.team !== gh.team && e.hp > 0 && !(e.stasisTimer > 0) && dist(e.x, e.y, wx, wy) <= 105) {
            e.shield = 0; e.mp = 0; e.flash = 0.25;
          }
        });
        G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.7, color: '#68b8ff', maxR: 105 });
        SFX.scan(); recordAction(); addAlert('⚡ EMP 电磁脉冲命中目标区域！', 'info'); refreshHud();
      }
      return;
    }
    if (mode === 'storm') {
      const ht = units.find(u => u.type === 'templar' && u.mp >= 75 && !(u.stasisTimer > 0));
      if (ht) {
        ht.mp -= 75;
        G.storms.push({ x: wx, y: wy, t: 0, maxT: 4.0, team: ht.team });
        G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.7, color: '#68f4ff', maxR: 82 });
        SFX.storm(); recordAction(); addAlert('⚡ 灵能风暴已释放！', 'info'); refreshHud();
      } else { SFX.error(); addAlert('需要高阶圣堂至少 75 能量！', 'warn'); }
      return;
    }
    if (mode === 'yamato') {
      const tgt = G.entities.find(e => e.team === TEAM_ENEMY && e.hp > 0 && !(e.stasisTimer > 0) && isVisibleAt(e.x, e.y) && isDetectedBy(e, TEAM_PLAYER) && dist(wx, wy, e.x, e.y) <= e.def.r + 24);
      const bcs = units.filter(u => u.type === 'battlecruiser' && u.yamatoCd <= 0 && !(u.stasisTimer > 0) && !(u.lockdownTimer > 0));
      if (tgt && bcs.length > 0) {
        bcs.forEach(bc => {
          bc.yamatoCd = bc.def.yamatoCdMax; bc.yamatoBeamTimer = 1.1;
          bc.angle = Math.atan2(tgt.y - bc.y, tgt.x - bc.x);
          G.ripples.push({ x: bc.x, y: bc.y, t: 0, maxT: 0.5, color: '#ffae30', maxR: 48 });
          G.projectiles.push({ x: bc.x, y: bc.y, tx: tgt.x, ty: tgt.y, targetId: tgt.id, attackerId: bc.id, team: bc.team, dmg: 260, splash: 55, speed: 520, kind: 'yamato', t: 0 });
        });
        SFX.yamato();
        addAlert('[大和炮] Yamato Cannon firing! (260 高能毁灭伤害)', 'warn');
        refreshHud();
      } else { SFX.error(); addAlert('请点击视野内的敌方目标发射大和炮！', 'warn'); }
      return;
    }

    if (mode === 'repair') {
      const friend = G.entities.find(e => e.team === TEAM_PLAYER && !e.underConstruction && (e.def.isBuilding || e.def.mech) && !e.def.protoss && !e.def.zerg && !e.lifted && !(e.stasisTimer > 0) && e.hp > 0 && e.hp < e.maxHp && dist(wx, wy, e.x, e.y) <= e.def.r + 16);
      if (friend) {
        units.filter(u => u.type === 'scv').forEach(u => { u.state = 'repair'; u.targetId = friend.id; });
        SFX.order(); recordAction(); addAlert(`SCV 正在前往维修 ${friend.def.cn}`, 'info');
      } else { SFX.error(); addAlert('请点击受损的人族建筑或机械单位！', 'warn'); }
      return;
    }

    const clickedEnemy = G.entities.find(e => e.team === TEAM_ENEMY && e.hp > 0 && !(e.stasisTimer > 0) && isVisibleAt(e.x, e.y) && isDetectedBy(e, TEAM_PLAYER) && dist(wx, wy, e.x, e.y) <= e.def.r + 12);
    if (clickedEnemy) {
      clickedEnemy.targetFlash = 0.55;
      units.forEach(u => { u.state = 'attack'; u.targetId = clickedEnemy.id; u.waypoints = []; });
      G.ripples.push({ x: clickedEnemy.x, y: clickedEnemy.y, t: 0, maxT: 0.45, color: '#ff4040', maxR: 24 });
      SFX.order(); recordAction(); return;
    }

    if (mode === 'smart') {
      const clickedRes = G.resources.find(r => r.amount > 0 && dist(wx, wy, r.x, r.y) <= r.r + 14);
      if (clickedRes && units.some(u => u.def.worker)) {
        if (clickedRes.kind === 'geyser' && !clickedRes.refineryId) addAlert('请先在瓦斯泉眼上建造精炼厂！', 'warn');
        else {
          units.filter(u => u.def.worker).forEach(u => { u.state = 'gather'; u.resId = clickedRes.id; u.waypoints = []; });
          G.ripples.push({ x: clickedRes.x, y: clickedRes.y, t: 0, maxT: 0.45, color: '#58f8ff', maxR: 22 });
          SFX.order(); recordAction(); return;
        }
      }
      const clickedSite = G.entities.find(e => e.team === TEAM_PLAYER && e.underConstruction && !e.def.protoss && !e.def.zerg && dist(wx, wy, e.x, e.y) <= e.def.r + 14);
      if (clickedSite && units.some(u => u.type === 'scv')) {
        units.filter(u => u.type === 'scv').forEach(u => { u.state = 'build'; u.buildTargetId = clickedSite.id; u.waypoints = []; });
        G.ripples.push({ x: clickedSite.x, y: clickedSite.y, t: 0, maxT: 0.45, color: '#60f0ff', maxR: 26 });
        SFX.order(); recordAction();
        addAlert(`🔧 SCV 正在恢复建造 ${clickedSite.def.cn}`, 'info');
        updateTopHud(); refreshHud(); return;
      }
      const clickedDamaged = G.entities.find(e => e.team === TEAM_PLAYER && !e.underConstruction && (e.def.isBuilding || e.def.mech) && !e.def.protoss && !e.def.zerg && !e.lifted && !(e.stasisTimer > 0) && e.hp > 0 && e.hp < e.maxHp && dist(wx, wy, e.x, e.y) <= e.def.r + 14);
      if (clickedDamaged && units.some(u => u.type === 'scv')) {
        units.filter(u => u.type === 'scv').forEach(u => { u.state = 'repair'; u.targetId = clickedDamaged.id; });
        G.ripples.push({ x: clickedDamaged.x, y: clickedDamaged.y, t: 0, maxT: 0.45, color: '#60f0ff', maxR: 26 });
        SFX.order(); recordAction(); addAlert(`SCV 正在前往维修 ${clickedDamaged.def.cn}`, 'info'); return;
      }
    }

    const isAtk = mode === 'attack';
    const cols = Math.ceil(Math.sqrt(units.length));
    units.forEach((u, idx) => {
      const col = idx % cols - (cols - 1) / 2, row = Math.floor(idx / cols) - (Math.ceil(units.length / cols) - 1) / 2;
      const destX = clamp(wx + col * 28, 20, MAP_W - 20), destY = clamp(wy + row * 28, 20, MAP_H - 20);
      if (queueShift && (u.state === 'move' || u.state === 'attackMove')) {
        u.waypoints.push({ x: destX, y: destY, mode: isAtk ? 'attackMove' : 'move' });
        if (idx === 0) G.floatTexts.push({ x: wx, y: wy - 12, text: `+路径${u.waypoints.length}`, color: '#78ff88', life: 0.7 });
      } else {
        u.waypoints = []; u.targetId = null; u.transportTargetId = null; u.bunkerTargetId = null; u.buildTargetId = null; if (u.landTarget) u.landTarget = null;
        u.state = isAtk ? 'attackMove' : 'move';
        u.tx = destX; u.ty = destY;
      }
    });
    G.ripples.push({ x: wx, y: wy, t: 0, maxT: 0.45, color: isAtk ? '#ff5050' : '#48f848', maxR: 22 });
    SFX.order(); recordAction();
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width ? (G.viewW / rect.width) : 1;
    const scaleY = rect.height ? (G.viewH / rect.height) : 1;
    const sx = (clientX - rect.left) * scaleX;
    const sy = (clientY - rect.top) * scaleY;
    return { sx, sy, wx: sx + G.camX, wy: sy + G.camY };
  }

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (!G.running || G.paused) return;
    G.followId = null;
    G.edgeScrollCandidate = '';
    G.edgeScrollSince = 0;
    if (e.shiftKey) G.camX = clamp(G.camX + e.deltaY * 0.65, 0, Math.max(0, MAP_W - G.viewW));
    else {
      G.camX = clamp(G.camX + e.deltaX * 0.65, 0, Math.max(0, MAP_W - G.viewW));
      G.camY = clamp(G.camY + e.deltaY * 0.65, 0, getMaxCameraY());
    }
  }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    SFX.unlock();
    if (!G.running || G.paused) return;
    const p = updatePointerScreenCoords(e.clientX, e.clientY, 'pointerdown', e.isTrusted, e.buttons ?? 1) || screenToWorld(e.clientX, e.clientY);

    if (e.button === 2) {
      if (G.cmdMode !== 'normal') { cancelModes(); SFX.click(); addAlert('已取消当前指令', 'info'); return; }
      issueSmartCommand(p.wx, p.wy, 'smart', e.shiftKey); return;
    }
    if (e.button === 1 || (G.touchPanMode && G.cmdMode === 'normal')) {
      G.drag.active = true; G.drag.panning = true;
      G.drag.startClientX = e.clientX; G.drag.startClientY = e.clientY;
      G.drag.startCamX = G.camX; G.drag.startCamY = G.camY;
      canvas.setPointerCapture(e.pointerId); return;
    }
    if ((e.altKey || G.cmdMode === 'ping') && e.button === 0) {
      G.cmdMode = 'normal'; document.getElementById('btn-mini-ping')?.classList.remove('active');
      G.ripples.push({ x: p.wx, y: p.wy, t: 0, maxT: 1.1, color: '#58f4ff', maxR: 54 });
      G.miniPings.push({ x: p.wx, y: p.wy, t: 0, maxT: 5.0, color: '#58f4ff', tactical: true });
      G.ai.lastAlertX = p.wx; G.ai.lastAlertY = p.wy;
      SFX.scan(); recordAction(); addAlert('📡 已标记战术信号点 (按 Space 快速跳转)！', 'info');
      return;
    }
    if (G.cmdMode === 'build' && G.pendingBuild) { confirmBuildPlacement(p.wx, p.wy); return; }
    if (G.cmdMode === 'land') { confirmBuildingLand(p.wx, p.wy); return; }
    if (G.cmdMode === 'rally' || G.cmdMode === 'move' || G.cmdMode === 'attack' || G.cmdMode === 'patrol' || G.cmdMode === 'repair' || G.cmdMode === 'yamato' || G.cmdMode === 'nuke' || G.cmdMode === 'emp' || G.cmdMode === 'vessel_emp' || G.cmdMode === 'matrix' || G.cmdMode === 'restoration' || G.cmdMode === 'hallucination' || G.cmdMode === 'broodling' || G.cmdMode === 'lockdown' || G.cmdMode === 'flare' || G.cmdMode === 'feedback' || G.cmdMode === 'mindcontrol' || G.cmdMode === 'maelstrom' || G.cmdMode === 'dweb' || G.cmdMode === 'ensnare' || G.cmdMode === 'parasite' || G.cmdMode === 'irradiate' || G.cmdMode === 'swarm' || G.cmdMode === 'plague' || G.cmdMode === 'consume' || G.cmdMode === 'stasis' || G.cmdMode === 'arbiter_recall' || G.cmdMode === 'storm' || G.cmdMode === 'scan') {
      issueSmartCommand(p.wx, p.wy, G.cmdMode, e.shiftKey);
      G.cmdMode = 'normal'; refreshHud(); return;
    }

    G.drag.active = true; G.drag.panning = false;
    G.drag.x1 = p.sx; G.drag.y1 = p.sy; G.drag.x2 = p.sx; G.drag.y2 = p.sy;
    canvas.setPointerCapture(e.pointerId);
  });

  function updatePointerScreenCoords(clientX, clientY, evType = 'pointermove', isTrusted = false, buttons = 0) {
    const rect = canvas.getBoundingClientRect();
    const inside = rect.width > 0 && rect.height > 0 &&
      clientX >= rect.left && clientX <= rect.right &&
      clientY >= rect.top && clientY <= rect.bottom;
    if (!inside) {
      G.mouseInViewport = false;
      G.mouseScreen.x = -100; G.mouseScreen.y = -100;
      G.mouseClient.x = -100; G.mouseClient.y = -100;
      return null;
    }
    const p = screenToWorld(clientX, clientY);
    if (Math.abs(clientX - G.mouseClient.x) > 0.5 || Math.abs(clientY - G.mouseClient.y) > 0.5) G.mouseMovedAt = performance.now();
    G.mouseInViewport = true;
    G.mouseScreen.x = p.sx; G.mouseScreen.y = p.sy;
    G.mouseClient.x = clientX; G.mouseClient.y = clientY;
    G.mouseWorld.x = p.wx; G.mouseWorld.y = p.wy;
    let hitTag = 'canvas';
    try {
      const h = (typeof document.elementFromPoint === 'function') ? document.elementFromPoint(clientX, clientY) : null;
      if (h) hitTag = (h.tagName || '').toLowerCase() + (h.id ? '#' + h.id : '') + (h.className && typeof h.className === 'string' ? '.' + h.className.trim().split(/\s+/)[0] : '');
    } catch (_) {}
    G.lastPointerInfo = { type: evType, isTrusted: !!isTrusted, buttons: Number(buttons || 0), clientX, clientY, sx: p.sx, sy: p.sy, hitTag, ts: performance.now() };
    return p;
  }
  function clearPointerViewport(ev) {
    G.mouseInViewport = false;
    G.mouseScreen.x = -100; G.mouseScreen.y = -100;
    G.mouseClient.x = -100; G.mouseClient.y = -100;
    G.edgeScrollCandidate = '';
    G.edgeScrollSince = 0;
    G.edgeScrollArmed = false;
    G.miniDragging = false;
    const evType = (ev && ev.type) ? ev.type : 'leave';
    if (evType === 'blur' || evType === 'pointercancel' || evType === 'visibilitychange') {
      G.drag.active = false;
      G.drag.panning = false;
    }
    G.lastPointerInfo = { type: evType, isTrusted: !!(ev && ev.isTrusted), buttons: 0, clientX: -100, clientY: -100, sx: -100, sy: -100, hitTag: 'outside', ts: performance.now() };
  }
  window.addEventListener('pointermove', e => {
    const p = updatePointerScreenCoords(e.clientX, e.clientY, 'pointermove', e.isTrusted, e.buttons || 0);
    if (!p || !G.drag.active) return;
    if (G.drag.panning) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width ? (G.viewW / rect.width) : 1;
      const scaleY = rect.height ? (G.viewH / rect.height) : 1;
      G.camX = clamp(G.drag.startCamX - (e.clientX - G.drag.startClientX) * scaleX, 0, Math.max(0, MAP_W - G.viewW));
      G.camY = clamp(G.drag.startCamY - (e.clientY - G.drag.startClientY) * scaleY, 0, getMaxCameraY());
    } else { G.drag.x2 = p.sx; G.drag.y2 = p.sy; }
  });
  window.addEventListener('mousemove', e => { updatePointerScreenCoords(e.clientX, e.clientY, 'mousemove', e.isTrusted, e.buttons || 0); });
  window.addEventListener('blur', clearPointerViewport);
  window.addEventListener('pointercancel', clearPointerViewport);
  document.addEventListener('mouseleave', clearPointerViewport);
  document.addEventListener('pointerleave', clearPointerViewport);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearPointerViewport({ type: 'visibilitychange' }); });
  document.addEventListener('fullscreenchange', () => {
    clearPointerViewport({ type: 'fullscreenchange' });
    G.mapViewportH = getMapViewportHeight();
    G.camX = clamp(G.camX, 0, Math.max(0, MAP_W - G.viewW));
    G.camY = clamp(G.camY, 0, getMaxCameraY());
  });
  if (document.documentElement) document.documentElement.addEventListener('mouseleave', clearPointerViewport);

  canvas.addEventListener('pointerup', e => {
    if (!G.drag.active) return;
    const wasPan = G.drag.panning;
    G.drag.active = false; G.drag.panning = false;
    if (wasPan) return;

    const p = screenToWorld(e.clientX, e.clientY);
    if (Math.hypot(G.drag.x2 - G.drag.x1, G.drag.y2 - G.drag.y1) > 14) {
      const wx1 = Math.min(G.drag.x1, G.drag.x2) + G.camX, wy1 = Math.min(G.drag.y1, G.drag.y2) + G.camY;
      const wx2 = Math.max(G.drag.x1, G.drag.x2) + G.camX, wy2 = Math.max(G.drag.y1, G.drag.y2) + G.camY;
      const found = G.entities.filter(u => u.team === TEAM_PLAYER && !u.def.isBuilding && u.hp > 0 && u.x + u.def.r >= wx1 && u.x - u.def.r <= wx2 && u.y + u.def.r >= wy1 && u.y - u.def.r <= wy2).slice(0, 12);
      if (found.length > 0) {
        found.forEach(u => { u.selPulse = 0.25; }); G.selectedIds = new Set(found.map(u => u.id));
        const hpSum = found.reduce((a, u) => a + Math.max(0, u.hp), 0);
        const maxSum = found.reduce((a, u) => a + Math.max(1, u.maxHp), 0);
        const hpPct = Math.round((hpSum / Math.max(1, maxSum)) * 100);
        G.boxBadge = { x: Math.min(G.drag.x1, G.drag.x2), y: Math.max(24, Math.min(G.drag.y1, G.drag.y2) - 18), text: `框选 ${found.length}${found.length >= 12 ? '/12(满编)' : ''} · 均血 ${hpPct}%`, t: 2.0, maxT: 2.0 };
        G.buildSubMenu = false; G.portraitTalk = 0.7; SFX.click(); recordAction(); playRadioQuote(found[0]); refreshHud();
        return;
      }
    }

    const hitCrit = G.critters.find(cr => cr.alive && isVisibleAt(cr.x, cr.y) && dist(p.wx, p.wy, cr.x, cr.y) <= 16);
    if (hitCrit) {
      hitCrit.pokes++;
      SFX.click();
      if (hitCrit.pokes >= 8) {
        hitCrit.alive = false; SFX.explode(); spawnExplosion(hitCrit.x, hitCrit.y, 18, '#ff5030');
        G.decals.push({ x: hitCrit.x, y: hitCrit.y, r: 14, color: 'rgba(150,24,24,0.6)' });
        addAlert('💥 暴雪经典彩蛋：你把中立小动物点爆了！', 'warn');
      } else {
        const lines = ['*Moo?*', '*哼唧*', '别戳了…', '再戳我就炸给你看！', '警告：体温飙升！', '要…要炸了！', '3…2…1…'];
        G.floatTexts.push({ x: hitCrit.x, y: hitCrit.y - 16, text: lines[Math.min(hitCrit.pokes - 1, lines.length - 1)], color: hitCrit.pokes >= 5 ? '#ff7858' : '#ffe878', life: 1.0 });
        if (hitCrit.pokes === 4) addAlert('[中立生物]: "别再戳我了！再戳我就炸给你看..."', 'info');
      }
      return;
    }
    const clickedCandidates = G.entities.filter(u => {
      if (u.hp <= 0) return false;
      if (u.team === TEAM_ENEMY && (!isVisibleAt(u.x, u.y) || !isDetectedBy(u, TEAM_PLAYER))) return false;
      const uy = (u.def.flying || u.lifted) ? (u.y - 6) : u.y;
      return dist(p.wx, p.wy, u.x, uy) <= u.def.r + 12 || dist(p.wx, p.wy, u.x, u.y) <= u.def.r + 12;
    });
    clickedCandidates.sort((a, b) => {
      const pa = (a.team === TEAM_PLAYER ? 0 : 2) + (a.def.isBuilding ? 1 : 0);
      const pb = (b.team === TEAM_PLAYER ? 0 : 2) + (b.def.isBuilding ? 1 : 0);
      if (pa !== pb) return pa - pb;
      return dist(p.wx, p.wy, a.x, a.y) - dist(p.wx, p.wy, b.x, b.y);
    });
    const clicked = clickedCandidates[0] || null;
    if (e.pointerType === 'touch' && G.selectedIds.size > 0 && (!clicked || clicked.team === TEAM_ENEMY)) {
      issueSmartCommand(p.wx, p.wy, 'smart', false); return;
    }
    if (clicked) {
      const now = performance.now();
      const sameTypeSelect = clicked.team === TEAM_PLAYER && (e.ctrlKey || (G.lastClick.id === clicked.id && now - G.lastClick.time < 380));
      if (sameTypeSelect) {
        const same = G.entities.filter(u => u.hp > 0 && u.team === TEAM_PLAYER && u.type === clicked.type && u.x >= G.camX && u.x <= G.camX + G.viewW && u.y >= G.camY && u.y <= G.camY + G.viewH).sort((a, b) => (a.id === clicked.id ? -1 : b.id === clicked.id ? 1 : ((b.hp + (b.shield || 0)) - (a.hp + (a.shield || 0))))).slice(0, 12);
        G.selectedIds = new Set(same.map(u => u.id));
      } else if (e.shiftKey && clicked.team === TEAM_PLAYER) {
        if (G.selectedIds.has(clicked.id)) G.selectedIds.delete(clicked.id);
        else if (G.selectedIds.size < 12) G.selectedIds.add(clicked.id);
      } else G.selectedIds = new Set([clicked.id]);
      G.selectedResId = null; G.lastClick = { time: now, id: clicked.id };
      G.buildSubMenu = false; G.portraitTalk = 0.6; SFX.click(); recordAction(); refreshHud();
    } else if (e.pointerType !== 'touch') {
      G.selectedIds.clear(); G.buildSubMenu = false;
      const hitRes = G.resources.find(r => r.amount > 0 && isVisibleAt(r.x, r.y) && dist(p.wx, p.wy, r.x, r.y) <= r.r + 12);
      G.selectedResId = hitRes ? hitRes.id : null;
      if (hitRes) SFX.click();
      refreshHud();
    }
  });

  // Minimap
  let miniDrag = false;
  function handleMinimap(e) {
    const rect = miniCanvas.getBoundingClientRect();
    const rx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const ry = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    if (G.cmdMode === 'scan') { castScannerSweep(rx * MAP_W, ry * MAP_H, true); return; }
    if ((e.altKey || G.cmdMode === 'ping') && e.button === 0) {
      G.cmdMode = 'normal'; document.getElementById('btn-mini-ping')?.classList.remove('active');
      G.miniPings.push({ x: rx * MAP_W, y: ry * MAP_H, t: 0, maxT: 5.0, color: '#58f4ff', tactical: true });
      G.ripples.push({ x: rx * MAP_W, y: ry * MAP_H, t: 0, maxT: 1.1, color: '#58f4ff', maxR: 54 });
      G.ai.lastAlertX = rx * MAP_W; G.ai.lastAlertY = ry * MAP_H;
      SFX.scan(); recordAction(); addAlert('📡 小地图战术信号已标记 (按 Space 快速跳转)！', 'info'); return;
    }
    if (e.button === 0 && (G.cmdMode === 'rally' || G.cmdMode === 'attack' || G.cmdMode === 'move' || G.cmdMode === 'patrol') && G.selectedIds.size > 0) {
      const mCol = G.cmdMode === 'attack' ? '#ff4848' : (G.cmdMode === 'patrol' || G.cmdMode === 'rally' ? '#60e8ff' : '#48f848');
      G.miniPings.push({ x: rx * MAP_W, y: ry * MAP_H, t: 0, color: mCol });
      issueSmartCommand(rx * MAP_W, ry * MAP_H, G.cmdMode, e.shiftKey);
      G.cmdMode = 'normal'; refreshHud(); return;
    }
    if (e.button === 2 && G.selectedIds.size > 0) {
      const mode2 = G.cmdMode === 'attack' ? 'attack' : 'smart';
      const wx = rx * MAP_W, wy = ry * MAP_H;
      const col2 = mode2 === 'attack' ? '#ff4848' : '#48f848';
      G.miniPings.push({ x: wx, y: wy, t: 0, color: col2 });
      const movers = [...G.selectedIds].map(getEntity).filter(u => u && u.team === TEAM_PLAYER && (!u.def.isBuilding || u.lifted));
      if (movers.length > 0) {
        const cx = movers.reduce((a, u) => a + u.x, 0) / movers.length;
        const cy = movers.reduce((a, u) => a + u.y, 0) / movers.length;
        G.miniOrderLine = { x1: cx, y1: cy, x2: wx, y2: wy, color: col2, t: 1.25 };
        addAlert(`${mode2 === 'attack' ? '⚔ 小地图进攻指令' : '🗺 小地图移动指令'}：${movers.length} 单位 → (${Math.round(wx)}, ${Math.round(wy)})`, 'info');
      }
      issueSmartCommand(wx, wy, mode2, e.shiftKey);
    }
    else centerCameraOn(rx * MAP_W, ry * MAP_H);
  }
  portCanvas.style.cursor = 'pointer';
  portCanvas.title = '单击：定位镜头至选中单位 · 双击：镜头跟随选中单位';
  portCanvas.addEventListener('click', ev => {
    ev.preventDefault(); ev.stopPropagation();
    const lead = [...G.selectedIds].map(getEntity).find(Boolean);
    if (!lead) return;
    centerCameraOn(lead.x, lead.y);
    G.ripples.push({ x: lead.x, y: lead.y, t: 0, maxT: 0.55, color: '#58f4ff', maxR: 40 });
    const pl = document.getElementById('portrait-label');
    if (pl && !G.followId) { pl.textContent = '🎯 已定位'; setTimeout(() => refreshHud(), 900); }
    SFX.click(); recordAction();
  });
  function toggleFollowSelected() {
    SFX.unlock();
    const lead = [...G.selectedIds].map(getEntity).find(Boolean);
    if (!lead) {
      if (G.followId) { G.followId = null; addAlert('已解除镜头跟随', 'info'); SFX.click(); renderPortrait(); }
      else { addAlert('请先选中一个单位再开启镜头跟随 (Ctrl+F)', 'warn'); }
      return;
    }
    G.followId = (G.followId === lead.id) ? null : lead.id;
    if (G.followId) centerCameraOn(lead.x, lead.y);
    addAlert(G.followId ? `🎥 镜头跟随中：${lead.def.cn}（再按 Ctrl+F 或点击标签解除）` : '已解除镜头跟随', 'info');
    SFX.click(); recordAction(); refreshHud(); renderPortrait();
  }
  portCanvas.addEventListener('dblclick', ev => { ev.preventDefault(); ev.stopPropagation(); toggleFollowSelected(); });
  document.getElementById('portrait-label')?.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); toggleFollowSelected(); });
  miniCanvas.addEventListener('contextmenu', e => e.preventDefault());
  document.getElementById('btn-mini-ping')?.addEventListener('click', () => {
    SFX.unlock(); SFX.click();
    G.cmdMode = G.cmdMode === 'ping' ? 'normal' : 'ping';
    document.getElementById('btn-mini-ping').classList.toggle('active', G.cmdMode === 'ping');
    if (G.cmdMode === 'ping') addAlert('📡 信号模式：左键点击小地图或战场标记 5 秒战术信号！', 'info');
  });
  miniCanvas.addEventListener('pointerdown', e => { SFX.unlock(); miniDrag = (e.button !== 2 && !e.altKey && G.cmdMode === 'normal'); G.miniDragging = !!miniDrag; handleMinimap(e); });
  window.addEventListener('pointermove', e => { G.miniDragging = !!miniDrag; if (miniDrag) handleMinimap(e); });
  window.addEventListener('pointerup', () => { miniDrag = false; G.miniDragging = false; });
  window.addEventListener('pointercancel', () => { miniDrag = false; G.miniDragging = false; });
  window.addEventListener('blur', () => { miniDrag = false; G.miniDragging = false; });

  const cheatBar = document.getElementById('cheat-bar');
  const cheatInput = document.getElementById('cheat-input');
  cheatInput.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.code === 'Escape') { cheatBar.classList.remove('visible'); cheatInput.value = ''; cheatInput.blur(); }
    else if (e.code === 'Enter') {
      const code = cheatInput.value.trim().toLowerCase();
      cheatBar.classList.remove('visible'); cheatInput.value = ''; cheatInput.blur();
      if (code === 'show me the money') { G.minerals += 10000; G.gas += 10000; SFX.ready(); addAlert('Cheat Enabled: +10,000 矿 / +10,000 气！', 'warn'); updateTopHud(); }
      else if (code === 'black sheep wall') { G.cheats.fogOff = !G.cheats.fogOff; updateFog(); SFX.scan(); addAlert('Cheat Enabled: 全图视野已切换！', 'warn'); }
      else if (code === 'power overwhelming') { G.cheats.god = !G.cheats.god; SFX.ready(); addAlert('Cheat Enabled: 我方部队无敌模式已切换！', 'warn'); }
      else if (code === 'operation cwal') { G.cheats.fast = !G.cheats.fast; SFX.ready(); addAlert('Cheat Enabled: 5倍极速建造与训练已切换！', 'warn'); }
      else if (code === 'something for nothing') { G.upgrades.atk = Math.min(3, G.upgrades.atk + 1); G.upgrades.arm = Math.min(3, G.upgrades.arm + 1); if (G.activeResearch && G.upgrades[G.activeResearch.kind] >= 3) G.activeResearch = null; SFX.ready(); addAlert(`Cheat Enabled: 全军攻防立刻升级至 Lv.${G.upgrades.atk}！`, 'warn'); refreshHud(); }
      else if (code === 'food for thought') { G.cheats.noSupply = !G.cheats.noSupply; updateSupply(); SFX.ready(); addAlert('Cheat Enabled: 200 无限人口上限已切换！', 'warn'); }
      else if (code === 'there is no cow level') { SFX.ready(); addAlert('Cheat Enabled: 任务直接胜利！', 'warn'); finishMatch(true); }
      else if (code === 'gg' || code === 'gg wp') { addAlert(`[指挥官]: ${code}`, 'warn'); finishMatch(false); }
      else if (code) addAlert(`[指挥官]: ${code}`, 'info');
    }
  });

  document.addEventListener('click', ev => {
    if (G.running && !G.paused && ev.target && ev.target.closest && ev.target.closest('button')) {
      const btn = ev.target.closest('button');
      if (btn && typeof btn.blur === 'function') btn.blur();
    }
  }, true);
  window.addEventListener('keydown', e => {
    if (e.code === 'Tab' && G.running && !G.paused && document.activeElement !== cheatInput) {
      e.preventDefault();
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }
    G.keys[e.code] = true;
    if (!G.running) return;
    if (e.code === 'Enter' && !G.paused) { e.preventDefault(); cheatBar.classList.add('visible'); cheatInput.focus(); return; }
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyD') {
      e.preventDefault();
      G.edgeDiagPinned = !G.edgeDiagPinned;
      const pEl = document.getElementById('edge-diag-panel');
      if (pEl) pEl.style.display = G.edgeDiagPinned ? 'block' : 'none';
      return;
    }
    if (e.code === 'F9') { e.preventDefault(); e.stopPropagation(); const mo = document.getElementById('modal-objectives'); if (mo && mo.style.display === 'block') closeObjectivesModal(); else openObjectivesModal(); return; }
    if (e.code === 'F11') { e.preventDefault(); e.stopPropagation(); const ml = document.getElementById('modal-log'); if (ml && ml.style.display === 'block') closeMessageLogModal(); else openMessageLogModal(); return; }
    if (e.code === 'F10') { e.preventDefault(); openGameMenu(); return; }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyA') {
      e.preventDefault(); e.stopPropagation(); document.getElementById('btn-army')?.click(); return;
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyF') {
      e.preventDefault(); e.stopPropagation(); toggleFollowSelected(); return;
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyM') {
      e.preventDefault(); SFX.unlock(); SFX.bgmOn = !SFX.bgmOn;
      const b = document.getElementById('btn-menu-bgm');
      if (b) b.textContent = SFX.bgmOn ? '背景音乐: 开 (TOGGLE BGM)' : '背景音乐: 关 (TOGGLE BGM)';
      addAlert(SFX.bgmOn ? '🎵 背景音乐已开启 (Ctrl+M)' : '🔇 背景音乐已静音 (Ctrl+M)', 'info');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
      e.preventDefault(); SFX.unlock(); SFX.enabled = !SFX.enabled;
      const b = document.getElementById('btn-audio');
      if (b) { b.textContent = SFX.enabled ? '音效:开' : '音效:关'; b.classList.toggle('active', SFX.enabled); }
      addAlert(SFX.enabled ? '🔊 战斗音效已开启 (Ctrl+S)' : '🔇 战斗音效已静音 (Ctrl+S)', 'info');
      return;
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'Equal' || e.code === 'NumpadAdd')) {
      e.preventDefault();
      G.speedIdx = Math.min(SPEEDS.length - 1, G.speedIdx + 1);
      G.gameSpeed = SPEEDS[G.speedIdx].v;
      document.getElementById('btn-speed').textContent = '速度:' + SPEEDS[G.speedIdx].name;
      SFX.click(); addAlert(`⏩ 游戏速度: ${SPEEDS[G.speedIdx].name} (+)`, 'info');
      return;
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'Minus' || e.code === 'NumpadSubtract')) {
      e.preventDefault();
      G.speedIdx = Math.max(0, G.speedIdx - 1);
      G.gameSpeed = SPEEDS[G.speedIdx].v;
      document.getElementById('btn-speed').textContent = '速度:' + SPEEDS[G.speedIdx].name;
      SFX.click(); addAlert(`⏪ 游戏速度: ${SPEEDS[G.speedIdx].name} (-)`, 'info');
      return;
    }
    if (e.code === 'Pause' || ((e.ctrlKey || e.metaKey) && e.code === 'KeyP')) {
      e.preventDefault(); e.stopPropagation();
      toggleLightPause();
      return;
    }
    if (G.paused) {
      if (e.code === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        const mh = document.getElementById('modal-help');
        const ma = document.getElementById('modal-assets');
        const mo = document.getElementById('modal-objectives');
        const ml = document.getElementById('modal-log');
        if (ma && ma.style.display === 'block') {
          if (typeof _spritePreviewTimer !== 'undefined' && _spritePreviewTimer) { clearInterval(_spritePreviewTimer); _spritePreviewTimer = null; }
          ma.style.display = 'none'; G.paused = false; document.getElementById('overlay-screen').classList.add('hidden'); syncPauseBanner(); SFX.click();
        }
        else if (mo && mo.style.display === 'block') closeObjectivesModal();
        else if (ml && ml.style.display === 'block') closeMessageLogModal();
        else if (mh && mh.style.display === 'block') { mh.style.display = 'none'; G.paused = false; document.getElementById('overlay-screen').classList.add('hidden'); syncPauseBanner(); SFX.click(); }
        else if (document.getElementById('modal-menu')?.style.display === 'block') closeGameMenu();
        /* lightweight pause resumes via Ctrl+P / Pause / banner click, never Escape */
      }
      return;
    }
    if (e.shiftKey && e.code === 'Slash') { e.preventDefault(); e.stopPropagation(); openHelpModal('hotkeys'); return; }
    if (e.code === 'F8') { e.preventDefault(); e.stopPropagation(); openHelpModal('tech'); return; }

    if (e.code === 'Backspace') {
      e.preventDefault();
      const bases = G.entities.filter(u => u.team === TEAM_PLAYER && u.hp > 0 && (u.type === 'cc' || u.type === 'nexus' || u.type === 'hatchery'));
      if (bases.length > 0) {
        const idx = G.baseCycleIdx % bases.length;
        const b = bases[idx]; G.baseCycleIdx++; G.followId = null;
        centerCameraOn(b.x, b.y);
        if (e.shiftKey) { G.selectedResId = null; G.selectedIds = new Set([b.id]); refreshHud(); }
        G.ripples.push({ x: b.x, y: b.y, t: 0, maxT: 0.5, color: '#58f4ff', maxR: 54 });
        SFX.click(); recordAction(); renderPortrait();
        addAlert(`🏛 切换至基地 (${idx + 1}/${bases.length})：${b.def.cn}`, 'info');
      }
      return;
    }
    if (e.code === 'F3' || e.code === 'F4') {
      e.preventDefault();
      if (e.shiftKey) saveCamBookmark(e.code);
      else if (G.camBookmarks && G.camBookmarks[e.code]) jumpCamBookmark(e.code);
      else saveCamBookmark(e.code);
      return;
    }
    if (e.code === 'AltLeft' || e.code === 'AltRight') { return; }
    if (e.code === 'Home' && e.shiftKey) {
      const b = G.entities.find(u => u.team === TEAM_PLAYER && (u.type === 'cc' || u.type === 'nexus' || u.type === 'hatchery'));
      if (b) {
        let n = 0;
        G.entities.forEach(u => { if (u.team === TEAM_PLAYER && !u.def.isBuilding && !u.def.worker && !u.sieged) { u.state = 'attackMove'; u.tx = b.x + 60; u.ty = b.y + 50; n++; } });
        SFX.alert(); addAlert(`[紧急回防] 已召回 ${n} 名部队火速驰援主基地！`, 'warn'); centerCameraOn(b.x, b.y);
      }
      return;
    }
    if (e.code === 'Home') { focusBase(); return; }
    if (e.code === 'F1') {
      e.preventDefault();
      if (e.shiftKey && !e.ctrlKey && !e.metaKey) {
        autoAssignIdleWorkers();
      } else if (e.ctrlKey || e.metaKey) {
        const idles = G.entities.filter(u => u.team === TEAM_PLAYER && u.def.worker && u.state === 'idle' && u.hp > 0).slice(0, 12);
        if (idles.length > 0) {
          G.selectedIds = new Set(idles.map(u => u.id));
          centerCameraOn(idles[0].x, idles[0].y);
          SFX.click(); recordAction(); refreshHud();
          addAlert(`已全选 ${idles.length} 名空闲农民！(Ctrl+F1)`, 'info');
        } else { SFX.error(); addAlert('当前没有空闲农民', 'info'); }
      } else { selectIdleScv(); }
      return;
    }
    if (e.code === 'F2') { e.preventDefault(); selectAllArmy(); return; }
    if (e.code === 'F5' && e.shiftKey) {
      e.preventDefault();
      const prods = G.entities.filter(u => u.team === TEAM_PLAYER && !u.underConstruction && ['barracks','factory','starport','gateway','hatchery'].includes(u.type) && u.hp > 0);
      if (prods.length > 0) {
        G.selectedIds = new Set(prods.slice(0, 12).map(u => u.id));
        centerCameraOn(prods[0].x, prods[0].y); SFX.click(); recordAction(); refreshHud();
        addAlert(`已全选 ${Math.min(12, prods.length)} 座产兵建筑！(Shift+F5)`, 'info');
      }
      return;
    }
    if (e.code === 'Space') { e.preventDefault(); centerCameraOn(G.ai.lastAlertX, G.ai.lastAlertY); SFX.click(); recordAction(); return; }
    if (e.code === 'Tab') {
      e.preventDefault();
      if (G.selectedIds.size <= 1) return;
      e.preventDefault();
      const ents = [...G.selectedIds].map(getEntity).filter(u => u && u.hp > 0);
      const types = [];
      for (const u of ents) { if (!types.includes(u.type)) types.push(u.type); }
      if (types.length > 1) {
        const reordered = e.shiftKey
          ? [...ents.filter(u => u.type === types[types.length - 1]), ...ents.filter(u => u.type !== types[types.length - 1])]
          : [...ents.filter(u => u.type !== types[0]), ...ents.filter(u => u.type === types[0])];
        G.selectedIds = new Set(reordered.map(u => u.id));
        const lead = reordered[0];
        G.activeSubType = lead ? lead.type : null;
        if (lead) G.floatTexts.push({ x: lead.x, y: lead.y - 24, text: `▸ ${lead.def.cn}`, color: '#78f4ff', life: 0.75 });
      } else {
        const arr = [...G.selectedIds]; arr.push(arr.shift()); G.selectedIds = new Set(arr);
        const lead = getEntity(arr[0]);
        G.activeSubType = lead ? lead.type : null;
      }
      G.buildSubMenu = false; G.cmdMode = 'normal'; G.pendingBuild = null;
      SFX.click(); recordAction(); refreshHud(); renderPortrait(); return;
    }

    if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'].includes(e.code)) {
      const n = Number(e.code.slice(-1));
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        G.controlGroups[n] = [...G.selectedIds].filter(id => { const u = getEntity(id); return u && u.team === TEAM_PLAYER && u.hp > 0; }).slice(0, 12);
        addAlert(`编队 ${n} 已保存 (${G.controlGroups[n].length} 单位)`, 'info'); updateCgTabs();
      } else if (e.altKey && G.selectedIds.size > 0) {
        e.preventDefault();
        for (let k = 1; k <= 9; k++) {
          if (k !== n && G.controlGroups[k]) G.controlGroups[k] = G.controlGroups[k].filter(id => !G.selectedIds.has(id));
        }
        G.controlGroups[n] = [...G.selectedIds].slice(0, 12);
        addAlert(`编队 ${n} 已窃取 (${G.controlGroups[n].length} 单位，已从其他编队移出)`, 'info'); updateCgTabs();
      } else if (e.shiftKey && G.selectedIds.size > 0) {
        e.preventDefault();
        const merged = new Set([...(G.controlGroups[n] || []).filter(id => getEntity(id)), ...G.selectedIds]);
        G.controlGroups[n] = [...merged].slice(0, 12);
        addAlert(`已追加至编队 ${n} (${G.controlGroups[n].length} 单位)`, 'info'); updateCgTabs();
      } else {
        const alive = G.controlGroups[n].filter(id => getEntity(id));
        if (alive.length > 0) {
          G.selectedIds = new Set(alive);
          const now = performance.now();
          if (G.lastGroupTap.n === n && now - G.lastGroupTap.time < 380) {
            const first = getEntity(alive[0]); if (first) centerCameraOn(first.x, first.y);
          }
          G.lastGroupTap = { n, time: now };
          refreshHud();
        }
      }
      return;
    }
    const selList = [...G.selectedIds].map(getEntity).filter(Boolean);
    if (e.code === 'Escape' && G.cmdMode === 'normal' && !G.buildSubMenu && selList.length > 0) {
      const p0 = selList[0];
      if (p0.team === TEAM_PLAYER && p0.def.isBuilding && p0.underConstruction) {
        const cancelCmd = getCommandsForSelection(selList).find(c => c && c.key === 'Escape');
        if (cancelCmd) { e.preventDefault(); e.stopPropagation(); cancelCmd.fn(); return; }
      }
      if (p0.team === TEAM_PLAYER && p0.def.isBuilding && !p0.underConstruction && p0.type === 'hatchery' && p0.eggs && p0.eggs.length > 0) {
        e.preventDefault(); cancelQueueItem(p0, p0.eggs.length - 1); return;
      }
      if (p0.team === TEAM_PLAYER && p0.def.isBuilding && !p0.underConstruction && p0.queue.length > 0) {
        e.preventDefault(); cancelQueueItem(p0, p0.queue.length - 1); return;
      }
      if (p0.team === TEAM_PLAYER && p0.def.isBuilding && !p0.underConstruction && G.activeResearch && G.activeResearch.bldId === p0.id) {
        e.preventDefault(); e.stopPropagation(); cancelActiveResearch(); return;
      }
      G.selectedIds.clear(); SFX.click(); refreshHud(); return;
    }
    const matched = getCommandsForSelection(selList).find(c => c && !c.disabled && c.key === e.code);
    if (matched) { e.preventDefault(); SFX.unlock(); matched.fn(); }
  });
  window.addEventListener('keyup', e => { G.keys[e.code] = false; });

  /* ============================================================
     12. HUD CONTROLS, IN-GAME MENU, RESIZE & LOOP
     ============================================================ */
  function focusBase() {
    const cc = G.entities.find(e => e.team === TEAM_PLAYER && e.hp > 0 && (e.type === 'cc' || e.type === 'nexus' || e.type === 'hatchery'));
    if (cc) { G.selectedResId = null; centerCameraOn(cc.x, cc.y); G.selectedIds = new Set([cc.id]); SFX.click(); recordAction(); refreshHud(); }
  }
  function selectIdleScv() {
    const idles = G.entities.filter(e => e.team === TEAM_PLAYER && e.hp > 0 && e.def.worker && e.state === 'idle');
    if (idles.length === 0) { addAlert('当前没有空闲农民', 'info'); return; }
    const pick = idles[G.idleCycleIdx % idles.length]; G.idleCycleIdx++;
    G.selectedResId = null; G.selectedIds = new Set([pick.id]); centerCameraOn(pick.x, pick.y); SFX.click(); recordAction(); refreshHud();
  }
  function selectAllArmy() {
    const army = G.entities.filter(e => e.team === TEAM_PLAYER && e.hp > 0 && !e.def.isBuilding && !e.def.worker && e.type !== 'overlord' && e.type !== 'observer').sort((a, b) => ((b.def.dmg > 0 ? 1 : 0) - (a.def.dmg > 0 ? 1 : 0))).slice(0, 12);
    if (army.length === 0) { addAlert('目前没有可编队的战斗部队', 'warn'); return; }
    G.selectedResId = null; G.selectedIds = new Set(army.map(u => u.id)); const cx = army.reduce((a, u) => a + u.x, 0) / army.length, cy = army.reduce((a, u) => a + u.y, 0) / army.length; centerCameraOn(cx, cy); SFX.click(); recordAction(); refreshHud();
  }
  function openGameMenu() {
    refreshSaveSlotLabel();
    if (!G.running) return;
    G.paused = true;
    document.getElementById('modal-start').style.display = 'none';
    document.getElementById('modal-end').style.display = 'none';
    document.getElementById('modal-menu').style.display = 'block';
    document.getElementById('overlay-screen').classList.remove('hidden');
  }
  function syncPauseBanner() {
    const pb = document.getElementById('pause-banner');
    if (!pb) return;
    const ov = document.getElementById('overlay-screen');
    const ovHidden = !ov || ov.classList.contains('hidden');
    pb.style.display = (G.running && G.paused && ovHidden) ? 'block' : 'none';
  }
  function closeGameMenu() {
    G.paused = false;
    document.getElementById('modal-menu').style.display = 'none';
    document.getElementById('overlay-screen').classList.add('hidden');
    syncPauseBanner();
  }

  document.getElementById('btn-mode').addEventListener('click', () => {
    SFX.unlock(); G.touchPanMode = !G.touchPanMode;
    const btn = document.getElementById('btn-mode');
    btn.textContent = G.touchPanMode ? '拖拽移屏' : '框选/指令';
    btn.classList.toggle('active', !G.touchPanMode); SFX.click(); recordAction();
  });
  function autoAssignIdleWorkers() {
    const idles = G.entities.filter(u => u.team === TEAM_PLAYER && u.def.worker && u.state === 'idle' && u.hp > 0);
    if (idles.length === 0) { SFX.error(); addAlert('当前没有空闲农民', 'info'); return 0; }
    let assigned = 0;
    idles.forEach(w => {
      const m = findNearestResource(w.x, w.y, 'mineral');
      if (m) {
        w.state = 'gather'; w.resId = m.id; w.waypoints = [];
        G.ripples.push({ x: m.x, y: m.y, t: 0, maxT: 0.42, color: '#48e8ff', maxR: 20 });
        assigned++;
      }
    });
    if (assigned > 0) {
      SFX.order(); recordAction(); updateTopHud(); refreshHud();
      addAlert(`⛏ 已派遣 ${assigned} 名空闲农民自动采矿 (Shift+F1)`, 'info');
    } else { SFX.error(); addAlert('附近没有可采集的晶体矿脉', 'warn'); }
    return assigned;
  }
  document.getElementById('btn-idle').addEventListener('click', () => { SFX.unlock(); selectIdleScv(); });
  document.getElementById('btn-idle').addEventListener('contextmenu', ev => { ev.preventDefault(); ev.stopPropagation(); SFX.unlock(); autoAssignIdleWorkers(); });
  document.getElementById('btn-base').addEventListener('click', () => { SFX.unlock(); focusBase(); });
  function syncCamBookmarkBtns() {
    ['F2', 'F3', 'F4'].forEach(code => {
      const btn = document.getElementById('btn-cam-' + code);
      if (!btn) return;
      const saved = !!(G.camBookmarks && G.camBookmarks[code]);
      btn.classList.toggle('active', saved);
      btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      btn.textContent = saved ? ('📌' + code) : ('📷' + code);
    });
  }
  function saveCamBookmark(code) {
    if (!G.camBookmarks) G.camBookmarks = {};
    G.camBookmarks[code] = { x: Math.round(G.camX), y: Math.round(G.camY) };
    syncCamBookmarkBtns();
    SFX.click(); recordAction();
    addAlert(`📌 镜头书签 ${code} 已保存 (${G.camBookmarks[code].x}, ${G.camBookmarks[code].y})！`, 'info');
  }
  function jumpCamBookmark(code) {
    const bm = G.camBookmarks && G.camBookmarks[code];
    if (!bm) { saveCamBookmark(code); return; }
    G.followId = null;
    G.camX = clamp(bm.x, 0, Math.max(0, MAP_W - G.viewW));
    G.camY = clamp(bm.y, 0, Math.max(0, MAP_H - G.viewH));
    SFX.click(); recordAction(); renderPortrait();
    addAlert(`🎥 已跳转至镜头书签 ${code} (${bm.x}, ${bm.y})`, 'info');
  }
  ['F2', 'F3', 'F4'].forEach(code => {
    document.getElementById('btn-cam-' + code)?.addEventListener('click', ev => {
      SFX.unlock();
      if (ev.shiftKey || !(G.camBookmarks && G.camBookmarks[code])) saveCamBookmark(code);
      else jumpCamBookmark(code);
    });
  });
  function cycleProdBuildings(showToast = false) {
    const prods = G.entities.filter(e => e.team === TEAM_PLAYER && e.hp > 0 && !e.underConstruction && ['barracks', 'factory', 'starport', 'gateway', 'hatchery', 'hydraden'].includes(e.type));
    if (prods.length === 0) { addAlert('目前没有已建成的产兵/升级建筑', 'warn'); return; }
    const idx = G.prodCycleIdx % prods.length;
    const b = prods[idx]; G.prodCycleIdx++; G.selectedResId = null;
    G.ripples.push({ x: b.x, y: b.y, t: 0, maxT: 0.45, color: '#ffe050', maxR: 50 });
    G.selectedIds = new Set([b.id]); centerCameraOn(b.x, b.y); SFX.click(); recordAction(); refreshHud();
    if (showToast) addAlert(`🔧 已定位: ${b.def.cn} (${idx + 1}/${prods.length}) · 攻Lv.${G.upgrades.atk} 防Lv.${G.upgrades.arm}`, 'info');
  }
  document.getElementById('btn-prod').addEventListener('click', () => { SFX.unlock(); cycleProdBuildings(); });
  document.getElementById('btn-spec').addEventListener('click', () => {
    SFX.unlock(); G.spectator = !G.spectator;
    const b = document.getElementById('btn-spec');
    b.textContent = G.spectator ? 'AI观战:开' : 'AI观战:关';
    b.classList.toggle('selected', G.spectator); SFX.click();
  });
  document.getElementById('btn-2v2').addEventListener('click', () => {
    SFX.unlock(); G.mode2v2 = !G.mode2v2;
    const b = document.getElementById('btn-2v2');
    b.textContent = G.mode2v2 ? '2v2 友军:开' : '2v2 友军:关';
    b.classList.toggle('selected', G.mode2v2); SFX.click();
  });
  document.getElementById('btn-army').addEventListener('click', () => { SFX.unlock(); selectAllArmy(); });
  document.getElementById('btn-audio').addEventListener('click', () => {
    SFX.unlock(); SFX.enabled = !SFX.enabled;
    const btn = document.getElementById('btn-audio');
    btn.textContent = SFX.enabled ? '音效:开' : '音效:关';
    btn.classList.toggle('active', SFX.enabled);
  });
  function updateCgTabs() {
    document.querySelectorAll('.cg-tab').forEach(tab => {
      const n = Number(tab.dataset.cg);
      const alive = (G.controlGroups[n] || []).filter(id => { const u = getEntity(id); return !!(u && u.hp > 0 && u.team === TEAM_PLAYER); });
      G.controlGroups[n] = alive;
      tab.textContent = alive.length > 0 ? `${n}:${alive.length}` : `${n}`;
      if (n >= 6) tab.style.display = alive.length > 0 ? '' : 'none';
      tab.classList.toggle('has-units', alive.length > 0);
      const isCur = alive.length > 0 && alive.length === G.selectedIds.size && alive.every(id => G.selectedIds.has(id));
      tab.style.borderColor = isCur ? '#ffe050' : '';
      tab.style.color = isCur ? '#ffe878' : '';
      if (alive.length > 0) {
        const ents = alive.map(getEntity).filter(Boolean);
        const cmap = {}; let totK = 0, hpSum = 0, maxSum = 0;
        ents.forEach(u => { cmap[u.def.cn] = (cmap[u.def.cn] || 0) + 1; totK += (u.kills || 0); hpSum += Math.max(0, u.hp); maxSum += Math.max(1, u.maxHp); });
        const compStr = Object.entries(cmap).map(([k, v]) => `${k}×${v}`).join(' · ');
        const hpPct = Math.round((hpSum / Math.max(1, maxSum)) * 100);
        const info = `编队 ${n} (${alive.length})：${compStr} · 均血 ${hpPct}%${totK ? ` · 击杀 ${totK}` : ''}`;
        tab.title = `${info}（左键选中/双击定位 · 右键覆盖编队）`;
        tab.setAttribute('aria-label', info);
      } else {
        tab.title = `空编队 ${n}（选中单位后左键或右键绑定）`;
        tab.setAttribute('aria-label', `空编队 ${n}`);
      }
    });
  }
  function showCgTooltip(tab) {
    const tip = document.getElementById('cg-tooltip');
    if (!tip || !tab) return;
    const n = Number(tab.dataset.cg);
    const alive = (G.controlGroups[n] || []).filter(id => getEntity(id));
    if (alive.length > 0) {
      const ents = alive.map(getEntity).filter(Boolean);
      const cmap = {}; let totK = 0, hpSum = 0, maxSum = 0;
      ents.forEach(u => { cmap[u.def.cn] = (cmap[u.def.cn] || 0) + 1; totK += (u.kills || 0); hpSum += Math.max(0, u.hp); maxSum += Math.max(1, u.maxHp); });
      const compStr = Object.entries(cmap).map(([k, v]) => `${k}×${v}`).join(' · ');
      const hpPct = Math.round((hpSum / Math.max(1, maxSum)) * 100);
      tip.innerHTML = `<div class="cgt-head">编队 ${n} (${alive.length} 单位)</div><div class="cgt-comp">${compStr}</div><div class="cgt-stat">均血 ${hpPct}% · 总击杀 ${totK}</div><div class="cgt-hint">左键选中/双击定位 · 右键覆盖</div>`;
    } else {
      tip.innerHTML = `<div class="cgt-head">空编队 ${n}</div><div class="cgt-hint">选中单位后按 Ctrl+${n} 或左/右键绑定</div>`;
    }
    const r = tab.getBoundingClientRect();
    tip.style.display = 'block';
    tip.style.left = Math.max(8, Math.min((window.innerWidth || 1280) - 240, Math.round(r.left))) + 'px';
    tip.style.top = Math.max(8, Math.round(r.top - 78)) + 'px';
  }
  function hideCgTooltip() {
    const tip = document.getElementById('cg-tooltip');
    if (tip) tip.style.display = 'none';
  }
  document.querySelectorAll('.cg-tab').forEach(tab => {
    tab.addEventListener('mouseenter', () => showCgTooltip(tab));
    tab.addEventListener('focus', () => showCgTooltip(tab));
    tab.addEventListener('mouseleave', hideCgTooltip);
    tab.addEventListener('blur', hideCgTooltip);
    tab.addEventListener('contextmenu', ev => {
      ev.preventDefault(); SFX.unlock();
      const n = Number(tab.dataset.cg);
      if (G.selectedIds.size > 0) {
        G.controlGroups[n] = [...G.selectedIds].slice(0, 12);
        addAlert(`编队 ${n} 已更新 (${G.controlGroups[n].length} 单位)`, 'info');
        SFX.click(); updateCgTabs();
      }
    });
    tab.addEventListener('click', () => {
      SFX.unlock();
      const n = Number(tab.dataset.cg);
      const alive = (G.controlGroups[n] || []).filter(id => { const u = getEntity(id); return !!(u && u.hp > 0 && u.team === TEAM_PLAYER); });
      if (alive.length === 0 && G.selectedIds.size > 0) {
        G.controlGroups[n] = [...G.selectedIds];
        SFX.click(); addAlert(`已将 ${G.controlGroups[n].length} 个单位编入 ${n} 队`, 'info');
        updateCgTabs(); return;
      }
      if (alive.length > 0) {
        G.selectedIds = new Set(alive);
        const now = performance.now();
        if (G.lastGroupTap.n === n && now - G.lastGroupTap.time < 420) {
          const first = getEntity(alive[0]); if (first) centerCameraOn(first.x, first.y);
        }
        G.lastGroupTap = { n, time: now };
        SFX.click(); refreshHud();
      }
    });
  });
  document.getElementById('btn-hpbar').addEventListener('click', () => {
    SFX.unlock();
    const order = ['damaged', 'always', 'friendly'];
    const cur = G.hpBarMode || (G.alwaysHpBars ? 'always' : 'damaged');
    G.hpBarMode = order[(order.indexOf(cur) + 1) % order.length];
    G.alwaysHpBars = (G.hpBarMode === 'always');
    const b = document.getElementById('btn-hpbar');
    const lblMap = { damaged: '血条:受损', always: '血条:常显', friendly: '血条:己方' };
    const tipMap = { damaged: '💚 血条显示：仅受损与选中（按住 Alt 临时全显）', always: '💚 血条显示：常显（全部可见单位与建筑）', friendly: '💚 血条显示：仅己方常显（敌方受损时显示）' };
    if (b) {
      b.textContent = lblMap[G.hpBarMode];
      b.classList.toggle('active', G.hpBarMode !== 'damaged');
      b.setAttribute('aria-pressed', G.hpBarMode !== 'damaged' ? 'true' : 'false');
    }
    SFX.click(); recordAction();
    addAlert(tipMap[G.hpBarMode], 'info');
    try { localStorage.setItem('sc1_web_hp', G.hpBarMode); } catch (_) {}
  });
  document.getElementById('btn-menu-bgm').addEventListener('click', () => {
    SFX.unlock(); SFX.bgmOn = !SFX.bgmOn;
    document.getElementById('btn-menu-bgm').textContent = SFX.bgmOn ? '背景音乐: 开 (TOGGLE BGM)' : '背景音乐: 关 (TOGGLE BGM)';
    SFX.click();
  });
  try {
    const savedEdge = localStorage.getItem('sc1_edge_scroll');
    if (savedEdge === '0') G.edgeScroll = false;
    else if (savedEdge === '1') G.edgeScroll = true;
  } catch (_) {}
  const _edgeBtnEl = document.getElementById('btn-menu-edge');
  if (_edgeBtnEl) {
    _edgeBtnEl.textContent = G.edgeScroll ? '鼠标贴边滚屏: 开 (EDGE SCROLL)' : '鼠标贴边滚屏: 关 (EDGE SCROLL)';
    _edgeBtnEl.addEventListener('click', () => {
      SFX.unlock(); G.edgeScroll = !G.edgeScroll;
      try { localStorage.setItem('sc1_edge_scroll', G.edgeScroll ? '1' : '0'); } catch (_) {}
      _edgeBtnEl.textContent = G.edgeScroll ? '鼠标贴边滚屏: 开 (EDGE SCROLL)' : '鼠标贴边滚屏: 关 (EDGE SCROLL)';
      SFX.click();
    });
  }
  document.getElementById('btn-menu-voice').addEventListener('click', () => {
    SFX.unlock(); SFX.voiceOn = !SFX.voiceOn;
    document.getElementById('btn-menu-voice').textContent = SFX.voiceOn ? '无线电语音: 开 (TOGGLE VOICE)' : '无线电语音: 关 (TOGGLE VOICE)';
    SFX.click();
  });

  const SPEEDS = [{ name: 'Normal', v: 0.85 }, { name: 'Fast', v: 1.15 }, { name: 'Fastest', v: 1.5 }, { name: 'Turbo 2x', v: 2.0 }];
  document.getElementById('res-upg-wrap')?.addEventListener('click', ev => { ev.stopPropagation(); SFX.unlock(); cycleProdBuildings(true); });
  document.getElementById('btn-speed').addEventListener('click', () => {
    SFX.unlock(); G.speedIdx = (G.speedIdx + 1) % SPEEDS.length;
    G.gameSpeed = SPEEDS[G.speedIdx].v;
    document.getElementById('btn-speed').textContent = '速度:' + SPEEDS[G.speedIdx].name;
    SFX.click(); addAlert(`游戏速度切换为: ${SPEEDS[G.speedIdx].name}`, 'info');
  });
  document.getElementById('btn-pause').addEventListener('click', () => { SFX.unlock(); openGameMenu(); });
  document.getElementById('obs-panel')?.addEventListener('click', ev => {
    const btn = ev.target.closest ? ev.target.closest('.obs-prod-item') : null;
    if (!btn || !btn.dataset || !btn.dataset.obsId) return;
    const ent = getEntity(Number(btn.dataset.obsId));
    if (!ent || ent.hp <= 0) return;
    SFX.unlock(); G.selectedResId = null; G.selectedIds = new Set([ent.id]);
    centerCameraOn(ent.x, ent.y); SFX.click(); recordAction(); refreshHud();
  });
  document.getElementById('btn-obs').addEventListener('click', () => {
    SFX.unlock(); SFX.click();
    const obs = document.getElementById('obs-panel');
    obs.classList.toggle('visible');
    document.getElementById('btn-obs').classList.toggle('active', obs.classList.contains('visible'));
    updateTopHud();
  });
  document.getElementById('btn-fs').addEventListener('click', () => {
    SFX.unlock(); SFX.click();
    try {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
      else document.exitFullscreen().catch(() => {});
    } catch (_) {}
  });
  document.getElementById('btn-help').addEventListener('click', () => {
    SFX.unlock(); SFX.click(); G.paused = true;
    ['modal-start', 'modal-menu', 'modal-end', 'modal-objectives', 'modal-log', 'modal-assets'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
    document.getElementById('modal-help').style.display = 'block';
    document.getElementById('overlay-screen').classList.remove('hidden');
  });
  document.getElementById('btn-reset-career').addEventListener('click', () => {
    try { localStorage.removeItem('sc1_web_career'); } catch (_) {}
    document.querySelectorAll('.scen-btn').forEach(b => { b.textContent = b.textContent.replace(/^★/, ''); });
    loadCareer(); SFX.click(); addAlert('战网生涯与战役勋章已重置！', 'info');
  });
  function setHelpTab(tabKey) {
    const k = tabKey === 'hotkeys' ? 'hotkeys' : 'guide';
    const gEl = document.getElementById('help-pane-guide');
    const hEl = document.getElementById('help-pane-hotkeys');
    const tEl = document.getElementById('help-pane-tech');
    if (gEl) gEl.style.display = k === 'guide' ? 'block' : 'none';
    if (hEl) hEl.style.display = k === 'hotkeys' ? 'block' : 'none';
    if (tEl) { tEl.style.display = k === 'tech' ? 'block' : 'none'; if (k === 'tech') renderTechTreePane(); }
    document.querySelectorAll('#help-tabs .help-tab').forEach(b => {
      const act = b.dataset.htab === k;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', act ? 'true' : 'false');
    });
  }
  function openHelpModal(defaultTab = 'guide') {
    SFX.unlock(); SFX.click();
    if (G.running) G.paused = true;
    ['modal-start', 'modal-menu', 'modal-end', 'modal-objectives', 'modal-log', 'modal-assets'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
    document.getElementById('modal-help').style.display = 'block';
    document.getElementById('overlay-screen').classList.remove('hidden');
    const pb = document.getElementById('pause-banner'); if (pb) pb.style.display = 'none';
    setHelpTab(defaultTab);
    const closeBtn = document.getElementById('btn-help-close');
    if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
  }
  document.getElementById('help-tabs')?.addEventListener('click', ev => {
    const btn = ev.target.closest ? ev.target.closest('.help-tab') : (ev.target.dataset && ev.target.dataset.htab ? ev.target : null);
    if (!btn || !btn.dataset || !btn.dataset.htab) return;
    SFX.click(); setHelpTab(btn.dataset.htab);
  });
  function renderTechTreePane() {
    const tEl = document.getElementById('help-pane-tech');
    if (!tEl) return;
    const trees = {
      terran: [
        { id: 'cc', note: '主基地 · 产SCV / 附件: 雷达站(C) 或 核弹井(N)' },
        { id: 'depot', note: '人口 +8 补给站' },
        { id: 'refinery', note: '瓦斯精炼厂（建于瓦斯泉眼）' },
        { id: 'barracks', note: '步兵：机枪/火蝠/医疗/幽灵 · 武器/护甲升级' },
        { id: 'bunker', note: '驻兵防御地堡（可进驻 4 步兵）' },
        { id: 'turret', note: '反隐防空导弹塔（245px 反隐）' },
        { id: 'factory', note: '机械：秃鹫/坦克/歌利亚 · 附件: 机械车间(C)' },
        { id: 'starport', note: '空军：运输机/隐飞/科学球/女武神/大和舰' }
      ],
      protoss: [
        { id: 'nexus', note: '星灵枢纽 · 产探机 / 星空加速(C) / 矿脉集结(G)' },
        { id: 'pylon', note: '灵能水晶塔 · 人口 +8 / 215px 灵能供能' },
        { id: 'refinery', note: '瓦斯吸收厂（建于瓦斯泉眼）' },
        { id: 'gateway', note: '折跃门：狂热/龙骑/高阶圣堂/暗影/航母/仲裁' },
        { id: 'cannon', note: '光子炮台（对地对空 + 245px 反隐）' },
        { id: 'battery', note: '护盾电池（175px 自动充能友军蓝盾）' }
      ],
      zerg: [
        { id: 'hatchery', note: '母巢孵化场 · 幼虫孵化 + 菌毯扩散 (+1.8回血/s)' },
        { id: 'refinery', note: '瓦斯萃取场（建于瓦斯泉眼）' },
        { id: 'pool', note: '分裂池 · 解锁跳虫与进化加速' },
        { id: 'hydraden', note: '刺蛇巢 · 解锁刺蛇与潜伏者科技' },
        { id: 'sunken', note: '地刺防御塔（需建于菌毯）' },
        { id: 'spore', note: '防空孢子塔（对空 + 245px 反隐）' }
      ]
    };
    const list = trees[G.race] || trees.terran;
    const raceTitle = G.race === 'protoss' ? '星灵 Protoss 科技树' : G.race === 'zerg' ? '异虫 Zerg 科技树' : '人族 Terran 科技树';
    tEl.innerHTML = `<div style="color:#ffe878;font-weight:bold;margin-bottom:6px;">${raceTitle}（点击已解锁建筑可立即选中农民进入建造）</div>` +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
      list.map(item => {
        const d = DEFS[item.id]; if (!d) return '';
        const doneCnt = G.entities.filter(e => e.team === TEAM_PLAYER && e.hp > 0 && e.type === item.id && !e.underConstruction).length;
        const wipCnt = G.entities.filter(e => e.team === TEAM_PLAYER && e.hp > 0 && e.type === item.id && e.underConstruction).length;
        const reqOk = !d.req || hasCompletedBuilding(d.req, TEAM_PLAYER);
        const stTxt = doneCnt > 0 ? `✅ 已建成 ×${doneCnt}` : wipCnt > 0 ? `🔨 建造中` : !reqOk ? `🔒 需先建 ${DEFS[d.req]?.cn || d.req}` : '✨ 可快捷建造';
        const stCol = doneCnt > 0 ? '#68ff88' : wipCnt > 0 ? '#ffe058' : !reqOk ? '#ff7868' : '#78f4ff';
        const costTxt = `${d.minCost || 0}矿${d.gasCost ? '/' + d.gasCost + '气' : ''}`;
        const canQuick = G.running && reqOk && item.id !== 'cc' && item.id !== 'nexus' && item.id !== 'hatchery';
        return `<button type="button" class="hk-card" ${canQuick ? `data-tech-build="${item.id}" style="text-align:left;cursor:pointer;border-color:${doneCnt ? '#387848' : '#3c5a74'};"` : `disabled style="text-align:left;opacity:${reqOk ? '0.92' : '0.62'};"`}>` +
          `<div style="display:flex;justify-content:space-between;align-items:center;"><b style="color:#e8f8ff;">${d.cn}</b><span style="color:${stCol};font-size:10px;">${stTxt}</span></div>` +
          `<div style="color:#8cc8e8;font-size:10px;margin-top:2px;">造价: ${costTxt}</div>` +
          `<div style="color:#9eb8a8;font-size:10px;margin-top:2px;">${item.note}</div></button>`;
      }).join('') + '</div>';
  }
  document.getElementById('help-pane-tech')?.addEventListener('click', ev => {
    const btn = ev.target.closest ? ev.target.closest('[data-tech-build]') : null;
    const bType = btn ? btn.dataset.techBuild : null;
    if (!bType || !G.running) return;
    const workers = G.entities.filter(u => u.team === TEAM_PLAYER && u.hp > 0 && u.def.worker);
    const w = workers.find(u => u.state === 'idle') || workers[0];
    if (!w) { SFX.error(); addAlert('⚠ 当前没有可用农民执行建造！', 'warn'); return; }
    document.getElementById('modal-help').style.display = 'none';
    document.getElementById('overlay-screen').classList.add('hidden');
    G.paused = false; syncPauseBanner();
    G.selectedIds = new Set([w.id]);
    startBuildPlacement(bType);
  });
  const LOCAL_AUDIO_SLOTS = [
    { key: 'bgm_terran',  label: '人族 BGM (Terran · 支持多首轮播)',   preview: () => SFX.previewBgmSlot('bgm_terran') },
    { key: 'bgm_protoss', label: '星灵 BGM (Protoss · 支持多首轮播)',  preview: () => SFX.previewBgmSlot('bgm_protoss') },
    { key: 'bgm_zerg',    label: '异虫 BGM (Zerg · 支持多首轮播)',     preview: () => SFX.previewBgmSlot('bgm_zerg') },
    { key: 'rifle',       label: '机枪兵 C-14 高斯步枪', preview: () => SFX.previewSfxSlot('rifle', () => SFX.rifle()) },
    { key: 'flame',       label: '火蝠喷火音效 (Perdition)', preview: () => SFX.previewSfxSlot('flame', () => SFX.flame()) },
    { key: 'cannon',      label: '攻城坦克火炮',         preview: () => SFX.previewSfxSlot('cannon', () => SFX.cannon()) },
    { key: 'slash',       label: '狂热者灵能刃',         preview: () => SFX.previewSfxSlot('slash', () => SFX.slash()) },
    { key: 'acid',        label: '异虫酸液/尖刺',        preview: () => SFX.previewSfxSlot('acid', () => SFX.acid()) },
    { key: 'explode',     label: '单位/建筑爆炸音效',    preview: () => SFX.previewSfxSlot('explode', () => SFX.explode()) },
    { key: 'stim',        label: '兴奋剂注射音效 (Stimpack)', preview: () => SFX.previewSfxSlot('stim', () => SFX.stim()) },
    { key: 'yamato',      label: '大和炮充能发射 (Yamato)', preview: () => SFX.previewSfxSlot('yamato', () => SFX.yamato()) },
    { key: 'storm',       label: '灵能风暴 (Psionic Storm)', preview: () => SFX.previewSfxSlot('storm', () => SFX.storm()) },
    { key: 'nukeWarn',    label: '核弹发射警报 (Nuclear Launch)', preview: () => SFX.previewSfxSlot('nukeWarn', () => SFX.nukeWarn()) },
    { key: 'nukeBoom',    label: '核弹引爆音效 (Nuke Impact)', preview: () => SFX.previewSfxSlot('nukeBoom', () => SFX.nukeBoom()) },
    { key: 'siege',       label: '坦克架起/收起 (Siege Mode)', preview: () => SFX.previewSfxSlot('siege', () => SFX.siege()) },
    { key: 'liftoff',     label: '人族建筑起降 (Lift Off)', preview: () => SFX.previewSfxSlot('liftoff', () => SFX.liftoff()) },
    { key: 'burrow',      label: '异虫潜地/出土 (Burrow)', preview: () => SFX.previewSfxSlot('burrow', () => SFX.burrow()) },
    { key: 'warp',        label: '星灵折跃音效 (Warp In)', preview: () => SFX.previewSfxSlot('warp', () => SFX.warp()) },
    { key: 'photon',      label: '光子炮台射击 (Photon)', preview: () => SFX.previewSfxSlot('photon', () => SFX.photon()) },
    { key: 'laser',       label: '空军激光射击 (Laser)', preview: () => SFX.previewSfxSlot('laser', () => SFX.laser()) },
    { key: 'missile',     label: '防空导弹发射 (Missile)', preview: () => SFX.previewSfxSlot('missile', () => SFX.missile()) },
    { key: 'click',       label: 'UI 点击音效',          preview: () => SFX.previewSfxSlot('click', () => SFX.click()) },
    { key: 'place',       label: '建筑放置音效',         preview: () => SFX.previewSfxSlot('place', () => SFX.place()) },
    { key: 'ready',       label: '建造/训练完成音',      preview: () => SFX.previewSfxSlot('ready', () => SFX.ready()) },
    { key: 'voice_scv',           label: '单位语音：SCV 工程车 (SCV)',         preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('scv', 'what', 0.85)) showRadioSubtitle('SCV', '"SCV good to go, sir!"（当前无本地原声）'); } },
    { key: 'voice_marine',        label: '单位语音：机枪兵 (Marine)',          preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('marine', 'what', 0.85)) showRadioSubtitle('机枪兵', '"You wanna piece of me, boy?"（当前无本地原声）'); } },
    { key: 'voice_firebat',       label: '单位语音：火蝠 (Firebat)',           preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('firebat', 'what', 0.85)) showRadioSubtitle('火蝠', '"Need a light?"（当前无本地原声）'); } },
    { key: 'voice_medic',         label: '单位语音：医疗兵 (Medic)',           preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('medic', 'what', 0.85)) showRadioSubtitle('医疗兵', '"Prepped and ready!"（当前无本地原声）'); } },
    { key: 'voice_vulture',       label: '单位语音：秃鹫战车 (Vulture)',       preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('vulture', 'what', 0.85)) showRadioSubtitle('秃鹫战车', '"Alright! Bring it on!"（当前无本地原声）'); } },
    { key: 'voice_tank',          label: '单位语音：攻城坦克 (Siege Tank)',    preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('tank', 'what', 0.85)) showRadioSubtitle('攻城坦克', '"Ready to roll out!"（当前无本地原声）'); } },
    { key: 'voice_goliath',       label: '单位语音：歌利亚 (Goliath)',         preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('goliath', 'what', 0.85)) showRadioSubtitle('歌利亚', '"Goliath online."（当前无本地原声）'); } },
    { key: 'voice_wraith',        label: '单位语音：幽灵战机 (Wraith)',        preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('wraith', 'what', 0.85)) showRadioSubtitle('幽灵战机', '"Wraith awaiting launch orders."（当前无本地原声）'); } },
    { key: 'voice_dropship',      label: '单位语音：运输机 (Dropship)',        preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('dropship', 'what', 0.85)) showRadioSubtitle('运输机', '"In the pipe, five by five."（当前无本地原声）'); } },
    { key: 'voice_ghost',         label: '单位语音：幽灵特工 (Ghost)',         preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('ghost', 'what', 0.85)) showRadioSubtitle('幽灵特工', '"Somebody call for an exterminator?"（当前无本地原声）'); } },
    { key: 'voice_vessel',        label: '单位语音：科学球 (Science Vessel)',  preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('vessel', 'what', 0.85)) showRadioSubtitle('科学球', '"Explorer reporting."（当前无本地原声）'); } },
    { key: 'voice_battlecruiser', label: '单位语音：战列巡洋舰 (Battlecruiser)', preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('battlecruiser', 'what', 0.85)) showRadioSubtitle('战列巡洋舰', '"Battlecruiser operational."（当前无本地原声）'); } },
    { key: 'voice_probe',         label: '单位语音：星灵探机 (Probe)',         preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('probe', 'what', 0.85)) showRadioSubtitle('探机', '"*Warp chime*"（当前无本地原声）'); } },
    { key: 'voice_zealot',        label: '单位语音：狂热者 (Zealot)',          preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('zealot', 'what', 0.85)) showRadioSubtitle('狂热者', '"My life for Aiur!"（当前无本地原声）'); } },
    { key: 'voice_dragoon',       label: '单位语音：龙骑士 (Dragoon)',         preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('dragoon', 'what', 0.85)) showRadioSubtitle('龙骑士', '"I have returned."（当前无本地原声）'); } },
    { key: 'voice_templar',       label: '单位语音：高阶圣堂武士 (High Templar)', preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('templar', 'what', 0.85)) showRadioSubtitle('高阶圣堂武士', '"Khassar de templari!"（当前无本地原声）'); } },
    { key: 'voice_darktemplar',   label: '单位语音：隐刀 (Dark Templar)',      preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('darktemplar', 'what', 0.85)) showRadioSubtitle('黑暗圣堂武士', '"Adun Toridas."（当前无本地原声）'); } },
    { key: 'voice_carrier',       label: '单位语音：星灵航母 (Carrier)',       preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('carrier', 'what', 0.85)) showRadioSubtitle('星灵航母', '"Carrier has arrived."（当前无本地原声）'); } },
    { key: 'voice_arbiter',       label: '单位语音：仲裁者 (Arbiter)',         preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('arbiter', 'what', 0.85)) showRadioSubtitle('仲裁者', '"We feel your presence."（当前无本地原声）'); } },
    { key: 'voice_drone',         label: '单位语音：异虫工蜂 (Drone)',         preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('drone', 'what', 0.85)) showRadioSubtitle('工蜂', '"*Organic chirp*"（当前无本地原声）'); } },
    { key: 'voice_zergling',      label: '单位语音：跳虫 (Zergling)',          preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('zergling', 'what', 0.85)) showRadioSubtitle('跳虫', '"*Chittering roar*"（当前无本地原声）'); } },
    { key: 'voice_hydralisk',     label: '单位语音：刺蛇 (Hydralisk)',         preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('hydralisk', 'what', 0.85)) showRadioSubtitle('刺蛇', '"*Spinal hiss*"（当前无本地原声）'); } },
    { key: 'voice_mutalisk',      label: '单位语音：飞龙 (Mutalisk)',          preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('mutalisk', 'what', 0.85)) showRadioSubtitle('飞龙', '"*Wing shriek*"（当前无本地原声）'); } },
    { key: 'voice_lurker',        label: '单位语音：潜伏者 (Lurker)',          preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('lurker', 'what', 0.85)) showRadioSubtitle('潜伏者', '"*Subterranean hiss*"（当前无本地原声）'); } },
    { key: 'voice_ultralisk',     label: '单位语音：雷兽 (Ultralisk)',         preview: () => { SFX.unlock(); if (!SFX.playUnitVoice('ultralisk', 'what', 0.85)) showRadioSubtitle('雷兽', '"*Thundering roar*"（当前无本地原声）'); } }
  ];
  function getVoiceSlotSummary(slotKey) {
    if (!slotKey.startsWith('voice_')) return SFX.customMeta[slotKey] || null;
    const subKeys = [slotKey, slotKey + '_ready', slotKey + '_what', slotKey + '_yes', slotKey + '_pissed'];
    let totalClips = 0, firstFile = null;
    const cats = [];
    for (const sk of subKeys) {
      const cnt = (SFX.customPools && SFX.customPools[sk]) ? SFX.customPools[sk].length : (SFX.customBuffers[sk] ? 1 : 0);
      if (cnt > 0) {
        totalClips += cnt;
        if (!firstFile) firstFile = SFX.customMeta[sk] || sk;
        if (sk !== slotKey) cats.push(sk.slice(slotKey.length + 1) + ':' + cnt);
      }
    }
    if (totalClips === 0) return null;
    return cats.length > 0 ? `${totalClips}段 (${cats.join('/')})` : firstFile;
  }
  function getSlotSampleProvenance(slotKey) {
    const list = Object.values(SFX.customProvenanceList || {});
    const exact = list.find(r => r && (r.slot === slotKey || r.slot.startsWith(slotKey + '_')));
    return exact || (SFX.customProvenance ? SFX.customProvenance[slotKey] : null);
  }
  function renderAssetsModal() {
    const box = document.getElementById('assets-slot-list');
    if (!box) return;
    box.innerHTML = LOCAL_AUDIO_SLOTS.map(s => {
      const loaded = getVoiceSlotSummary(s.key);
      const prov = getSlotSampleProvenance(s.key);
      const hashShort = prov && prov.digest ? ` · ${escapeHtml(prov.digest.slice(0, 15))}…` : '';
      const isCesp = prov && (prov.sourceType === 'user_local_cesp_manifest' || prov.sourceType === 'user_local_cesp_folder');
      const srcLabel = isCesp
        ? `📦 社区 CESP 包${prov.manifestLicense ? ' (' + escapeHtml(prov.manifestLicense) + '，非暴雪授权)' : '（非暴雪授权）'}`
        : '📂 用户本机文件（未核验来源）';
      const badge = loaded
        ? `<span style="color:${isCesp ? '#ffd878' : '#68ff88'};">${srcLabel}: ${escapeHtml(loaded)}${hashShort}</span>`
        : (s.key.startsWith('voice_') ? `<span style="color:#d8a888;">⚠ 原版音频未导入（仅字幕 · 支持 ready/what/yes/pissed 语音池）</span>` : `<span style="color:#d8a888;">⚠ 原版音频未导入（保持静音，不使用合成音冒充）</span>`);
      return `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 7px;background:#0a141c;border:1px solid ${loaded ? (isCesp ? '#a88438' : '#3a8848') : '#2c465c'};font-size:10.5px;">` +
        `<div style="flex:1;min-width:0;"><b style="color:#e8f8ff;">${s.label}</b><div style="font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${badge}</div></div>` +
        `<button type="button" class="mini-btn" data-prev-slot="${s.key}">▶ 试听</button>` +
        `<label class="mini-btn" style="cursor:pointer;">载入<input type="file" accept="audio/*" data-load-slot="${s.key}" style="display:none;"></label>` +
        `</div>`;
    }).join('');
    const stEl = document.getElementById('original-audio-status');
    if (stEl) {
      const loadedCnt = LOCAL_AUDIO_SLOTS.filter(s => !!getVoiceSlotSummary(s.key)).length;
      const allRecs = Object.values(SFX.customProvenanceList || {});
      const totalFiles = allRecs.length;
      const cespFiles = allRecs.filter(r => r && (r.sourceType === 'user_local_cesp_manifest' || r.sourceType === 'user_local_cesp_folder')).length;
      if (totalFiles === 0) {
        stEl.style.background = '#261212'; stEl.style.borderColor = '#c85848'; stEl.style.color = '#ffb8a8';
        stEl.innerHTML = `⚠ <b>原版音乐/音效状态：未完成、未验证</b>（已载入 0/${LOCAL_AUDIO_SLOTS.length} 核心槽、0 个本机音频；本工程不含任何暴雪版权资产，未载入槽位仅为占位提示音）。`;
      } else {
        stEl.style.background = '#241e0e'; stEl.style.borderColor = '#d8a838'; stEl.style.color = '#ffe498';
        const cespNote = cespFiles > 0 ? `（含 ${cespFiles} 段社区 CESP 包音频，非暴雪授权原版）` : '（来源由用户本机自证）';
        stEl.innerHTML = `⏳ <b>本地音频部分载入 · 仍未完成</b>：已覆盖 ${loadedCnt}/${LOCAL_AUDIO_SLOTS.length} 核心槽 · 共 ${totalFiles} 段${cespNote}；未载入的 BGM/战斗 SFX/语音仍为占位。`;
      }
    }
  }
  function detectVoiceSubCategory(name) {
    const n = String(name || '').toLowerCase();
    if (/(?:rdy|ready|greet|greeting|session\.start)\d*/.test(n)) return 'ready';
    if (/(?:pss|pissed|annoy|annoyed)\d*/.test(n)) return 'pissed';
    if (/(?:yes|ack|acknowledge|move|att|confirm)\d*/.test(n)) return 'yes';
    if (/(?:wht|what|idle|input\.required|complete|error)\d*/.test(n)) return 'what';
    return null;
  }
  function inferVoiceUnitFromPath(relPath) {
    const segs = String(relPath || '').toLowerCase().replace(/\\/g, '/').split('/').slice(0, -1);
    const folderRules = [
      ['scv', /(?:^|[_\-])scv(?:$|[_\-])/], ['marine', /(?:^|[_\-])marine(?:$|[_\-])/],
      ['firebat', /(?:^|[_\-])firebat(?:$|[_\-])/], ['medic', /(?:^|[_\-])medic(?:$|[_\-])/],
      ['vulture', /(?:^|[_\-])vulture(?:$|[_\-])/], ['tank', /(?:^|[_\-])(?:siege_?)?tank(?:$|[_\-])/],
      ['goliath', /(?:^|[_\-])goliath(?:$|[_\-])/], ['wraith', /(?:^|[_\-])wraith(?:$|[_\-])/],
      ['valkyrie', /(?:^|[_\-])valkyrie(?:$|[_\-])/], ['dropship', /(?:^|[_\-])dropship(?:$|[_\-])/],
      ['ghost', /(?:^|[_\-])ghost(?:$|[_\-])/], ['vessel', /(?:^|[_\-])(?:science_?)?vessel(?:$|[_\-])/],
      ['battlecruiser', /(?:^|[_\-])battlecruiser(?:$|[_\-])/],
      ['probe', /(?:^|[_\-])probe(?:$|[_\-])/], ['zealot', /(?:^|[_\-])zealot(?:$|[_\-])/],
      ['dragoon', /(?:^|[_\-])dragoon(?:$|[_\-])/], ['templar', /(?:^|[_\-])(?:high_?)?templar(?:$|[_\-])/],
      ['darktemplar', /dark_?templar/], ['carrier', /(?:^|[_\-])carrier(?:$|[_\-])/], ['arbiter', /(?:^|[_\-])arbiter(?:$|[_\-])/],
      ['drone', /(?:^|[_\-])drone(?:$|[_\-])/], ['zergling', /(?:^|[_\-])zergling(?:$|[_\-])/],
      ['hydralisk', /(?:^|[_\-])hydralisk(?:$|[_\-])/], ['mutalisk', /(?:^|[_\-])mutalisk(?:$|[_\-])/],
      ['lurker', /(?:^|[_\-])lurker(?:$|[_\-])/], ['ultralisk', /(?:^|[_\-])ultralisk(?:$|[_\-])/]
    ];
    for (let i = segs.length - 1; i >= 0; i--) {
      const seg = segs[i];
      for (const [u, re] of folderRules) { if (re.test(seg)) return u; }
    }
    return null;
  }
  const UI_SFX_KEYS = new Set(['click', 'place', 'ready', 'order', 'error', 'alert']);
  const WEAPON_SFX_KEYS = new Set(['rifle', 'flame', 'cannon', 'slash', 'acid', 'explode', 'stim', 'yamato', 'storm', 'nukeWarn', 'nukeBoom', 'siege', 'liftoff', 'burrow', 'warp', 'photon', 'laser', 'missile', 'scan', 'cloak', 'heal', 'matrix', 'irradiate', 'swarm', 'plague', 'consume', 'stasis']);
  function classifyAudioSlotCategory(slotKey) {
    const k = String(slotKey || '');
    if (k.startsWith('bgm_')) return 'bgm';
    if (UI_SFX_KEYS.has(k)) return 'ui_sfx';
    if (WEAPON_SFX_KEYS.has(k)) return 'weapon_sfx';
    if (k.startsWith('voice_community_')) return 'community_voice';
    if (k.startsWith('voice_')) return 'unit_voice';
    return 'unknown';
  }
  function matchOriginalAudioSlot(filename) {
    const n = String(filename || '').toLowerCase().split(/[\\/]/).pop() || '';
    const bgmRules = [
      ['bgm_terran', /^bgm_terran|^(?:bgm[_\-\s]?)?terran[_\-\s]?(?:[1-4]|theme)(?:\.|_|-|\s|$)/],
      ['bgm_protoss', /^bgm_protoss|^(?:bgm[_\-\s]?)?protoss[_\-\s]?(?:[1-4]|theme)(?:\.|_|-|\s|$)/],
      ['bgm_zerg', /^bgm_zerg|^(?:bgm[_\-\s]?)?zerg[_\-\s]?(?:[1-4]|theme)(?:\.|_|-|\s|$)/]
    ];
    const voiceUnitRules = [
      ['scv', /voice_scv|scv_|^tsc/], ['marine', /voice_marine|marine_|^tma/], ['firebat', /voice_firebat|firebat_|^tfb/],
      ['medic', /voice_medic|medic_|^tmd/], ['vulture', /voice_vulture|vulture_|^tvu/], ['tank', /voice_tank|tank_|^tta/],
      ['goliath', /voice_goliath|goliath_|^tgo/], ['wraith', /voice_wraith|wraith_|^twr/], ['valkyrie', /voice_valkyrie|valkyrie_|^tva/],
      ['dropship', /voice_dropship|dropship_|^tdr/], ['ghost', /voice_ghost|ghost_|^tgh/], ['vessel', /voice_vessel|vessel_|^tve/],
      ['battlecruiser', /voice_battlecruiser|battlecruiser_|^tba/],
      ['probe', /voice_probe|probe_|^ppr/], ['zealot', /voice_zealot|zealot_|^pze/], ['dragoon', /voice_dragoon|dragoon_|^pdr/],
      ['templar', /voice_templar|templar_|^pte/], ['darktemplar', /voice_darktemplar|dark_templar|^pdt/],
      ['archon', /voice_archon|archon_|^pac/], ['darkarchon', /voice_darkarchon|dark_archon|^pda/],
      ['observer', /voice_observer|observer_|^pob/], ['carrier', /voice_carrier|carrier_|^pca/],
      ['arbiter', /voice_arbiter|arbiter_|^par/], ['corsair', /voice_corsair|corsair_|^pco/],
      ['reaver', /voice_reaver|reaver_|^pre/], ['shuttle', /voice_shuttle|shuttle_|^psh/], ['scout', /voice_scout|scout_|^psc/],
      ['drone', /voice_drone|drone_|^zdr/], ['zergling', /voice_zergling|zergling_|^zze/], ['broodling', /voice_broodling|^zbr/],
      ['infested', /voice_infested|^zin/], ['hydralisk', /voice_hydralisk|hydralisk_|^zhy/], ['mutalisk', /voice_mutalisk|mutalisk_|^zmu/],
      ['guardian', /voice_guardian|^zgu/], ['devourer', /voice_devourer|^zdv/], ['scourge', /voice_scourge|^zsc/],
      ['queen', /voice_queen|^zqu/], ['overlord', /voice_overlord|^zov/], ['lurker', /voice_lurker|lurker_|^zlu/],
      ['ultralisk', /voice_ultralisk|ultralisk_|^zul/], ['defiler', /voice_defiler|^zde/]
    ];
    // 1. Explicit voice_* filenames stay strictly in unit voice slots (never cross-slot into weapon/combat SFX like storm/rifle/siege)
    if (n.startsWith('voice_')) {
      for (const [unit, re] of voiceUnitRules) {
        if (re.test(n)) {
          const sub = detectVoiceSubCategory(n);
          return sub ? `voice_${unit}_${sub}` : `voice_${unit}`;
        }
      }
      return null;
    }
    // 2. Explicit BGM patterns stay strictly in bgm_* slots
    for (const [k, re] of bgmRules) { if (re.test(n)) return k; }
    // 3. Weapon / combat SFX & UI SFX
    const nonVoiceRules = [
      ['rifle', /rifle|gauss|tmafir/], ['flame', /flame|perdition|tfbfir/], ['cannon', /cannon|siege_fire|ttafir/],
      ['slash', /slash|psiblade|pzeatt/], ['acid', /acid|spine|zhyatt/], ['explode', /explode|explo|boom/],
      ['stim', /stim|tmastr|tmasti/], ['yamato', /yamato|tbayam/], ['storm', /psistorm|phtsto|storm/],
      ['nukeWarn', /nukewarn|nuclear.*launch|tadupd07/], ['nukeBoom', /nukeboom|nukehit|tnsnuk/],
      ['siege', /siegemode|ttatra/], ['liftoff', /liftoff|tblift/], ['burrow', /burrow|zbur/],
      ['warp', /warpin|pwarp/], ['photon', /photon|pphfir/], ['laser', /laser|twrfir/], ['missile', /missile|tgofir/],
      ['scan', /tmiscn|comsat|(?<![a-z])scan(?![a-z])/], ['cloak', /twrclo|pdtclo|cloak/], ['heal', /tmdhea|medic_heal|(?<![a-z])heal(?![a-z])/],
      ['matrix', /tvedef|defensive_matrix|(?<![a-z])matrix(?![a-z])/],
      ['irradiate', /tveirr|irradiate/],
      ['swarm', /zdeswa|dark_swarm|(?<![a-z])swarm(?![a-z])/],
      ['plague', /zdepla|plague/],
      ['consume', /zdecon|consume/],
      ['stasis', /parsta|stasis/],
      ['click', /click|mousedown|button/], ['place', /place|build_place/],
      ['order', /ui_order|order_confirm|(?<![a-z])order(?![a-z])/],
      ['error', /ui_error|tbuerr|pbuerr|zbuerr|(?<![a-z])error(?![a-z])|buzz/],
      ['alert', /ui_alert|transmission|(?<![a-z])alert(?![a-z])/],
      ['ready', /ui_ready|tadrdy|(?<![a-z])ready(?![a-z])/]
    ];
    for (const [k, re] of nonVoiceRules) { if (re.test(n)) return k; }
    // 4. Unit voice patterns (e.g., tsc*, tma*, pze*, zdr*)
    for (const [unit, re] of voiceUnitRules) {
      if (re.test(n)) {
        const sub = detectVoiceSubCategory(n);
        return sub ? `voice_${unit}_${sub}` : `voice_${unit}`;
      }
    }
    if (/(?:^|[_\-.0-9])(ready|complete)(?:[_\-.0-9]|$)/.test(n)) return 'ready';
    return null;
  }
  function inferCommunityVoicePackFromPath(relPath) {
    const low = String(relPath || '').toLowerCase().replace(/\\/g, '/');
    const segs = low.split('/').slice(0, -1);
    const known = {
      sc_terran: 'voice_community_terran',
      sc_kerrigan: 'voice_community_kerrigan',
      sc_scv: 'voice_scv',
      sc_firebat: 'voice_firebat',
      sc_medic: 'voice_medic',
      sc_tank: 'voice_tank',
      sc_vessel: 'voice_vessel',
      sc_battlecruiser: 'voice_battlecruiser'
    };
    for (let i = segs.length - 1; i >= 0; i--) {
      if (known[segs[i]]) return { packName: segs[i], packSlotBase: known[segs[i]] };
    }
    return null;
  }
  function parseCespOrAudioManifest(jsonObj, relDir = '') {
    const byPath = {}, byBase = {};
    if (!jsonObj || typeof jsonObj !== 'object') return { byPath, byBase, packDir: null, packMeta: null };
    const normDir = String(relDir || '').toLowerCase().replace(/\\/g, '/').replace(/\/+$/, '');
    const prefix = normDir ? (normDir + '/') : '';
    const license = jsonObj.license ? String(jsonObj.license) : null;
    const authorRaw = jsonObj.author;
    const author = typeof authorRaw === 'string' ? authorRaw : (authorRaw && (authorRaw.name || authorRaw.github) ? String(authorRaw.name || authorRaw.github) : null);
    const sourceUrl = (jsonObj.sourceUrl || jsonObj.source_url || jsonObj.sourcePage || jsonObj.homepage || jsonObj.repository) ? String(jsonObj.sourceUrl || jsonObj.source_url || jsonObj.sourcePage || jsonObj.homepage || jsonObj.repository) : null;
    const rightsNote = jsonObj.rightsNote ? String(jsonObj.rightsNote) : null;
    const inferredRights = (rightsNote && /blizzard/i.test(rightsNote)) ? 'Blizzard Entertainment (未核验许可)' : null;
    const rightsHolder = (jsonObj.rightsHolder || jsonObj.rights_holder || jsonObj.copyright || inferredRights || author) ? String(jsonObj.rightsHolder || jsonObj.rights_holder || jsonObj.copyright || inferredRights || author) : null;
    const packName = String(jsonObj.name || jsonObj.id || (normDir ? normDir.split('/').pop() : '') || '').toLowerCase();
    const addEntry = (rawPath, slot, sourceType, itemOverride = null) => {
      if (!rawPath || !slot) return;
      if (sourceType === 'user_local_cesp_manifest' && !String(slot).startsWith('voice_')) return;
      const clean = String(rawPath).toLowerCase().replace(/\\/g, '/').replace(/^\.\//, '');
      const base = clean.split('/').pop();
      const rec = {
        slot, sourceType,
        sourceUrl: (itemOverride && itemOverride.sourceUrl) || sourceUrl,
        rightsHolder: (itemOverride && itemOverride.rightsHolder) || rightsHolder,
        manifestLicense: (itemOverride && itemOverride.manifestLicense) || license || (rightsNote && /no license/i.test(rightsNote) ? '未核验（无再分发许可）' : null),
        manifestAuthor: (itemOverride && itemOverride.manifestAuthor) || author,
        packName: packName || null
      };
      const addMapped = (table, key, keepFirstPack = false) => {
        if (!key) return;
        const list = Array.isArray(table[key]) ? table[key] : (table[key] ? [table[key]] : []);
        if (keepFirstPack && list.length > 0 && !list.some(item => item.packName === rec.packName)) return;
        if (!list.some(item => item.slot === rec.slot && item.packName === rec.packName)) list.push(rec);
        table[key] = list;
      };
      if (prefix) addMapped(byPath, prefix + clean);
      addMapped(byPath, clean, true);
      addMapped(byBase, base, true);
    };
    if (jsonObj.slots && typeof jsonObj.slots === 'object') {
      Object.entries(jsonObj.slots).forEach(([slot, fname]) => {
        if (typeof fname === 'string') addEntry(fname, slot, 'user_local_audio_manifest');
      });
    }
    if (Array.isArray(jsonObj.files)) {
      jsonObj.files.forEach(item => {
        if (!item || !item.filename || !item.slot) return;
        const slotStr = String(item.slot);
        // Never allow unit-voice manifest files to map into BGM or unrelated weapon/UI SFX
        if (slotStr.startsWith('bgm_')) return;
        addEntry(item.filename, slotStr, 'user_local_audio_manifest', {
          sourceUrl: item.sourceUrl || item.source_url || sourceUrl,
          rightsHolder: item.rightsHolder || rightsHolder,
          manifestLicense: item.license || license || (rightsNote && /no license/i.test(rightsNote) ? '未核验（无再分发许可）' : null)
        });
      });
    }
    const cleanPack = packName.replace(/^sc_/, '').replace(/[^a-z0-9_]/g, '_');
    const unitFromPack = inferVoiceUnitFromPath((normDir ? normDir + '/' : '') + cleanPack + '/x');
    const packSlotBase = unitFromPack ? ('voice_' + unitFromPack) : (cleanPack ? ('voice_community_' + cleanPack) : null);
    if (jsonObj.categories && typeof jsonObj.categories === 'object') {
      Object.entries(jsonObj.categories).forEach(([catName, cat]) => {
        const sub = detectVoiceSubCategory(String(catName || '').toLowerCase());
        const list = (cat && Array.isArray(cat.sounds)) ? cat.sounds : [];
        list.forEach(item => {
          const fn = typeof item === 'string' ? item : (item && (item.file || item.path));
          if (!fn) return;
          let targetSlot = null;
          if (unitFromPack) {
            targetSlot = sub ? `voice_${unitFromPack}_${sub}` : `voice_${unitFromPack}`;
          } else {
            const guessed = matchOriginalAudioSlot(fn);
            if (guessed && guessed.startsWith('voice_')) targetSlot = guessed;
            else if (packSlotBase) targetSlot = sub ? `${packSlotBase}_${sub}` : packSlotBase;
          }
          if (targetSlot && targetSlot.startsWith('voice_')) addEntry(fn, targetSlot, 'user_local_cesp_manifest');
        });
      });
    }
    const packMeta = (jsonObj.categories && packSlotBase)
      ? { packName: packName || null, packSlotBase, sourceUrl, rightsHolder, manifestLicense: license, manifestAuthor: author }
      : null;
    return { byPath, byBase, packDir: normDir || null, packMeta };
  }
  function openAssetsModal() {
    SFX.unlock(); SFX.click();
    if (G.running) G.paused = true;
    ['modal-start','modal-menu','modal-end','modal-help','modal-objectives','modal-log'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
    const ma = document.getElementById('modal-assets'); if (ma) ma.style.display = 'block';
    const sb = document.getElementById('slider-bgm-vol'), vb = document.getElementById('val-bgm-vol');
    const ss = document.getElementById('slider-sfx-vol'), vs = document.getElementById('val-sfx-vol');
    if (sb && vb) { sb.value = String(Math.round((SFX.bgmVol ?? 0.65) * 100)); vb.textContent = sb.value + '%'; }
    if (ss && vs) { ss.value = String(Math.round((SFX.sfxVol ?? 0.90) * 100)); vs.textContent = ss.value + '%'; }
    document.getElementById('overlay-screen').classList.remove('hidden');
    const pb = document.getElementById('pause-banner'); if (pb) pb.style.display = 'none';
    renderAssetsModal(); renderSpriteAssetList(); renderAssetAuditPanel();
  }
  document.getElementById('btn-menu-assets')?.addEventListener('click', openAssetsModal);
  SFX.loadMixVolumes();
  const _batchAudioEl = document.getElementById('input-batch-audio');
  if (_batchAudioEl) _batchAudioEl.addEventListener('change', async () => {
    const picked = Array.from(_batchAudioEl.files || []);
    _batchAudioEl.value = '';
    const res = await importLocalAssetBatch(picked);
    addAlert(`📂 本机音频导入：成功 ${res.audioOk} · 跳过 ${res.skipped}（已同步至本机 IndexedDB 与审计面板）`, res.audioOk > 0 ? 'info' : 'warn');
  });
  const _sbEl = document.getElementById('slider-bgm-vol'), _ssEl = document.getElementById('slider-sfx-vol');
  if (_sbEl) _sbEl.addEventListener('input', () => { const v = Math.max(0, Math.min(100, Number(_sbEl.value) || 0)); SFX.setMixVolumes(v / 100, undefined); const lb = document.getElementById('val-bgm-vol'); if (lb) lb.textContent = v + '%'; });
  if (_ssEl) _ssEl.addEventListener('input', () => { const v = Math.max(0, Math.min(100, Number(_ssEl.value) || 0)); SFX.setMixVolumes(undefined, v / 100); const ls = document.getElementById('val-sfx-vol'); if (ls) ls.textContent = v + '%'; });
  document.getElementById('btn-assets-close')?.addEventListener('click', () => {
    SFX.click();
    if (typeof _spritePreviewTimer !== 'undefined' && _spritePreviewTimer) { clearInterval(_spritePreviewTimer); _spritePreviewTimer = null; }
    const ma = document.getElementById('modal-assets'); if (ma) ma.style.display = 'none';
    if (G.running) { G.paused = false; document.getElementById('overlay-screen').classList.add('hidden'); syncPauseBanner(); }
  });
  const LOCAL_SPRITE_SLOTS = [
    { key: 'scv',           race: 'terran',  label: '人族 SCV 工程车' },
    { key: 'marine',        race: 'terran',  label: '人族 机枪兵 (Marine)' },
    { key: 'firebat',       race: 'terran',  label: '人族 火蝠 (Firebat)' },
    { key: 'medic',         race: 'terran',  label: '人族 医疗兵 (Medic)' },
    { key: 'ghost',         race: 'terran',  label: '人族 幽灵特工 (Ghost)' },
    { key: 'vulture',       race: 'terran',  label: '人族 秃鹫战车 (Vulture)' },
    { key: 'tank',          race: 'terran',  label: '人族 攻城坦克·机动 (Tank)' },
    { key: 'tank_siege',    race: 'terran',  label: '人族 攻城坦克·架起 (Siege)' },
    { key: 'goliath',       race: 'terran',  label: '人族 歌利亚 (Goliath)' },
    { key: 'wraith',        race: 'terran',  label: '人族 幽灵战机 (Wraith)' },
    { key: 'dropship',      race: 'terran',  label: '人族 运输机 (Dropship)' },
    { key: 'vessel',        race: 'terran',  label: '人族 科学球 (Science Vessel)' },
    { key: 'valkyrie',      race: 'terran',  label: '人族 瓦尔基里 (Valkyrie)' },
    { key: 'battlecruiser', race: 'terran',  label: '人族 战列巡洋舰 (Battlecruiser)' },
    { key: 'probe',         race: 'protoss', label: '星灵 探机 (Probe)' },
    { key: 'zealot',        race: 'protoss', label: '星灵 狂热者 (Zealot)' },
    { key: 'dragoon',       race: 'protoss', label: '星灵 龙骑士 (Dragoon)' },
    { key: 'templar',       race: 'protoss', label: '星灵 高阶圣堂武士 (High Templar)' },
    { key: 'darktemplar',   race: 'protoss', label: '星灵 黑暗圣堂武士 (Dark Templar)' },
    { key: 'archon',        race: 'protoss', label: '星灵 执政官 (Archon)' },
    { key: 'darkarchon',    race: 'protoss', label: '星灵 黑暗执政官 (Dark Archon)' },
    { key: 'reaver',        race: 'protoss', label: '星灵 金甲虫 (Reaver)' },
    { key: 'shuttle',       race: 'protoss', label: '星灵 穿梭机 (Shuttle)' },
    { key: 'observer',      race: 'protoss', label: '星灵 侦测器 (Observer)' },
    { key: 'scout',         race: 'protoss', label: '星灵 斥候战机 (Scout)' },
    { key: 'corsair',       race: 'protoss', label: '星灵 海盗船 (Corsair)' },
    { key: 'carrier',       race: 'protoss', label: '星灵 航母 (Carrier)' },
    { key: 'arbiter',       race: 'protoss', label: '星灵 仲裁者 (Arbiter)' },
    { key: 'drone',         race: 'zerg',    label: '异虫 工蜂 (Drone)' },
    { key: 'zergling',      race: 'zerg',    label: '异虫 跳虫 (Zergling)' },
    { key: 'hydralisk',     race: 'zerg',    label: '异虫 刺蛇 (Hydralisk)' },
    { key: 'lurker',        race: 'zerg',    label: '异虫 潜伏者 (Lurker)' },
    { key: 'mutalisk',      race: 'zerg',    label: '异虫 飞龙 (Mutalisk)' },
    { key: 'guardian',      race: 'zerg',    label: '异虫 守护者 (Guardian)' },
    { key: 'devourer',      race: 'zerg',    label: '异虫 吞噬者 (Devourer)' },
    { key: 'scourge',       race: 'zerg',    label: '异虫 自杀蝠 (Scourge)' },
    { key: 'queen',         race: 'zerg',    label: '异虫 女王 (Queen)' },
    { key: 'overlord',      race: 'zerg',    label: '异虫 领主 (Overlord)' },
    { key: 'ultralisk',     race: 'zerg',    label: '异虫 雷兽 (Ultralisk)' },
    { key: 'defiler',       race: 'zerg',    label: '异虫 蝎子 (Defiler)' },
    { key: 'broodling',     race: 'zerg',    label: '异虫 寄生虫 (Broodling)' },
    { key: 'infested',      race: 'zerg',    label: '异虫 被感染的人类 (Infested)' },
    { key: 'cc',            race: 'building', label: '人族 指挥中心 (Command Center)' },
    { key: 'depot',         race: 'building', label: '人族 补给站 (Supply Depot)' },
    { key: 'refinery',      race: 'building', label: '人族 精炼厂 (Refinery)' },
    { key: 'barracks',      race: 'building', label: '人族 兵营 (Barracks)' },
    { key: 'factory',       race: 'building', label: '人族 重工厂 (Factory)' },
    { key: 'starport',      race: 'building', label: '人族 星港 (Starport)' },
    { key: 'turret',        race: 'building', label: '人族 防空导弹塔 (Missile Turret)' },
    { key: 'bunker',        race: 'building', label: '人族 地堡 (Bunker)' },
    { key: 'nexus',         race: 'building', label: '星灵 枢纽 (Nexus)' },
    { key: 'pylon',         race: 'building', label: '星灵 水晶塔 (Pylon)' },
    { key: 'gateway',       race: 'building', label: '星灵 折跃门 (Gateway)' },
    { key: 'cannon',        race: 'building', label: '星灵 光子炮台 (Photon Cannon)' },
    { key: 'battery',       race: 'building', label: '星灵 护盾充能站 (Shield Battery)' },
    { key: 'hatchery',      race: 'building', label: '异虫 孵化场 (Hatchery)' },
    { key: 'pool',          race: 'building', label: '异虫 血池 (Spawning Pool)' },
    { key: 'hydraden',      race: 'building', label: '异虫 刺蛇巢 (Hydralisk Den)' },
    { key: 'sunken',        race: 'building', label: '异虫 地刺 (Sunken Colony)' },
    { key: 'spore',         race: 'building', label: '异虫 孢子爬虫 (Spore Colony)' },
    { key: 'vfx_bullet',    race: 'vfx',      label: '特效 机枪弹道/炮弹 (Bullet/Shell)' },
    { key: 'vfx_missile',   race: 'vfx',      label: '特效 导弹尾焰 (Missile)' },
    { key: 'vfx_laser',     race: 'vfx',      label: '特效 激光/大和炮 (Laser/Yamato)' },
    { key: 'vfx_plasma',    race: 'vfx',      label: '特效 光子/等离子球 (Photon/Plasma)' },
    { key: 'vfx_acid',      race: 'vfx',      label: '特效 异虫酸液/骨刺 (Acid/Spine)' },
    { key: 'vfx_explode',   race: 'vfx',      label: '特效 爆炸火球 (Explosion)' },
    { key: 'vfx_storm',     race: 'vfx',      label: '特效 灵能风暴 (Psionic Storm)' },
    { key: 'vfx_nuke',      race: 'vfx',      label: '特效 核爆蘑菇云 (Nuclear Blast)' }
  ];
  const SPRITE_ANIM_STATES = ['idle', 'walk', 'attack', 'death'];
  let _spriteRaceFilter = 'all';
  const LOCAL_ASSET_DB = {
    dbName: 'sc1_local_assets_v1',
    storeName: 'assets',
    enabled: true,
    cachedCount: 0,
    _keys: new Set(),
    _open() {
      return new Promise((resolve) => {
        try {
          if (typeof indexedDB === 'undefined' || !indexedDB.open) { resolve(null); return; }
          const req = indexedDB.open(this.dbName, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(this.storeName)) db.createObjectStore(this.storeName, { keyPath: 'id' });
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch (_) { resolve(null); }
      });
    },
    async put(record) {
      if (!this.enabled || !record || !record.id) return false;
      const db = await this._open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(this.storeName, 'readwrite');
          tx.objectStore(this.storeName).put(record);
          tx.oncomplete = () => { this._keys.add(record.id); this.cachedCount = this._keys.size; try { db.close(); } catch (_) {} resolve(true); };
          tx.onerror = () => { try { db.close(); } catch (_) {} resolve(false); };
        } catch (_) { try { db.close(); } catch (_) {} resolve(false); }
      });
    },
    async getAll() {
      const db = await this._open();
      if (!db) return [];
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(this.storeName, 'readonly');
          const req = tx.objectStore(this.storeName).getAll();
          req.onsuccess = () => { const list = Array.isArray(req.result) ? req.result : []; this._keys = new Set(list.map(x => x && x.id).filter(Boolean)); this.cachedCount = this._keys.size; try { db.close(); } catch (_) {} resolve(list); };
          req.onerror = () => { try { db.close(); } catch (_) {} resolve([]); };
        } catch (_) { try { db.close(); } catch (_) {} resolve([]); }
      });
    },
    async clear() {
      const db = await this._open();
      this._keys.clear();
      this.cachedCount = 0;
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(this.storeName, 'readwrite');
          tx.objectStore(this.storeName).clear();
          tx.oncomplete = () => { try { db.close(); } catch (_) {} resolve(true); };
          tx.onerror = () => { try { db.close(); } catch (_) {} resolve(false); };
        } catch (_) { try { db.close(); } catch (_) {} resolve(false); }
      });
    }
  };
  try {
    const savedIdb = localStorage.getItem('sc1_local_idb_enabled');
    if (savedIdb === '0') LOCAL_ASSET_DB.enabled = false;
  } catch (_) {}
  async function restoreLocalAssetsFromDb() {
    if (!LOCAL_ASSET_DB.enabled) return 0;
    const rows = await LOCAL_ASSET_DB.getAll();
    let restored = 0;
    for (const r of rows) {
      if (!r || !r.blob) continue;
      const fakeFile = r.blob;
      try { if (!fakeFile.name) Object.defineProperty(fakeFile, 'name', { value: r.filename || 'cached', configurable: true }); } catch (_) {}
      if (r.kind === 'audio' && r.slot) {
        if (await SFX.loadLocalAudioFile(r.slot, fakeFile, r.sourceType || 'user_local_idb_cache', { relPath: r.relPath || r.filename, sourceUrl: r.sourceUrl || null, rightsHolder: r.rightsHolder || null, manifestLicense: r.manifestLicense || null, manifestAuthor: r.manifestAuthor || null, packName: r.packName || null })) restored++;
      } else if (r.kind === 'portrait' && r.slot) {
        if (await loadLocalPortraitFile(r.slot, fakeFile, r.animState || 'default', true)) restored++;
      } else if (r.kind === 'sprite' && r.slot) {
        if (await loadLocalSpriteFile(r.slot, fakeFile, r.animState || 'default', Object.assign({}, r.opts || {}, { skipDbSave: true, sourceType: r.sourceType || 'user_local_idb_cache', sourceUrl: r.sourceUrl || null, rightsHolder: r.rightsHolder || null, manifestLicense: r.manifestLicense || null }))) restored++;
      } else if (r.kind === 'sprite_mask' && r.slot) {
        if (await loadLocalSpriteMaskFile(r.slot, fakeFile, r.animState || 'default', { skipDbSave: true, sourceType: r.sourceType || 'user_local_idb_cache', sourceUrl: r.sourceUrl || null, rightsHolder: r.rightsHolder || null, manifestLicense: r.manifestLicense || null })) restored++;
      }
    }
    if (restored > 0) { renderAssetsModal(); renderSpriteAssetList(); renderAssetAuditPanel(); }
    return restored;
  }
  const LOCAL_SPRITE_META = {};
  const LOCAL_SPRITE_PROVENANCE = {};
  const LOCAL_SPRITE_URLS = {};
  const ART_IMG_ORIG = {};
  const ART_SHEET = {};
  const LOCAL_PORTRAITS = {};
  const LOCAL_PORTRAIT_URLS = {};
  function matchOriginalPortraitSlot(filename) {
    const n = String(filename || '').toLowerCase().split(/[\\/]/).pop() || '';
    const isPortName = /portrait|port_|fid\d|tlk\d/.test(n) || /\.(webm|mp4)$/i.test(n);
    if (!isPortName) return null;
    const state = /(?:talk|tlk)/.test(n) ? 'talk' : (/(?:idle|fid)/.test(n) ? 'idle' : 'default');
    if (/adjutant|port_adj|tad/.test(n)) return { unit: 'adjutant', state };
    if (/overmind|port_zerg|zovm/.test(n)) return { unit: 'zerg', state };
    const sp = matchOriginalSpriteSlot(n);
    if (sp && sp.unit) return { unit: sp.unit, state };
    return null;
  }
  async function loadLocalPortraitFile(unitKey, file, animState = 'default', skipDbSave = false) {
    if (!unitKey || !file) return false;
    const stKey = (animState === 'talk' || animState === 'idle') ? animState : 'default';
    const urlKey = `port:${unitKey}:${stKey}`;
    if (LOCAL_PORTRAIT_URLS[urlKey]) { try { URL.revokeObjectURL(LOCAL_PORTRAIT_URLS[urlKey]); } catch (_) {} }
    let digest = 'unhashed', sizeBytes = Number(file.size || 0) || 0;
    try { if (file.arrayBuffer) { const ab = await file.arrayBuffer(); sizeBytes = ab.byteLength || sizeBytes; digest = await SFX.computeDigest(ab); } } catch (_) {}
    const url = URL.createObjectURL(file);
    LOCAL_PORTRAIT_URLS[urlKey] = url;
    const isVideo = /\.(webm|mp4)$/i.test(file.name || '') || (file.type && file.type.startsWith('video/'));
    if (!LOCAL_PORTRAITS[unitKey]) LOCAL_PORTRAITS[unitKey] = {};
    if (isVideo) {
      const vid = document.createElement('video');
      vid.src = url; vid.loop = true; vid.muted = true; vid.playsInline = true;
      if (vid.play) vid.play().catch(() => {});
      LOCAL_PORTRAITS[unitKey][stKey] = { video: vid, filename: file.name || 'portrait.webm' };
    } else {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width || 76, h = img.naturalHeight || img.height || 76;
        const frames = (w >= h * 2 && h > 0) ? Math.max(2, Math.min(32, Math.round(w / h))) : 1;
        LOCAL_PORTRAITS[unitKey][stKey] = { img, frames, fw: Math.max(1, Math.floor(w / frames)), fh: h, filename: file.name || 'portrait.png' };
        renderAssetAuditPanel();
      };
      img.src = url;
    }
    LOCAL_SPRITE_PROVENANCE[urlKey] = {
      slot: unitKey, kind: 'portrait', animState: stKey, filename: file.name || 'portrait',
      sizeBytes, digest, sourceType: skipDbSave ? 'user_local_idb_cache' : 'user_local_file',
      importedAt: new Date().toISOString(), verifiedInHostChrome: false
    };
    if (!skipDbSave && LOCAL_ASSET_DB.enabled) {
      LOCAL_ASSET_DB.put({ id: `portrait::${unitKey}:${stKey}`, kind: 'portrait', slot: unitKey, animState: stKey, filename: file.name || 'portrait', sourceType: 'user_local_file', blob: file });
    }
    renderAssetAuditPanel();
    return true;
  }
  function matchOriginalSpriteSlot(filename) {
    const n = String(filename || '').toLowerCase().split(/[\\/]/).pop() || '';
    const rules = [
      ['tank_siege', /tank_siege|siege_tank|siegetank|^tts/],
      ['darktemplar', /darktemplar|dark_templar|^pdt/], ['darkarchon', /darkarchon|dark_archon|^pda/],
      ['battlecruiser', /battlecruiser|^tba/], ['ultralisk', /ultralisk|^zul/], ['hydralisk', /hydralisk|^zhy/],
      ['zergling', /zergling|^zze/], ['mutalisk', /mutalisk|^zmu/], ['broodling', /broodling|^zbr/],
      ['infested', /infested|^zin/], ['guardian', /guardian|^zgu/], ['devourer', /devourer|^zdv/],
      ['overlord', /overlord|^zov/], ['scourge', /scourge|^zsc/], ['defiler', /defiler|^zde/],
      ['lurker', /lurker|^zlu/], ['queen', /queen|^zqu/], ['drone', /drone|^zdr/],
      ['dragoon', /dragoon|^pdr/], ['zealot', /zealot|^pze/], ['templar', /templar|^pte/],
      ['archon', /archon|^pac/], ['observer', /observer|^pob/], ['arbiter', /arbiter|^par/],
      ['corsair', /corsair|^pco/], ['reaver', /reaver|^pre/], ['shuttle', /shuttle|^psh/],
      ['carrier', /carrier|^pca/], ['scout', /scout|^psc/], ['probe', /probe|^ppr/],
      ['valkyrie', /valkyrie|^tva/], ['dropship', /dropship|^tdr/], ['goliath', /goliath|^tgo/],
      ['firebat', /firebat|^tfb/], ['vulture', /vulture|^tvu/], ['wraith', /wraith|^twr/],
      ['vessel', /vessel|^tve/], ['marine', /marine|^tma/], ['medic', /medic|^tmd/],
      ['ghost', /ghost|^tgh/], ['tank', /tank|siege|^tta/], ['scv', /scv|^tsc/],
      ['cc', /command_?center|^cc[_\-.]|^tcc/], ['depot', /supply_?depot|depot/], ['refinery', /refinery/],
      ['barracks', /barracks/], ['factory', /factory/], ['starport', /starport/],
      ['turret', /turret/], ['bunker', /bunker/],
      ['nexus', /nexus|^pne/], ['pylon', /pylon|^ppy/], ['gateway', /gateway|^pgw/],
      ['cannon', /photon_?cannon|cannon/], ['battery', /shield_?battery|battery/],
      ['hatchery', /hatchery|^zht/], ['pool', /spawning_?pool|^pool[_\-.]/], ['hydraden', /hydra_?den|hydralisk_?den/],
      ['sunken', /sunken/], ['spore', /spore/],
      ['vfx_bullet', /vfx_bullet|bullet|shell/], ['vfx_missile', /vfx_missile|missile|rocket/],
      ['vfx_laser', /vfx_laser|laser|yamato/], ['vfx_plasma', /vfx_plasma|photon|plasma/],
      ['vfx_acid', /vfx_acid|acid|spine/], ['vfx_explode', /vfx_explode|explo|boom/],
      ['vfx_storm', /vfx_storm|psistorm|storm/], ['vfx_nuke', /vfx_nuke|nuke/]
    ];
    let unit = null;
    for (const [k, re] of rules) { if (re.test(n)) { unit = k; break; } }
    if (!unit) return null;
    let state = 'default';
    if (unit !== 'vfx_explode' && /(?:^|[_\-.])(death|die|dead|corpse|explode)(?:[_\-.]|$)/.test(n)) state = 'death';
    else if (/(?:^|[_\-.])(attack|atk|fire|shoot|slash|cast)(?:[_\-.]|$)/.test(n)) state = 'attack';
    else if (/(?:^|[_\-.])(walk|move|run|fly|march)(?:[_\-.]|$)/.test(n)) state = 'walk';
    else if (/(?:^|[_\-.])(idle|stand|wait)(?:[_\-.]|$)/.test(n)) state = 'idle';
    const isMask = /(?:^|[_\-.])(mask|tc|teamcolor)(?:[_\-.]|$)/.test(n);
    return { unit, state, isMask };
  }
  const _tcMaskCache = new Map();
  function getTeamColorMaskCanvas(maskImg, sx, sy, sw, sh, color) {
    if (!maskImg || sw <= 0 || sh <= 0) return null;
    const key = `${maskImg.src || 'm'}|${sx}|${sy}|${sw}|${sh}|${color}`;
    if (_tcMaskCache.has(key)) return _tcMaskCache.get(key);
    try {
      const cvs = document.createElement('canvas');
      cvs.width = sw; cvs.height = sh;
      const g = cvs.getContext('2d');
      if (!g) return null;
      g.drawImage(maskImg, sx, sy, sw, sh, 0, 0, sw, sh);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = color;
      g.fillRect(0, 0, sw, sh);
      if (_tcMaskCache.size > 160) _tcMaskCache.clear();
      _tcMaskCache.set(key, cvs);
      return cvs;
    } catch (_) { return null; }
  }
  function buildSpriteProvenance(slot, kind, animState, filename, sizeBytes, digest, opts, srcType, extra = null) {
    const clean = (v) => { const s = String(v || '').trim(); return s ? s : '未核验'; };
    const uiMeta = (typeof readUserProvenanceInputs === 'function') ? readUserProvenanceInputs() : {};
    const sourceUrl = clean((opts && opts.sourceUrl) || uiMeta.sourceUrl);
    const rightsHolder = clean((opts && opts.rightsHolder) || uiMeta.rightsHolder);
    const manifestLicense = clean((opts && opts.manifestLicense) || uiMeta.manifestLicense);
    const isTestFixture = srcType === 'test_fixture_non_original';
    const hasNoLicense = (manifestLicense === '未核验' || /无再分发许可|no license/i.test(manifestLicense));
    const provenanceStatus = isTestFixture
      ? 'test_fixture_non_original'
      : ((sourceUrl !== '未核验' && rightsHolder !== '未核验' && !hasNoLicense) ? 'user_declared_unverified' : 'unverified_local');
    return Object.assign({
      slot, kind, animState, filename, sizeBytes, digest,
      sourceType: srcType, isTestFixture, provenanceStatus,
      sourceUrl, rightsHolder, manifestLicense,
      importedAt: new Date().toISOString(), verifiedInHostChrome: false
    }, extra || {});
  }
  async function loadLocalSpriteMaskFile(unitKey, file, animState = 'default', opts = null) {
    if (!unitKey || !file) return false;
    const stKey = SPRITE_ANIM_STATES.includes(animState) ? animState : 'default';
    const urlKey = `${unitKey}:${stKey}:mask`;
    if (LOCAL_SPRITE_URLS[urlKey]) { try { URL.revokeObjectURL(LOCAL_SPRITE_URLS[urlKey]); } catch (_) {} }
    let digest = 'unhashed', sizeBytes = Number(file.size || 0) || 0, persistBlob = file;
    try {
      if (file.arrayBuffer) {
        const ab = await file.arrayBuffer();
        sizeBytes = ab.byteLength || sizeBytes;
        digest = await SFX.computeDigest(ab);
        try { const _b = new Blob([ab], { type: file.type || 'image/png' }); persistBlob = (_b && typeof _b.arrayBuffer === 'function') ? _b : file; } catch (_) {}
      }
    } catch (_) {}
    const url = URL.createObjectURL(persistBlob);
    LOCAL_SPRITE_URLS[urlKey] = url;
    const srcType = (opts && opts.sourceType) ? opts.sourceType : 'user_local_file';
    const ok = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (!ART_SHEET[unitKey] || ART_SHEET[unitKey].img) ART_SHEET[unitKey] = {};
        if (!ART_SHEET[unitKey][stKey]) ART_SHEET[unitKey][stKey] = { img: null, frames: 1, rows: 1, fw: img.naturalWidth || 48, fh: img.naturalHeight || 48, scale: 1, fps: 12, offsetX: 0, offsetY: 0 };
        ART_SHEET[unitKey][stKey].maskImg = img;
        const _spProv = buildSpriteProvenance(unitKey, 'sprite_mask', stKey, file.name || 'mask.png', sizeBytes, digest, opts, srcType);
        LOCAL_SPRITE_PROVENANCE[urlKey] = _spProv;
        renderSpriteAssetList();
        renderAssetAuditPanel();
        resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = url;
    });
    if (ok && !(opts && opts.skipDbSave) && LOCAL_ASSET_DB.enabled) {
      const _mp = LOCAL_SPRITE_PROVENANCE[urlKey] || {};
      await LOCAL_ASSET_DB.put({ id: `sprite_mask::${urlKey}`, kind: 'sprite_mask', slot: unitKey, animState: stKey, filename: file.name || 'mask.png', sourceType: srcType, sourceUrl: _mp.sourceUrl || '未核验', rightsHolder: _mp.rightsHolder || '未核验', manifestLicense: _mp.manifestLicense || '未核验', blob: persistBlob });
    }
    return ok;
  }
  let LAST_IMPORT_SKIPPED = [];
  function readUserProvenanceInputs() {
    const gv = (id) => { const el = document.getElementById(id); return (el && el.value) ? String(el.value).trim() : ''; };
    return {
      sourceUrl: gv('input-meta-source-url') || null,
      rightsHolder: gv('input-meta-rights-holder') || null,
      manifestLicense: gv('input-meta-license') || null,
      manifestAuthor: gv('input-meta-author') || null
    };
  }
  async function importLocalAssetBatch(fileList, importMeta = null) {
    const files = Array.from(fileList || []);
    const audioByPath = {}, audioByBase = {}, cespPackDirs = {}, spriteManifest = {};
    const mergeAudioMap = (dst, src) => {
      Object.entries(src || {}).forEach(([k, v]) => {
        const incoming = Array.isArray(v) ? v : (v ? [v] : []);
        const cur = Array.isArray(dst[k]) ? dst[k] : (dst[k] ? [dst[k]] : []);
        incoming.forEach(item => {
          if (!cur.some(x => x.slot === item.slot && x.packName === item.packName)) cur.push(item);
        });
        dst[k] = cur;
      });
    };
    for (const f of files) {
      const rel = String(f.webkitRelativePath || f._relPath || f.name || '').replace(/\\/g, '/');
      if (/\.json$/i.test(f.name || '')) {
        try {
          const rawTxt = f.text ? await f.text() : (f.arrayBuffer ? new TextDecoder('utf-8').decode(await f.arrayBuffer()) : '');
          const j = JSON.parse(String(rawTxt || '').replace(/^\uFEFF/, ''));
          const dir = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
          const parsed = parseCespOrAudioManifest(j, dir);
          mergeAudioMap(audioByPath, parsed.byPath);
          mergeAudioMap(audioByBase, parsed.byBase);
          if (parsed.packDir && parsed.packMeta) cespPackDirs[parsed.packDir] = parsed.packMeta;
          if (j && j.audio && j.audio.slots) {
            const p2 = parseCespOrAudioManifest({ slots: j.audio.slots, license: j.license, author: j.author, sourceUrl: j.sourceUrl || j.source_url || j.homepage || j.repository, rightsHolder: j.rightsHolder || j.rights_holder || j.copyright }, dir);
            mergeAudioMap(audioByPath, p2.byPath);
            mergeAudioMap(audioByBase, p2.byBase);
          }
          const entries = (j && Array.isArray(j.sprites)) ? j.sprites : (Array.isArray(j) ? j : []);
          entries.forEach(it => { if (it && it.file && it.unit) spriteManifest[String(it.file).toLowerCase().split(/[\\/]/).pop()] = Object.assign({ sourceType: (j && j.sourceType) || 'user_local_sprite_manifest', sourceUrl: (j && (j.sourceUrl || j.source_url || j.sourcePage)) || null, rightsHolder: (j && (j.rightsHolder || j.rights_holder)) || null, manifestLicense: (j && j.license) || null }, it); });
        } catch (_) {}
      }
    }
    let audioOk = 0, spriteOk = 0, maskOk = 0, skipped = 0;
    LAST_IMPORT_SKIPPED = [];
    for (const f of files) {
      const fn = String(f.name || '');
      if (/\.json$/i.test(fn)) continue;
      const rel = String(f.webkitRelativePath || f._relPath || fn).replace(/\\/g, '/');
      const relLow = rel.toLowerCase();
      const base = fn.toLowerCase().split(/[\\/]/).pop();
      const portMatch = matchOriginalPortraitSlot(fn);
      if (portMatch && (/\.(png|webp|webm|mp4)$/i.test(base) || (f.type && f.type.startsWith('video/')))) {
        if (await loadLocalPortraitFile(portMatch.unit, f, portMatch.state)) spriteOk++;
        else { skipped++; LAST_IMPORT_SKIPPED.push({ relPath: rel, reason: 'portrait_load_failed' }); }
      } else if (/\.(png|webp)$/i.test(base)) {
        const mf = spriteManifest[base];
        const matched = mf ? { unit: mf.unit, state: mf.state || 'default', isMask: !!mf.isMask } : matchOriginalSpriteSlot(fn);
        if (!matched) { skipped++; LAST_IMPORT_SKIPPED.push({ relPath: rel, reason: 'unmatched_sprite_name' }); continue; }
        if (matched.isMask) {
          if (await loadLocalSpriteMaskFile(matched.unit, f, matched.state, mf ? { sourceType: mf.sourceType, sourceUrl: mf.sourceUrl, rightsHolder: mf.rightsHolder, manifestLicense: mf.manifestLicense } : null)) maskOk++;
          else { skipped++; LAST_IMPORT_SKIPPED.push({ relPath: rel, reason: 'mask_load_failed' }); }
        } else {
          const ok = await loadLocalSpriteFile(matched.unit, f, matched.state, mf ? { frames: mf.frames, directions: mf.directions, fps: mf.fps, scale: mf.scale, offsetX: mf.offsetX, offsetY: mf.offsetY, sourceType: mf.sourceType || 'user_local_sprite_manifest', sourceUrl: mf.sourceUrl, rightsHolder: mf.rightsHolder, manifestLicense: mf.manifestLicense } : null);
          if (ok) spriteOk++; else { skipped++; LAST_IMPORT_SKIPPED.push({ relPath: rel, reason: 'sprite_load_failed' }); }
        }
      } else if (/\.(wav|mp3|ogg|m4a|flac|webm)$/i.test(base) || (f.type && f.type.startsWith('audio/'))) {
        const fromMf = audioByPath[relLow] || audioByPath[base] || audioByBase[base] || null;
        const manifestMatches = Array.isArray(fromMf) ? fromMf : (fromMf ? [fromMf] : []);
        let fallbackAssignment = null;
        if (manifestMatches.length === 0) {
          let matchedPackMeta = null;
          for (const [pDir, pMeta] of Object.entries(cespPackDirs)) {
            if (relLow === pDir || relLow.startsWith(pDir + '/')) { matchedPackMeta = pMeta; break; }
          }
          const inferredPack = inferCommunityVoicePackFromPath(rel);
          if (matchedPackMeta || inferredPack) {
            const meta = matchedPackMeta || inferredPack;
            const sub = detectVoiceSubCategory(base);
            const cSlot = sub ? `${meta.packSlotBase}_${sub}` : meta.packSlotBase;
            fallbackAssignment = {
              slot: cSlot,
              sourceType: 'user_local_cesp_folder',
              sourceUrl: meta.sourceUrl || null,
              rightsHolder: meta.rightsHolder || null,
              manifestLicense: meta.manifestLicense || null,
              manifestAuthor: meta.manifestAuthor || null,
              packName: meta.packName || null
            };
          } else {
            const folderUnit = inferVoiceUnitFromPath(rel);
            if (folderUnit) {
              const sub = detectVoiceSubCategory(base);
              fallbackAssignment = { slot: sub ? `voice_${folderUnit}_${sub}` : `voice_${folderUnit}`, sourceType: 'user_local_file', manifestLicense: null, manifestAuthor: null, packName: null };
            } else {
              const slot = matchOriginalAudioSlot(fn);
              if (slot) fallbackAssignment = { slot, sourceType: 'user_local_file', manifestLicense: null, manifestAuthor: null, packName: null };
            }
          }
        }
        const assignments = manifestMatches.length > 0
          ? manifestMatches
          : (fallbackAssignment ? [fallbackAssignment] : []);
        let imported = false;
        for (const mapping of assignments) {
          const targetSlot = mapping.slot;
          const srcType = mapping.sourceType || 'user_local_file';
          const _uMeta = Object.assign({}, readUserProvenanceInputs(), importMeta || {});
          const extra = {
            relPath: rel,
            sourceUrl: mapping.sourceUrl || _uMeta.sourceUrl || null,
            rightsHolder: mapping.rightsHolder || _uMeta.rightsHolder || null,
            manifestLicense: mapping.manifestLicense || _uMeta.manifestLicense || null,
            manifestAuthor: mapping.manifestAuthor || _uMeta.manifestAuthor || null,
            packName: mapping.packName || null
          };
          if (!targetSlot || !await SFX.loadLocalAudioFile(targetSlot, f, srcType, extra)) {
            skipped++;
            const failReason = targetSlot ? (SFX.lastDecodeError || 'audio_decode_failed') : 'unmatched_audio_slot';
            LAST_IMPORT_SKIPPED.push({ relPath: rel, reason: failReason });
            continue;
          }
          imported = true;
          audioOk++;
          const _savedProv = SFX.customProvenanceList[`${targetSlot}::${rel || fn}`] || SFX.customProvenance[targetSlot] || {};
          const _persistBlob = SFX._lastLoadedBlob || f;
          if (LOCAL_ASSET_DB.enabled) {
            const idbOk = await LOCAL_ASSET_DB.put({ id: `audio::${targetSlot}::${rel}`, kind: 'audio', slot: targetSlot, filename: fn || 'local_audio', relPath: rel, sourceType: srcType, sourceUrl: _savedProv.sourceUrl || '未核验', rightsHolder: _savedProv.rightsHolder || '未核验', manifestLicense: _savedProv.manifestLicense || '未核验', manifestAuthor: _savedProv.manifestAuthor || '未核验', packName: extra.packName || null, blob: _persistBlob });
            if (!idbOk) LAST_IMPORT_SKIPPED.push({ relPath: rel, reason: 'idb_persist_failed' });
          }
        }
        if (!imported && assignments.length === 0) {
          skipped++;
          LAST_IMPORT_SKIPPED.push({ relPath: rel, reason: 'unmatched_audio_slot' });
        }
      } else {
        skipped++;
        LAST_IMPORT_SKIPPED.push({ relPath: rel, reason: 'unsupported_file_type' });
      }
    }
    renderAssetsModal(); renderSpriteAssetList(); renderAssetAuditPanel();
    return { audioOk, spriteOk, maskOk, skipped };
  }
  const _workspaceCommunityVoiceButton = document.getElementById('btn-load-workspace-community-voices');
  if (_workspaceCommunityVoiceButton) _workspaceCommunityVoiceButton.addEventListener('click', async () => {
    const status = document.getElementById('workspace-community-voice-status');
    const button = _workspaceCommunityVoiceButton;
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = '⏳ 正在从本机载入社区语音…';
    if (status) status.textContent = '逐个读取本机包清单与其中列出的 MP3；数据只进入当前浏览器本地音频池。';
    SFX.unlock();
    const packIds = ['sc_battlecruiser', 'sc_firebat', 'sc_kerrigan', 'sc_medic', 'sc_scv', 'sc_tank', 'sc_terran', 'sc_vessel'];
    const files = [];
    let audioFiles = 0, missingFiles = 0;
    try {
      if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('此入口仅允许本机 localhost 工程使用。');
      for (const packId of packIds) {
        const packUrl = new URL(`./assets/community-voices/${packId}/`, location.href);
        const manifestResponse = await fetch(new URL('openpeon.json', packUrl), { cache: 'no-store', credentials: 'same-origin' });
        if (!manifestResponse.ok) throw new Error(`${packId}/openpeon.json HTTP ${manifestResponse.status}`);
        const manifest = await manifestResponse.json();
        if (!manifest || !manifest.categories || typeof manifest.categories !== 'object') throw new Error(`${packId} 缺少有效 CESP categories。`);
        const manifestFile = new File([JSON.stringify(manifest)], 'openpeon.json', { type: 'application/json' });
        Object.defineProperty(manifestFile, '_relPath', { value: `${packId}/openpeon.json` });
        files.push(manifestFile);
        const sounds = new Set();
        Object.values(manifest.categories).forEach(category => {
          (category && Array.isArray(category.sounds) ? category.sounds : []).forEach(item => {
            const rawPath = typeof item === 'string' ? item : (item && (item.file || item.path));
            const normalized = String(rawPath || '').replace(/\\/g, '/').replace(/^\.\//, '');
            if (normalized && !normalized.startsWith('/') && !normalized.split('/').includes('..')) sounds.add(normalized);
          });
        });
        for (const relPath of sounds) {
          const audioUrl = new URL(relPath.split('/').map(encodeURIComponent).join('/'), packUrl);
          if (audioUrl.origin !== location.origin || !audioUrl.pathname.startsWith(packUrl.pathname)) throw new Error(`${packId} 清单包含越界音频路径。`);
          const response = await fetch(audioUrl, { cache: 'no-store', credentials: 'same-origin' });
          if (!response.ok) { missingFiles++; continue; }
          const blob = await response.blob();
          const audioFile = new File([blob], relPath.split('/').pop(), { type: blob.type || 'audio/mpeg' });
          Object.defineProperty(audioFile, '_relPath', { value: `${packId}/${relPath}` });
          files.push(audioFile);
          audioFiles++;
        }
      }
      if (audioFiles === 0) throw new Error('本机社区语音目录未找到清单内音频文件。');
      if (status) status.textContent = `已从本机读取 ${audioFiles} 个清单音频，正在校验并建立语音池…`;
      const result = await importLocalAssetBatch(files);
      const missingNote = missingFiles > 0 ? `；${missingFiles} 个清单文件未找到` : '';
      const message = `社区语音载入完成：${audioFiles} 个音频文件，映射入池 ${result.audioOk} 个语音槽条目，跳过 ${result.skipped} 个${missingNote}；这批素材不包含 BGM 或战斗 SFX。`;
      button.textContent = '🔊 重新载入工程内社区语音包';
      if (status) status.textContent = message;
      addAlert(message, result.audioOk > 0 ? 'ok' : 'warn');
    } catch (error) {
      const message = `本机社区语音载入失败：${error && error.message ? error.message : String(error)}`;
      button.textContent = '🔊 重试载入工程内社区语音包';
      if (status) status.textContent = message;
      addAlert(message, 'warn');
    } finally {
      button.disabled = false;
    }
  });
  async function loadLocalSpriteFile(unitKey, file, animState = 'default', opts = null) {
    if (!unitKey || !file) return false;
    const stKey = SPRITE_ANIM_STATES.includes(animState) ? animState : 'default';
    const urlKey = `${unitKey}:${stKey}`;
    if (!(unitKey in ART_IMG_ORIG)) ART_IMG_ORIG[unitKey] = ART_IMG[unitKey];
    if (LOCAL_SPRITE_URLS[urlKey]) { try { URL.revokeObjectURL(LOCAL_SPRITE_URLS[urlKey]); } catch (_) {} }
    let digest = 'unhashed', sizeBytes = Number(file.size || 0) || 0, persistBlob = file;
    try {
      if (file.arrayBuffer) {
        const ab = await file.arrayBuffer();
        sizeBytes = ab.byteLength || sizeBytes;
        digest = await SFX.computeDigest(ab);
        try { const _b = new Blob([ab], { type: file.type || 'image/png' }); persistBlob = (_b && typeof _b.arrayBuffer === 'function') ? _b : file; } catch (_) {}
      }
    } catch (_) {}
    const url = URL.createObjectURL(persistBlob);
    LOCAL_SPRITE_URLS[urlKey] = url;
    const srcType = (opts && opts.sourceType) ? opts.sourceType : 'user_local_file';
    const ok = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width || 48, h = img.naturalHeight || img.height || 48;
        const explicitRows = !!(opts && Number.isFinite(Number(opts.directions)) && Number(opts.directions) >= 1);
        const explicitFrames = !!(opts && Number.isFinite(Number(opts.frames)) && Number(opts.frames) >= 1);
        let rows = explicitRows ? Math.max(1, Math.round(Number(opts.directions))) : 1;
        let frames = explicitFrames ? Math.max(1, Math.round(Number(opts.frames))) : 1;
        const filename = String(file.name || '').toLowerCase();
        const tagged17Direction = /(?:^|[_\-.])(?:17dir|dir17|17direction|17directions)(?:[_\-.]|$)/.test(filename);
        if (!explicitRows && tagged17Direction) rows = 17;
        if (!explicitFrames) {
          if (rows >= 8 && h % rows === 0 && h > 0) {
            const impliedFrames = w / (h / rows);
            const roundedFrames = Math.round(impliedFrames);
            if (roundedFrames >= 1 && Math.abs(impliedFrames - roundedFrames) < 0.03) frames = Math.min(64, roundedFrames);
          }
          if (frames === 1 && rows === 1 && w >= h * 2 && h > 0) frames = Math.max(2, Math.min(24, Math.round(w / h)));
          else if (frames === 1 && !explicitRows && h >= w * 4 && w > 0) { rows = (h >= w * 12) ? 16 : 8; frames = 1; }
        }
        const fw = Math.max(1, Math.floor(w / frames));
        const fh = Math.max(1, Math.floor(h / rows));
        if (!ART_SHEET[unitKey] || ART_SHEET[unitKey].img) ART_SHEET[unitKey] = {};
        const prevMask = (ART_SHEET[unitKey][stKey] && ART_SHEET[unitKey][stKey].maskImg) ? ART_SHEET[unitKey][stKey].maskImg : null;
        const scale = (opts && Number.isFinite(Number(opts.scale)) && Number(opts.scale) > 0) ? Number(opts.scale) : 1;
        const fps = (opts && Number.isFinite(Number(opts.fps)) && Number(opts.fps) > 0) ? Number(opts.fps) : 12;
        const offsetX = (opts && Number.isFinite(Number(opts.offsetX))) ? Number(opts.offsetX) : 0;
        const offsetY = (opts && Number.isFinite(Number(opts.offsetY))) ? Number(opts.offsetY) : 0;
        ART_SHEET[unitKey][stKey] = { img, maskImg: prevMask, frames, rows, fw, fh, scale, fps, offsetX, offsetY, filename: file.name || 'sheet.png' };
        if (stKey === 'default' || stKey === 'idle') ART_IMG[unitKey] = img;
        if (!LOCAL_SPRITE_META[unitKey]) LOCAL_SPRITE_META[unitKey] = {};
        LOCAL_SPRITE_META[unitKey][stKey] = `${file.name || 'local.png'} (${frames}帧×${rows}向)`;
        LOCAL_SPRITE_PROVENANCE[urlKey] = buildSpriteProvenance(unitKey, 'sprite', stKey, file.name || 'local.png', sizeBytes, digest, opts, srcType, { frames, directions: rows });
        renderSpriteAssetList();
        renderAssetAuditPanel();
        addAlert(`🎨 已在本地加载精灵 ${unitKey}[${stKey}]: ${LOCAL_SPRITE_META[unitKey][stKey]}`, 'ok');
        resolve(true);
      };
      img.onerror = () => { if (LOCAL_SPRITE_URLS[urlKey] === url) { try { URL.revokeObjectURL(url); } catch (_) {} delete LOCAL_SPRITE_URLS[urlKey]; } addAlert(`⚠ 本地精灵加载失败: ${file.name}`, 'warn'); resolve(false); };
      img.src = url;
    });
    if (ok && !(opts && opts.skipDbSave) && LOCAL_ASSET_DB.enabled) {
      const _sp = LOCAL_SPRITE_PROVENANCE[urlKey] || {};
      await LOCAL_ASSET_DB.put({ id: `sprite::${urlKey}`, kind: 'sprite', slot: unitKey, animState: stKey, filename: file.name || 'local.png', sourceType: srcType, sourceUrl: _sp.sourceUrl || '未核验', rightsHolder: _sp.rightsHolder || '未核验', manifestLicense: _sp.manifestLicense || '未核验', opts: opts ? { frames: opts.frames, directions: opts.directions, fps: opts.fps, scale: opts.scale, offsetX: opts.offsetX, offsetY: opts.offsetY } : null, blob: persistBlob });
    }
    return ok;
  }
  function clearLocalSprites() {
    Object.keys(ART_IMG_ORIG).forEach(k => { if (ART_IMG_ORIG[k] === undefined) delete ART_IMG[k]; else ART_IMG[k] = ART_IMG_ORIG[k]; delete ART_IMG_ORIG[k]; });
    Object.keys(ART_SHEET).forEach(k => delete ART_SHEET[k]);
    Object.values(LOCAL_SPRITE_URLS).forEach(u => { try { URL.revokeObjectURL(u); } catch (_) {} });
    Object.keys(LOCAL_SPRITE_URLS).forEach(k => delete LOCAL_SPRITE_URLS[k]);
    Object.keys(LOCAL_SPRITE_META).forEach(k => delete LOCAL_SPRITE_META[k]);
    Object.keys(LOCAL_SPRITE_PROVENANCE).forEach(k => delete LOCAL_SPRITE_PROVENANCE[k]);
    Object.values(LOCAL_PORTRAIT_URLS).forEach(u => { try { URL.revokeObjectURL(u); } catch (_) {} });
    Object.keys(LOCAL_PORTRAIT_URLS).forEach(k => delete LOCAL_PORTRAIT_URLS[k]);
    Object.keys(LOCAL_PORTRAITS).forEach(k => delete LOCAL_PORTRAITS[k]);
  }
  function getUnitAnimationInventory() {
    return LOCAL_SPRITE_SLOTS.map(s => {
      const bundle = ART_SHEET[s.key] || {};
      const states = {};
      for (const st of SPRITE_ANIM_STATES) {
        const sh = bundle[st];
        const spProv = LOCAL_SPRITE_PROVENANCE[`${s.key}:${st}`] || null;
        states[st] = sh && sh.img
          ? { status: 'loaded_local_sheet', frames: sh.frames || 1, directions: sh.rows || 1, fps: sh.fps || 12, hasMask: !!sh.maskImg, isTestFixture: !!(spProv && spProv.isTestFixture), provenanceStatus: (spProv && spProv.provenanceStatus) || 'unverified_local' }
          : { status: 'unloaded_procedural_approx', isTestFixture: false, provenanceStatus: 'unloaded_procedural_approx' };
      }
      return { key: s.key, race: s.race, label: s.label, states, anchorVerified: false };
    });
  }
  function getLocalAssetAuditReport() {
    const audioRecs = Object.values((SFX.customProvenanceList && Object.keys(SFX.customProvenanceList).length) ? SFX.customProvenanceList : (SFX.customProvenance || {}));
    const spriteRecs = Object.values(LOCAL_SPRITE_PROVENANCE || {});
    const records = [...audioRecs, ...spriteRecs];
    const totalBytes = records.reduce((acc, r) => acc + (Number(r.sizeBytes) || 0), 0);
    const slotKeysByCat = {
      bgm: LOCAL_AUDIO_SLOTS.filter(s => classifyAudioSlotCategory(s.key) === 'bgm').map(s => s.key),
      weaponSfx: LOCAL_AUDIO_SLOTS.filter(s => classifyAudioSlotCategory(s.key) === 'weapon_sfx').map(s => s.key),
      uiSfx: LOCAL_AUDIO_SLOTS.filter(s => classifyAudioSlotCategory(s.key) === 'ui_sfx').map(s => s.key),
      unitVoice: LOCAL_AUDIO_SLOTS.filter(s => classifyAudioSlotCategory(s.key) === 'unit_voice').map(s => s.key)
    };
    const summarizeCat = (keys) => {
      const loadedKeys = keys.filter(k => !!getVoiceSlotSummary(k));
      return { total: keys.length, loaded: loadedKeys.length, missingSlots: keys.filter(k => !loadedKeys.includes(k)) };
    };
    const audioByCategory = {
      bgm: summarizeCat(slotKeysByCat.bgm),
      weaponSfx: summarizeCat(slotKeysByCat.weaponSfx),
      uiSfx: summarizeCat(slotKeysByCat.uiSfx),
      unitVoice: summarizeCat(slotKeysByCat.unitVoice),
      communityVoice: { files: audioRecs.filter(r => r && classifyAudioSlotCategory(r.slot) === 'community_voice').length }
    };
    const hasTestFixtures = records.some(r => r && r.isTestFixture);
    const verifiedOriginalCount = audioRecs.filter(r => r && r.provenanceStatus === 'verified_original').length;
    const candidateLocalOriginalCount = audioRecs.filter(r => r && !r.isTestFixture && r.sourceType !== 'user_local_cesp_manifest' && r.sourceType !== 'user_local_cesp_folder' && r.provenanceStatus !== 'verified_original').length;
    const spriteStateRecs = spriteRecs.filter(r => r && r.kind === 'sprite' && SPRITE_ANIM_STATES.includes(r.animState));
    const spriteMaskRecs = spriteRecs.filter(r => r && r.kind === 'sprite_mask');
    const verifiedOriginalSpriteCount = spriteStateRecs.filter(r => r.provenanceStatus === 'verified_original').length;
    const testFixtureSpriteCount = spriteRecs.filter(r => r && r.isTestFixture).length;
    return {
      version: 'local-355',
      generatedAt: new Date().toISOString(),
      hostChromeVerified: false,
      originalBlizzardAudioComplete: false,
      originalBlizzardSpritesComplete: false,
      allowSynthFallback: !!SFX.allowSynthFallback,
      hasTestFixtures,
      verifiedOriginalAudioRecords: verifiedOriginalCount,
      candidateLocalOriginalAudioRecords: candidateLocalOriginalCount,
      verifiedOriginalSpriteRecords: verifiedOriginalSpriteCount,
      testFixtureSpriteRecords: testFixtureSpriteCount,
      indexedDbEnabled: LOCAL_ASSET_DB.enabled,
      indexedDbCachedCount: LOCAL_ASSET_DB.cachedCount,
      audioSlotsTotal: LOCAL_AUDIO_SLOTS.length,
      audioSlotsLoaded: LOCAL_AUDIO_SLOTS.filter(s => !!getVoiceSlotSummary(s.key)).length,
      audioFilesImported: audioRecs.length,
      audioByCategory,
      spriteUnitsTotal: LOCAL_SPRITE_SLOTS.length,
      spriteAnimStatesTotal: LOCAL_SPRITE_SLOTS.length * SPRITE_ANIM_STATES.length,
      spriteAnimStatesLoaded: spriteStateRecs.length,
      spriteMasksLoaded: spriteMaskRecs.length,
      totalBytes,
      animationInventory: (typeof getUnitAnimationInventory === 'function') ? getUnitAnimationInventory() : [],
      records
    };
  }
  function renderAssetAuditPanel() {
    const sumEl = document.getElementById('assets-audit-summary');
    const listEl = document.getElementById('assets-audit-list');
    if (!sumEl || !listEl) return;
    const rep = getLocalAssetAuditReport();
    if (rep.records.length === 0) {
      sumEl.innerHTML = `⚠ <b>当前已载入 0 个本机原版文件</b>（音频 0/${rep.audioSlotsTotal} 槽 · 动画态 0/${rep.spriteAnimStatesTotal}）。游戏内所有未载入部分均为程序化近似/占位，<b>不构成 100% 原版复刻</b>。`;
      listEl.innerHTML = `<div style="padding:6px;color:#8aa8bd;font-size:10px;text-align:center;border:1px dashed #2b4e68;">暂无本机导入校验记录</div>`;
      return;
    }
    const commExtra = rep.records.filter(r => r && r.slot && r.slot.startsWith('voice_community_')).length;
    const commTxt = commExtra > 0 ? ` · 含社区扩展语音池 ${commExtra} 段（不占用 BGM/战斗SFX）` : '';
    sumEl.innerHTML = `📦 已载入 <b>${rep.records.length}</b> 个本机文件（音频 ${rep.audioFilesImported} 段覆盖 ${rep.audioSlotsLoaded}/${rep.audioSlotsTotal} 核心槽${commTxt} · 精灵态 ${rep.spriteAnimStatesLoaded}/${rep.spriteAnimStatesTotal} · IndexedDB ${rep.indexedDbCachedCount} 条 · 合计 ${(rep.totalBytes / 1024).toFixed(1)} KB）· 原作逐项音画对照：<b>未验证</b>`;
    const skipHtml = (LAST_IMPORT_SKIPPED.length > 0)
      ? `<div style="padding:4px 6px;background:#221610;border:1px solid #8a5838;font-size:9.5px;line-height:1.4;color:#ffd2a8;"><b>最近一次跳过 ${LAST_IMPORT_SKIPPED.length} 个文件</b>：${LAST_IMPORT_SKIPPED.slice(0, 12).map(x => `${escapeHtml(x.relPath)} (${escapeHtml(x.reason)})`).join('；')}${LAST_IMPORT_SKIPPED.length > 12 ? '…' : ''}</div>`
      : '';
    listEl.innerHTML = skipHtml + rep.records.map(r => {
      const stateTag = r.animState ? `[${escapeHtml(r.animState)}]` : '';
      const licTag = r.manifestLicense ? ` · 许可:${escapeHtml(r.manifestLicense)}` : '';
      const srcTag = r.sourceUrl ? ` · 来源:${escapeHtml(r.sourceUrl)}` : '';
      const rgtTag = r.rightsHolder ? ` · 权利方:${escapeHtml(r.rightsHolder)}` : '';
      const stTag = r.provenanceStatus ? ` · 状态:${escapeHtml(r.provenanceStatus)}` : '';
      return `<div style="padding:4px 6px;background:#08121a;border:1px solid #2b5068;font-size:9.5px;line-height:1.4;color:#cbe8ff;">` +
        `<b>${escapeHtml(r.slot)}${stateTag}</b> (${escapeHtml(r.kind)}) · ${escapeHtml(r.relPath || r.filename)} · ${Number(r.sizeBytes) || 0} B<br>` +
        `<span style="color:#78d8ff;">${escapeHtml(r.digest)}</span> · ${escapeHtml(r.sourceType)}${stTag}${licTag}${rgtTag}${srcTag}` +
        `</div>`;
    }).join('');
  }
  function renderSpriteAssetList() {
    const box = document.getElementById('assets-sprite-list');
    if (!box) return;
    let unitsLoaded = 0, statesLoaded = 0;
    LOCAL_SPRITE_SLOTS.forEach(s => {
      const keys = Object.keys(LOCAL_SPRITE_META[s.key] || {});
      if (keys.length > 0) unitsLoaded++;
      statesLoaded += keys.length;
    });
    const visible = _spriteRaceFilter === 'all' ? LOCAL_SPRITE_SLOTS : LOCAL_SPRITE_SLOTS.filter(s => s.race === _spriteRaceFilter);
    box.innerHTML = visible.map(s => {
      const m = LOCAL_SPRITE_META[s.key] || {};
      const keys = Object.keys(m);
      const stateBadges = SPRITE_ANIM_STATES.map(st => {
        const hit = m[st];
        return `<span style="padding:1px 4px;border:1px solid ${hit ? '#3a9850' : '#3a4a58'};color:${hit ? '#78ff98' : '#8aa0b0'};font-size:9px;">${st}${hit ? '✓' : '·'}</span>`;
      }).join(' ');
      const defTag = m.default ? `<span style="color:#68ff88;font-size:9.5px;">单图:${escapeHtml(m.default)}</span>` : '';
      return `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 7px;background:#0a141c;border:1px solid ${keys.length > 0 ? '#3a8848' : '#2c465c'};font-size:10.5px;">` +
        `<div style="flex:1;min-width:0;"><b style="color:#e8f8ff;">${s.label}</b><div style="margin-top:2px;display:flex;gap:3px;flex-wrap:wrap;align-items:center;">${stateBadges} ${defTag}</div></div>` +
        (keys.length > 0 ? `<button type="button" class="mini-btn" data-prev-sprite="${s.key}">👁 预览</button>` : '') +
        `<label class="mini-btn" style="cursor:pointer;">载入PNG<input type="file" accept="image/png,image/webp" data-load-sprite="${s.key}" style="display:none;"></label>` +
        `</div>`;
    }).join('');
    const ssEl = document.getElementById('original-sprite-status');
    if (ssEl) {
      ssEl.innerHTML = statesLoaded === 0
        ? `⚠ <b>原版精灵与四态动画状态：未载入</b>（0/${LOCAL_SPRITE_SLOTS.length} 实体槽、0/${LOCAL_SPRITE_SLOTS.length * 4} 动画态；当前仍为程序化像素近似，非暴雪原版 .grp 精灵）。`
        : `⏳ <b>已载入 ${unitsLoaded}/${LOCAL_SPRITE_SLOTS.length} 兵种（${statesLoaded}/${LOCAL_SPRITE_SLOTS.length * 4} 动画态）本机 PNG</b>（未载入态仍为程序化近似）。`;
    }
  }
  document.getElementById('sprite-race-filters')?.addEventListener('click', ev => {
    const btn = ev.target.closest ? ev.target.closest('[data-srace]') : null;
    if (!btn) return;
    _spriteRaceFilter = btn.dataset.srace || 'all';
    document.querySelectorAll('#sprite-race-filters [data-srace]').forEach(b => b.classList.toggle('active', b.dataset.srace === _spriteRaceFilter));
    renderSpriteAssetList();
    SFX.click();
  });
  document.getElementById('assets-tabs')?.addEventListener('click', ev => {
    const btn = ev.target.closest ? ev.target.closest('[data-atab]') : null;
    if (!btn) return;
    const tab = btn.dataset.atab;
    document.querySelectorAll('#assets-tabs .help-tab').forEach(b => b.classList.toggle('active', b.dataset.atab === tab));
    const aEl = document.getElementById('assets-slot-list');
    const sEl = document.getElementById('assets-sprite-list');
    const shEl = document.getElementById('assets-sprite-head');
    const auEl = document.getElementById('assets-audit-panel');
    if (aEl) aEl.style.display = tab === 'audio' ? 'flex' : 'none';
    if (shEl) shEl.style.display = tab === 'sprites' ? 'block' : 'none';
    if (sEl) { sEl.style.display = tab === 'sprites' ? 'flex' : 'none'; if (tab === 'sprites') renderSpriteAssetList(); }
    if (auEl) { auEl.style.display = tab === 'audit' ? 'block' : 'none'; if (tab === 'audit') renderAssetAuditPanel(); }
    SFX.click();
  });
  document.getElementById('btn-assets-export-audit')?.addEventListener('click', () => {
    SFX.click();
    const rep = getLocalAssetAuditReport();
    try {
      const blob = new Blob([JSON.stringify(rep, null, 2)], { type: 'application/json' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u; a.download = 'starcraft_local_assets_audit_local330.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => { try { URL.revokeObjectURL(u); } catch (_) {} }, 1500);
      addAlert(`💾 已导出素材校验清单（${rep.records.length} 条记录）`, 'ok');
    } catch (_) { addAlert('⚠ 当前环境不支持导出下载', 'warn'); }
  });
  const _idbChk = document.getElementById('chk-assets-idb');
  if (_idbChk) {
    _idbChk.checked = LOCAL_ASSET_DB.enabled;
    _idbChk.addEventListener('change', () => {
      LOCAL_ASSET_DB.enabled = !!_idbChk.checked;
      try { localStorage.setItem('sc1_local_idb_enabled', LOCAL_ASSET_DB.enabled ? '1' : '0'); } catch (_) {}
      if (!LOCAL_ASSET_DB.enabled) LOCAL_ASSET_DB.clear();
      renderAssetAuditPanel();
    });
  }
  async function collectDroppedFiles(dt) {
    const out = [];
    if (dt && dt.items && dt.items.length > 0 && dt.items[0].webkitGetAsEntry) {
      const walk = (entry) => new Promise((resolve) => {
        if (!entry) { resolve(); return; }
        if (entry.isFile) {
          entry.file(f => {
            try { f._relPath = String(entry.fullPath || f.name || '').replace(/^\/+/, ''); } catch (_) {}
            out.push(f); resolve();
          }, () => resolve());
        } else if (entry.isDirectory) {
          const reader = entry.createReader();
          const readAll = () => reader.readEntries(async entries => {
            if (!entries || entries.length === 0) { resolve(); return; }
            for (const e of entries) await walk(e);
            readAll();
          }, () => resolve());
          readAll();
        } else resolve();
      });
      for (const item of Array.from(dt.items)) {
        const ent = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
        if (ent) await walk(ent);
      }
      if (out.length > 0) return out;
    }
    return Array.from((dt && dt.files) || []);
  }
  const _dzEl = document.getElementById('assets-dropzone');
  if (_dzEl) {
    _dzEl.addEventListener('dragover', ev => { ev.preventDefault(); _dzEl.style.borderColor = '#68ff98'; _dzEl.style.background = '#0d2432'; });
    _dzEl.addEventListener('dragleave', () => { _dzEl.style.borderColor = '#3b7ea8'; _dzEl.style.background = '#07131e'; });
    _dzEl.addEventListener('drop', async ev => {
      ev.preventDefault();
      _dzEl.style.borderColor = '#3b7ea8'; _dzEl.style.background = '#07131e';
      const files = await collectDroppedFiles(ev.dataTransfer);
      const res = await importLocalAssetBatch(files);
      addAlert(`📥 拖拽导入完成：音频 ${res.audioOk} · 精灵 ${res.spriteOk} · 团队色遮罩 ${res.maskOk}（跳过 ${res.skipped}）`, (res.audioOk + res.spriteOk + res.maskOk) > 0 ? 'ok' : 'warn');
    });
  }
  const _folderEl = document.getElementById('input-folder-assets');
  if (_folderEl) _folderEl.addEventListener('change', async () => {
    const picked = Array.from(_folderEl.files || []);
    _folderEl.value = '';
    const res = await importLocalAssetBatch(picked);
    addAlert(`📁 文件夹导入完成：音频 ${res.audioOk} · 精灵 ${res.spriteOk} · 团队色遮罩 ${res.maskOk}（跳过 ${res.skipped}）`, (res.audioOk + res.spriteOk + res.maskOk) > 0 ? 'ok' : 'warn');
  });
  setTimeout(() => { restoreLocalAssetsFromDb().catch(() => {}); }, 200);
  document.getElementById('input-batch-sprites')?.addEventListener('change', async ev => {
    const picked = Array.from(ev.target.files || []);
    ev.target.value = '';
    const res = await importLocalAssetBatch(picked);
    addAlert(`🎨 本机精灵导入：精灵 ${res.spriteOk} · 队色遮罩 ${res.maskOk}（跳过 ${res.skipped}，纯本机 IndexedDB）`, (res.spriteOk + res.maskOk) > 0 ? 'ok' : 'warn');
  });
  const SPRITE_COMPASS_32 = [
    'N','NbE','NNE','NEbN','NE','NEbE','ENE','EbN',
    'E','EbS','ESE','SEbE','SE','SEbS','SSE','SbE',
    'S','SbW','SSW','SWbS','SW','SWbW','WSW','WbS',
    'W','WbN','WNW','NWbW','NW','NWbN','NNW','NbW'
  ];
  function getSpritePreviewDirectionMapping(dir32, rowCount = 17) {
    const d32 = ((Math.round(Number(dir32) || 0) % 32) + 32) % 32;
    const rows = Math.max(1, Math.floor(Number(rowCount) || 1));
    const angleRad = d32 * (Math.PI / 16) - Math.PI / 2;
    const resolved = resolveSpriteSheetDirection(angleRad, rows);
    return {
      direction32: d32,
      angleRad,
      angleDeg: Number((d32 * 11.25).toFixed(2)),
      compassLabel: SPRITE_COMPASS_32[d32] || 'N',
      rowIdx: resolved.rowIdx,
      mirrored: !!resolved.mirrored,
      rowCount: rows
    };
  }
  let _spritePreviewTimer = null;
  let _spritePreviewDirection32 = 0;
  let _spritePreviewDrawFrame = null;
  let _spritePreviewUnit = null;
  let _spritePreviewState = null;
  let _spritePreviewFrameIdx = 0;
  let _spritePreviewPlaying = true;
  let _spritePreviewLoopMode = 'loop';
  let _spritePreviewIntervalMs = 83;
  let _spritePreviewTeamIdx = 0;
  function getSpritePreviewState() {
    if (!_spritePreviewUnit || !ART_SHEET[_spritePreviewUnit]) return null;
    const bundle = ART_SHEET[_spritePreviewUnit];
    const states = Object.keys(bundle).filter(k => bundle[k] && bundle[k].img);
    const sh = bundle[_spritePreviewState];
    if (!sh) return null;
    const map = getSpritePreviewDirectionMapping(_spritePreviewDirection32, sh.rows);
    const prov = LOCAL_SPRITE_PROVENANCE[_spritePreviewUnit + ':' + _spritePreviewState] || null;
    const isTestFixture = !!(prov && prov.isTestFixture);
    const provenanceStatus = prov ? (prov.provenanceStatus || 'unverified_local') : 'unverified_local';
    const tcColor = (typeof TEAM_COLORS !== 'undefined' && TEAM_COLORS[_spritePreviewTeamIdx]) ? TEAM_COLORS[_spritePreviewTeamIdx] : '#e83030';
    return {
      unitKey: _spritePreviewUnit,
      state: _spritePreviewState,
      states,
      direction32: map.direction32,
      compassLabel: map.compassLabel,
      angleDeg: map.angleDeg,
      rowIdx: map.rowIdx,
      mirrored: map.mirrored,
      frameIdx: _spritePreviewFrameIdx,
      frames: Math.max(1, sh.frames || 1),
      fps: Math.max(1, sh.fps || 12),
      intervalMs: _spritePreviewIntervalMs,
      loopMode: _spritePreviewLoopMode,
      playing: _spritePreviewPlaying,
      offsetX: Number.isFinite(sh.offsetX) ? sh.offsetX : 0,
      offsetY: Number.isFinite(sh.offsetY) ? sh.offsetY : 0,
      hasMask: !!sh.maskImg,
      teamColor: tcColor,
      isTestFixture,
      provenanceStatus
    };
  }
  function previewLoadedSprite(unitKey, stateOverride = null, opts = null) {
    const bar = document.getElementById('sprite-preview-bar');
    const cvs = document.getElementById('sprite-preview-canvas');
    const info = document.getElementById('sprite-preview-info');
    const bundle = ART_SHEET[unitKey];
    if (!bar || !cvs || !info || !bundle) return false;
    const states = Object.keys(bundle).filter(k => bundle[k] && bundle[k].img);
    if (states.length === 0) return false;
    const st = (stateOverride && bundle[stateOverride] && bundle[stateOverride].img)
      ? stateOverride
      : (bundle.walk && bundle.walk.img ? 'walk' : (bundle.attack && bundle.attack.img ? 'attack' : states[0]));
    const sh = bundle[st];
    const prov = LOCAL_SPRITE_PROVENANCE[unitKey + ':' + st] || null;
    const isTestFixture = !!(prov && prov.isTestFixture);
    const provenanceStatus = prov ? (prov.provenanceStatus || 'unverified_local') : 'unverified_local';
    const preserveDirection = !!(opts && opts.preserveDirection);
    if (!preserveDirection && _spritePreviewUnit !== unitKey) {
      _spritePreviewDirection32 = 0;
    } else if (opts && opts.preserveDirection === false) {
      _spritePreviewDirection32 = 0;
    } else if (_spritePreviewUnit === null) {
      _spritePreviewDirection32 = 0;
    }
    _spritePreviewUnit = unitKey;
    _spritePreviewState = st;
    _spritePreviewFrameIdx = 0;
    _spritePreviewLoopMode = (st === 'death') ? 'once' : 'loop';
    _spritePreviewPlaying = (opts && typeof opts.playing === 'boolean') ? opts.playing : true;
    const totalFrames = Math.max(1, sh.frames || 1);
    const fps = Math.max(1, sh.fps || 12);
    _spritePreviewIntervalMs = Math.max(40, Math.round(1000 / fps));
    bar.style.display = 'flex';
    if (_spritePreviewTimer) { clearInterval(_spritePreviewTimer); _spritePreviewTimer = null; }
    const renderCurrentFrame = () => {
      const ctxP = cvs.getContext('2d');
      if (!ctxP) return;
      ctxP.clearRect(0, 0, cvs.width, cvs.height);
      const fit = Math.min(56 / Math.max(1, sh.fw), 56 / Math.max(1, sh.fh), sh.scale || 1);
      const dw = Math.max(1, Math.round(sh.fw * fit));
      const dh = Math.max(1, Math.round(sh.fh * fit));
      const ox = Number.isFinite(sh.offsetX) ? sh.offsetX : 0;
      const oy = Number.isFinite(sh.offsetY) ? sh.offsetY : 0;
      const dx = Math.floor((cvs.width - dw) / 2 + ox * fit);
      const dy = Math.floor((cvs.height - dh) / 2 + oy * fit);
      const frameIdx = Math.max(0, Math.min(totalFrames - 1, _spritePreviewFrameIdx));
      const dirMap = getSpritePreviewDirectionMapping(_spritePreviewDirection32, sh.rows);
      const rangeEl = document.getElementById('sprite-preview-dir-range');
      if (rangeEl) rangeEl.value = String(dirMap.direction32);
      const playBtn = document.getElementById('sprite-preview-play');
      if (playBtn) playBtn.textContent = _spritePreviewPlaying ? '⏸' : '▶';
      const badgeHtml = isTestFixture
        ? ' <span style="color:#ffd060;">[⚠ 测试夹具 (非原版 .grp)]</span>'
        : ' <span style="color:#9ad2ff;">[' + escapeHtml(provenanceStatus) + ']</span>';
      const maskLabel = sh.maskImg ? '含队色遮罩' : '无遮罩';
      const loopLabel = _spritePreviewLoopMode === 'once' ? '单次定格' : '循环';
      info.innerHTML = '<b>' + escapeHtml(unitKey) + '[' + escapeHtml(st) + ']</b>' + badgeHtml
        + ' · 帧 ' + (frameIdx + 1) + '/' + escapeHtml(String(totalFrames)) + ' (' + loopLabel + ')'
        + ' · ' + escapeHtml(String(sh.rows)) + '行 · ' + escapeHtml(String(sh.fw)) + '×' + escapeHtml(String(sh.fh)) + 'px'
        + ' · fps=' + escapeHtml(String(fps)) + ' (' + _spritePreviewIntervalMs + 'ms)'
        + ' · 锚点(' + escapeHtml(String(ox)) + ',' + escapeHtml(String(oy)) + ') · ' + maskLabel
        + '<br>方向 ' + (dirMap.direction32 + 1) + '/32 (' + escapeHtml(dirMap.compassLabel) + ' · ' + dirMap.angleDeg + '°) → 图集第 ' + (dirMap.rowIdx + 1) + '/' + escapeHtml(String(sh.rows)) + ' 行 · ' + (dirMap.mirrored ? '水平镜像' : '原向')
        + '<br><span style="color:#78d8ff;">已载入态：' + escapeHtml(states.join(', ')) + '</span>';
      ctxP.save();
      if (dirMap.mirrored) { ctxP.translate(cvs.width, 0); ctxP.scale(-1, 1); }
      ctxP.drawImage(sh.img, frameIdx * sh.fw, dirMap.rowIdx * sh.fh, sh.fw, sh.fh, dx, dy, dw, dh);
      if (sh.maskImg && typeof getTeamColorMaskCanvas === 'function') {
        const tcColor = (typeof TEAM_COLORS !== 'undefined' && TEAM_COLORS[_spritePreviewTeamIdx]) ? TEAM_COLORS[_spritePreviewTeamIdx] : '#e83030';
        const tcCvs = getTeamColorMaskCanvas(sh.maskImg, frameIdx * sh.fw, dirMap.rowIdx * sh.fh, sh.fw, sh.fh, tcColor);
        if (tcCvs) ctxP.drawImage(tcCvs, 0, 0, sh.fw, sh.fh, dx, dy, dw, dh);
      }
      ctxP.restore();
    };
    const tickFrame = () => {
      if (!_spritePreviewPlaying) return;
      if (_spritePreviewLoopMode === 'once') {
        if (_spritePreviewFrameIdx < totalFrames - 1) _spritePreviewFrameIdx++;
      } else {
        _spritePreviewFrameIdx = (_spritePreviewFrameIdx + 1) % totalFrames;
      }
      renderCurrentFrame();
    };
    _spritePreviewDrawFrame = renderCurrentFrame;
    renderCurrentFrame();
    _spritePreviewTimer = setInterval(tickFrame, _spritePreviewIntervalMs);
    return getSpritePreviewState();
  }
  function setSpritePreviewDirection(dir32) {
    _spritePreviewDirection32 = ((Math.round(Number(dir32) || 0) % 32) + 32) % 32;
    if (_spritePreviewDrawFrame) _spritePreviewDrawFrame();
    return getSpritePreviewState();
  }
  function changeSpritePreviewDirection(delta) {
    return setSpritePreviewDirection(_spritePreviewDirection32 + (Number(delta) || 0));
  }
  function stepSpritePreviewFrame(delta = 1) {
    const st = getSpritePreviewState();
    if (!st) return false;
    const total = Math.max(1, st.frames);
    const step = Number(delta) || 1;
    if (_spritePreviewLoopMode === 'once') {
      _spritePreviewFrameIdx = Math.max(0, Math.min(total - 1, _spritePreviewFrameIdx + step));
    } else {
      _spritePreviewFrameIdx = ((_spritePreviewFrameIdx + step) % total + total) % total;
    }
    if (_spritePreviewDrawFrame) _spritePreviewDrawFrame();
    return getSpritePreviewState();
  }
  function toggleSpritePreviewPlay() {
    if (!_spritePreviewUnit) return false;
    _spritePreviewPlaying = !_spritePreviewPlaying;
    if (_spritePreviewPlaying && _spritePreviewLoopMode === 'once') {
      const st = getSpritePreviewState();
      if (st && _spritePreviewFrameIdx >= st.frames - 1) _spritePreviewFrameIdx = 0;
    }
    if (_spritePreviewDrawFrame) _spritePreviewDrawFrame();
    return getSpritePreviewState();
  }
  function cycleSpritePreviewState(delta = 1) {
    if (!_spritePreviewUnit || !ART_SHEET[_spritePreviewUnit]) return false;
    const bundle = ART_SHEET[_spritePreviewUnit];
    const states = Object.keys(bundle).filter(k => bundle[k] && bundle[k].img);
    if (states.length === 0) return false;
    const idx = Math.max(0, states.indexOf(_spritePreviewState));
    const nextState = states[(idx + delta + states.length) % states.length];
    return previewLoadedSprite(_spritePreviewUnit, nextState, { preserveDirection: true, playing: _spritePreviewPlaying });
  }
  document.getElementById('sprite-preview-dir-prev')?.addEventListener('click', () => {
    SFX.click(); changeSpritePreviewDirection(-1);
  });
  document.getElementById('sprite-preview-dir-next')?.addEventListener('click', () => {
    SFX.click(); changeSpritePreviewDirection(1);
  });
  document.getElementById('sprite-preview-dir-range')?.addEventListener('input', ev => {
    setSpritePreviewDirection(Number(ev.target.value));
  });
  document.getElementById('sprite-preview-play')?.addEventListener('click', () => {
    SFX.click(); toggleSpritePreviewPlay();
  });
  document.getElementById('sprite-preview-frame-next')?.addEventListener('click', () => {
    SFX.click();
    if (_spritePreviewPlaying) toggleSpritePreviewPlay();
    stepSpritePreviewFrame(1);
  });
  document.getElementById('sprite-preview-state-next')?.addEventListener('click', () => {
    SFX.click(); cycleSpritePreviewState(1);
  });
  function buildLocalAssetsManifestTemplate() {
    return {
      schemaVersion: 'starcraft-web-local-assets-v1',
      version: 'local-355',
      sourceUrl: '',
      rightsHolder: 'Blizzard Entertainment (local user-owned copy only; unverified by default)',
      license: 'unverified_local',
      note: '仅用于映射用户本机合法提取的正版 StarCraft / Remastered 文件，严禁随项目分发版权资产。',
      audio: {
        slots: {
          bgm_terran: 'terran1.mp3',
          bgm_protoss: 'protoss1.mp3',
          bgm_zerg: 'zerg1.mp3',
          voice_marine_what: 'tmaWht00.wav',
          voice_marine_yes: 'tmaYes00.wav',
          voice_marine_ready: 'tmaRdy00.wav',
          rifle: 'tmaFir00.wav'
        }
      },
      sprites: [
        { unit: 'marine', state: 'idle', file: 'marine_idle.png', frames: 2, directions: 17, fps: 8, scale: 1.0, offsetX: 0, offsetY: 0 },
        { unit: 'marine', state: 'walk', file: 'marine_walk_17dir.png', frames: 8, directions: 17, fps: 14, scale: 1.0, offsetX: 0, offsetY: 0 },
        { unit: 'marine', state: 'walk', file: 'marine_walk_mask_17dir.png', frames: 8, directions: 17, fps: 14, scale: 1.0, offsetX: 0, offsetY: 0, isMask: true },
        { unit: 'marine', state: 'attack', file: 'marine_attack.png', frames: 4, directions: 17, fps: 16, scale: 1.0, offsetX: 0, offsetY: 0 },
        { unit: 'marine', state: 'death', file: 'marine_death.png', frames: 6, directions: 17, fps: 12, scale: 1.0, offsetX: 0, offsetY: 0 },
        { unit: 'cc', state: 'idle', file: 'command_center_idle.png', frames: 2, directions: 1, fps: 6, scale: 1.0, offsetX: 0, offsetY: 0 },
        { unit: 'vfx_missile', state: 'default', file: 'vfx_missile.png', frames: 4, directions: 1, fps: 16, scale: 1.0, offsetX: 0, offsetY: 0 }
      ]
    };
  }
  document.getElementById('btn-assets-export-manifest')?.addEventListener('click', () => {
    SFX.click();
    const tpl = buildLocalAssetsManifestTemplate();
    try {
      const blob = new Blob([JSON.stringify(tpl, null, 2)], { type: 'application/json' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u; a.download = 'starcraft_assets_manifest_template_local355.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => { try { URL.revokeObjectURL(u); } catch (_) {} }, 1500);
      addAlert('📄 已导出 manifest.json 模板（含锚点/缩放/帧率字段）', 'ok');
    } catch (_) { addAlert('⚠ 当前环境不支持导出下载', 'warn'); }
  });
  document.getElementById('assets-sprite-list')?.addEventListener('click', ev => {
    const btn = ev.target.closest ? ev.target.closest('[data-prev-sprite]') : null;
    if (btn) { SFX.click(); previewLoadedSprite(btn.dataset.prevSprite); }
  });
  document.getElementById('assets-sprite-list')?.addEventListener('change', ev => {
    const inp = ev.target;
    const key = inp && inp.dataset ? inp.dataset.loadSprite : null;
    const file = inp && inp.files ? inp.files[0] : null;
    if (key && file) {
      const m = matchOriginalSpriteSlot(file.name);
      loadLocalSpriteFile(key, file, m ? m.state : 'default');
    }
  });
  document.getElementById('btn-assets-clear')?.addEventListener('click', () => {
    SFX.clearLocalAssets(); clearLocalSprites(); LOCAL_ASSET_DB.clear(); SFX.click(); renderAssetsModal(); renderSpriteAssetList(); renderAssetAuditPanel();
    addAlert('🎛 已恢复全部程序化默认音频与单位精灵', 'info');
  });
  document.getElementById('assets-slot-list')?.addEventListener('click', ev => {
    const btn = ev.target.closest ? ev.target.closest('[data-prev-slot]') : null;
    if (!btn) return;
    const slot = LOCAL_AUDIO_SLOTS.find(x => x.key === btn.dataset.prevSlot);
    if (slot) slot.preview();
  });
  document.getElementById('assets-slot-list')?.addEventListener('change', async ev => {
    const inp = ev.target;
    const key = inp && inp.dataset ? inp.dataset.loadSlot : null;
    const file = inp && inp.files ? inp.files[0] : null;
    if (!key || !file) return;
    try {
      const ok = await SFX.loadLocalAudioFile(key, file);
      if (ok) {
        if (LOCAL_ASSET_DB.enabled) LOCAL_ASSET_DB.put({ id: `audio::${key}::${file.name || 'local'}`, kind: 'audio', slot: key, filename: file.name || 'local_audio', sourceType: 'user_local_file', blob: file });
        renderAssetsModal(); renderAssetAuditPanel(); addAlert(`🎵 已在本地加载 ${key}: ${file.name}`, 'ok');
      }
    } catch (_) { addAlert(`⚠ 本地音频解码失败: ${file.name}`, 'warn'); }
  });
  document.getElementById('btn-menu-help')?.addEventListener('click', () => openHelpModal('hotkeys'));
  function openObjectivesModal() {
    SFX.unlock(); SFX.click();
    if (G.running) G.paused = true;
    ['modal-start', 'modal-menu', 'modal-end', 'modal-help', 'modal-log', 'modal-assets'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
    const pb = document.getElementById('pause-banner'); if (pb) pb.style.display = 'none';
    const subEl = document.getElementById('obj-sub');
    const adj = G.race === 'protoss' ? 'JUDICATOR // 裁决官圣殿谕令' : G.race === 'zerg' ? 'OVERMIND // 主宰意志指令' : 'ADJUTANT // 副官作战简报';
    if (subEl) subEl.textContent = adj;

    const pBld = G.entities.filter(e => e.team === TEAM_PLAYER && e.def.isBuilding && e.hp > 0).length;
    const eBld = G.entities.filter(e => e.team === TEAM_ENEMY && e.def.isBuilding && e.hp > 0).length;
    const pArmy = G.entities.filter(e => e.team === TEAM_PLAYER && !e.def.isBuilding && !e.def.worker && e.hp > 0).length;
    const pWorkers = G.entities.filter(e => e.team === TEAM_PLAYER && e.def.worker && e.hp > 0).length;
    const mins = Math.floor(G.time / 60).toString().padStart(2, '0');
    const secs = Math.floor(G.time % 60).toString().padStart(2, '0');

    let items = [];
    if (G.scenario === 'practice') {
      items = [
        { done: pWorkers >= 6, text: `扩展采矿经济：训练农民至 6 名以上（当前 ${pWorkers} 名 · 矿 ${Math.floor(G.minerals)} / 气 ${Math.floor(G.gas)}）` },
        { done: (G.upgrades.atk + G.upgrades.arm) >= 1, text: `科技攻防演练：在产兵/科技建筑研发至少 1 级攻防（当前 攻Lv.${G.upgrades.atk} / 防Lv.${G.upgrades.arm}）` },
        { done: G.supplyUsed >= 10, text: `部队与编队测试：扩充人口至 10+ 并演练编队/微操（当前人口 ${G.supplyUsed}/${G.supplyMax} · 战斗部队 ${pArmy}）` }
      ];
    } else if (G.scenario === 'marsara') {
      const rem = Math.max(0, Math.ceil((G.surviveGoal || 180) - G.time));
      items = [
        { done: rem <= 0, text: `主线：坚守玛萨拉防线直到救援舰队抵达（剩余 ${rem} 秒）` },
        { done: false, text: `主线：保持至少 1 栋我方基地建筑存活（当前我方建筑 ${pBld} 栋）` }
      ];
    } else if (G.scenario === 'nukeops') {
      items = [
        { done: eBld === 0, text: `主线：引导幽灵特工核打击并摧毁敌方核心基地（敌方剩余建筑 ${eBld} 栋）` },
        { done: false, text: `主线：保持我方指挥枢纽与核弹发射井完整（我方建筑 ${pBld} 栋）` }
      ];
    } else if (G.scenario === 'aiur') {
      items = [
        { done: eBld === 0, text: `主线：净化艾尔圣地上的异虫巢穴（敌方剩余建筑 ${eBld} 栋）` },
        { done: (G.upgrades.atk + G.upgrades.arm) >= 1, text: `支线：强化星灵圣堂攻防科技（当前 攻Lv.${G.upgrades.atk} / 防Lv.${G.upgrades.arm}）` }
      ];
    } else if (G.scenario === 'char') {
      items = [
        { done: eBld === 0, text: `主线：率领查尔虫群淹没敌方据点（敌方剩余建筑 ${eBld} 栋）` },
        { done: pArmy >= 12, text: `支线：集结 12+ 虫群战斗单位发起总攻（当前战斗部队 ${pArmy}）` }
      ];
    } else {
      items = [
        { done: eBld === 0, text: `主线：彻底摧毁敌方全部建筑（当前敌方剩余建筑 ${eBld} 栋）` },
        { done: false, text: `主线：保卫我方基地与生产体系（当前我方建筑 ${pBld} 栋 · 战斗部队 ${pArmy}）` },
        { done: (G.upgrades.atk + G.upgrades.arm) >= 2, text: `支线：提升全军攻防科技至 Lv.2+（当前 攻Lv.${G.upgrades.atk} / 防Lv.${G.upgrades.arm}）` }
      ];
    }
    const listEl = document.getElementById('obj-list');
    if (listEl) {
      listEl.innerHTML = items.map(it => `<div class="obj-item${it.done ? ' done' : ''}"><span class="obj-tag" style="color:${it.done ? '#78ff98' : '#ffe050'};">${it.done ? '[✓ 已达成]' : '[● 进行中]'}</span>${it.text}</div>`).join('');
    }
    const stEl = document.getElementById('obj-status-bar');
    if (stEl) {
      const scenMap = { practice: '自由训练 (Practice)', skirmish: '遭遇战 (Skirmish)', marsara: '玛萨拉防线', nukeops: '核爆突袭', aiur: '艾尔之怒', char: '查尔虫群' };
      stEl.textContent = `模式: ${scenMap[G.scenario] || G.scenario} · 耗时: ${mins}:${secs} · 人口 ${G.supplyUsed}/${G.supplyMax} · 攻Lv.${G.upgrades.atk}/防Lv.${G.upgrades.arm} · 消灭 ${G.stats.killed}`;
    }
    document.getElementById('modal-objectives').style.display = 'block';
    document.getElementById('overlay-screen').classList.remove('hidden');
    const cBtn = document.getElementById('btn-obj-close');
    if (cBtn && typeof cBtn.focus === 'function') cBtn.focus();
  }
  function closeObjectivesModal() {
    SFX.unlock(); SFX.click();
    const mo = document.getElementById('modal-objectives');
    if (mo) mo.style.display = 'none';
    if (G.running) { G.paused = false; document.getElementById('overlay-screen').classList.add('hidden'); }
    else { document.getElementById('modal-start').style.display = 'block'; }
  }
  document.getElementById('btn-menu-obj')?.addEventListener('click', openObjectivesModal);
  document.getElementById('btn-obj-close')?.addEventListener('click', closeObjectivesModal);
  let _logFilter = 'all';
  function renderMessageLog() {
    const listEl = document.getElementById('log-list');
    const subEl = document.getElementById('log-sub');
    const hist = G.alertHistory || [];
    const errs = G.runtimeErrors || [];
    const cErrCnt = G.gameConsoleErrors || 0;
    if (subEl) subEl.textContent = `战局通讯与事件历史 (F11) · 共 ${hist.length} 条记录 · 游戏异常: ${errs.length} · 游戏Console错: ${cErrCnt}`;
    if (!listEl) return;
    if (_logFilter === 'err') {
      if (errs.length === 0) { listEl.innerHTML = '<div class="log-row" style="color:#78d898;">✅ 本局暂无游戏脚本异常</div>'; return; }
      listEl.innerHTML = errs.slice().reverse().map(er => `<div class="log-row danger"><span class="log-ts">[ERR]</span>${String(er)}</div>`).join('');
      return;
    }
    const filtered = hist.filter(item => {
      if (_logFilter === 'warn') return item.type === 'warn' || item.type === 'danger';
      if (_logFilter === 'radio') return String(item.msg || '').includes('[通讯]');
      return true;
    });
    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="log-row" style="color:#789888;">当前筛选条件下暂无战局消息记录</div>';
      return;
    }
    listEl.innerHTML = filtered.slice().reverse().map(item => {
      const m = Math.floor(item.t / 60).toString().padStart(2, '0');
      const s = Math.floor(item.t % 60).toString().padStart(2, '0');
      const cls = item.type === 'danger' ? ' danger' : item.type === 'warn' ? ' warn' : '';
      return `<div class="log-row${cls}"><span class="log-ts">[${m}:${s}]</span>${item.msg}</div>`;
    }).join('');
  }
  document.getElementById('log-filters')?.addEventListener('click', ev => {
    const btn = ev.target.closest ? ev.target.closest('[data-lflt]') : null;
    if (!btn) return;
    _logFilter = btn.dataset.lflt || 'all';
    document.querySelectorAll('#log-filters [data-lflt]').forEach(b => b.classList.toggle('active', b.dataset.lflt === _logFilter));
    SFX.click(); renderMessageLog();
  });
  function openMessageLogModal() {
    SFX.unlock(); SFX.click();
    if (G.running) G.paused = true;
    ['modal-start', 'modal-menu', 'modal-end', 'modal-help', 'modal-objectives', 'modal-assets'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
    const pb = document.getElementById('pause-banner'); if (pb) pb.style.display = 'none';
    renderMessageLog();
    const ml = document.getElementById('modal-log');
    if (ml) ml.style.display = 'block';
    document.getElementById('overlay-screen').classList.remove('hidden');
    const cBtn = document.getElementById('btn-log-close');
    if (cBtn && typeof cBtn.focus === 'function') cBtn.focus();
  }
  function closeMessageLogModal() {
    SFX.unlock(); SFX.click();
    const ml = document.getElementById('modal-log');
    if (ml) ml.style.display = 'none';
    if (G.running) { G.paused = false; document.getElementById('overlay-screen').classList.add('hidden'); }
    else { document.getElementById('modal-start').style.display = 'block'; }
  }
  document.getElementById('btn-menu-log')?.addEventListener('click', openMessageLogModal);
  document.getElementById('btn-log-close')?.addEventListener('click', closeMessageLogModal);
  document.getElementById('btn-log-clear')?.addEventListener('click', () => { G.alertHistory = []; SFX.click(); renderMessageLog(); });
  document.getElementById('btn-help-close').addEventListener('click', () => {
    SFX.unlock(); SFX.click();
    document.getElementById('modal-help').style.display = 'none';
    if (G.running) { G.paused = false; document.getElementById('overlay-screen').classList.add('hidden'); }
    else { document.getElementById('modal-start').style.display = 'block'; }
  });
  function toggleLightPause(forceState) {
    if (!G.running) return;
    const mh = document.getElementById('modal-help');
    const mm = document.getElementById('modal-menu');
    const mo = document.getElementById('modal-objectives'); const ml = document.getElementById('modal-log'); const ma = document.getElementById('modal-assets'); if ((mh && mh.style.display === 'block') || (mm && mm.style.display === 'block') || (mo && mo.style.display === 'block') || (ml && ml.style.display === 'block') || (ma && ma.style.display === 'block')) return;
    const next = (typeof forceState === 'boolean') ? forceState : !G.paused;
    G.paused = next;
    const pb = document.getElementById('pause-banner');
    if (pb) pb.style.display = next ? 'block' : 'none';
    SFX.unlock(); SFX.click();
    addAlert(next ? '⏸ 战局已暂停 (Ctrl+P / Pause 恢复)' : '▶ 战局已恢复', 'info');
  }
  document.getElementById('pause-banner')?.addEventListener('click', ev => { ev.stopPropagation(); toggleLightPause(false); });
  window.addEventListener('keydown', ev => {
    if (G.running && !G.paused && document.activeElement !== cheatInput && (ev.ctrlKey || ev.metaKey) && ev.code === 'KeyH') {
      ev.preventDefault(); ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      const army = G.entities.filter(u => u.team === TEAM_PLAYER && !u.def.isBuilding && !u.def.worker && u.hp > 0);
      if (army.length === 0) { SFX.error(); addAlert('当前没有可固守的战斗部队', 'warn'); return; }
      army.forEach(u => { u.state = 'hold'; u.targetId = null; u.waypoints = []; });
      G.selectedResId = null;
      G.selectedIds = new Set(army.slice(0, 12).map(u => u.id));
      SFX.unlock(); SFX.order(); recordAction();
      addAlert(`⚓ 全军已进入原地固守状态 (Ctrl+H · ${army.length} 个单位)`, 'info');
      refreshHud();
      return;
    }
    if (G.running && document.activeElement !== cheatInput && (ev.code === 'F6' || ev.code === 'F7')) {
      ev.preventDefault(); ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      SFX.unlock();
      if (ev.code === 'F6') saveMatchState();
      else loadMatchState();
      return;
    }
    if (ev.code !== 'Escape') return;
    const ml = document.getElementById('modal-log');
    if (ml && ml.style.display === 'block') {
      ev.preventDefault(); ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      closeMessageLogModal();
      return;
    }
    const mo = document.getElementById('modal-objectives');
    const mh = document.getElementById('modal-help');
    const mm = document.getElementById('modal-menu');
    if (mo && mo.style.display === 'block') {
      ev.preventDefault(); ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      closeObjectivesModal();
      return;
    }
    if (mh && mh.style.display === 'block') {
      ev.preventDefault(); ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      mh.style.display = 'none';
      if (G.running) { G.paused = false; document.getElementById('overlay-screen').classList.add('hidden'); }
      else { document.getElementById('modal-start').style.display = 'block'; }
      SFX.click();
      return;
    }
    if (G.paused && mm && mm.style.display === 'block') {
      ev.preventDefault(); ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      closeGameMenu();
      return;
    }
    if (G.running && document.activeElement !== cheatInput) {
      const selList = [...G.selectedIds].map(getEntity).filter(Boolean);
      const p0 = selList[0];
      if (p0 && p0.team === TEAM_PLAYER && p0.def.isBuilding) {
        if (p0.underConstruction) {
          const cancelCmd = getCommandsForSelection(selList).find(c => c && c.key === 'Escape');
          if (cancelCmd) {
            ev.preventDefault(); ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
            cancelCmd.fn();
            return;
          }
        }
        if (!p0.underConstruction && p0.queue && p0.queue.length > 0) {
          ev.preventDefault(); ev.stopPropagation();
          if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
          cancelQueueItem(p0, p0.queue.length - 1);
          return;
        }
        if (!p0.underConstruction && G.activeResearch && G.activeResearch.bldId === p0.id) {
          ev.preventDefault(); ev.stopPropagation();
          if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
          cancelActiveResearch();
          return;
        }
      }
      if (G.cmdMode !== 'normal' || G.buildSubMenu) {
        ev.preventDefault(); ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
        cancelModes();
        return;
      }
      if (G.paused) {
        ev.preventDefault(); ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      }
    }
  }, true);
  const supWrap = document.getElementById('res-supply') && document.getElementById('res-supply').parentElement;
  if (supWrap) {
    supWrap.style.cursor = 'pointer';
    supWrap.title = '人口补给 (点击快速选中农民/主巢补充人口)';
    supWrap.addEventListener('click', () => {
      if (!G.running) return;
      SFX.unlock();
      const target = G.race === 'zerg'
        ? G.entities.find(u => u.team === TEAM_PLAYER && u.type === 'hatchery' && !u.underConstruction)
        : (G.entities.find(u => u.team === TEAM_PLAYER && u.def.worker && u.state === 'idle') || G.entities.find(u => u.team === TEAM_PLAYER && u.def.worker));
      if (target) { G.selectedIds = new Set([target.id]); centerCameraOn(target.x, target.y); SFX.click(); refreshHud(); }
    });
  }
  document.getElementById('portrait-panel').style.cursor = 'pointer';
  document.getElementById('portrait-panel').title = '点击定位当前选中单位';
  document.getElementById('portrait-panel').addEventListener('click', () => {
    if (G.selectedIds.size > 0) {
      const e = getEntity([...G.selectedIds][0]);
      if (e) { centerCameraOn(e.x, e.y); G.portraitTalk = 1.1; playRadioQuote(e); SFX.click(); }
    }
  });
  document.getElementById('btn-sc-menu').addEventListener('click', () => { SFX.unlock(); openGameMenu(); });
  document.getElementById('btn-menu-resume').addEventListener('click', () => { SFX.unlock(); SFX.click(); recordAction(); closeGameMenu(); });
  function formatSaveSummary(s) {
    const rMap = { terran: 'Terran', protoss: 'Protoss', zerg: 'Zerg' };
    const m = Math.floor((s.time || 0) / 60).toString().padStart(2, '0');
    const sec = Math.floor((s.time || 0) % 60).toString().padStart(2, '0');
    return `${rMap[s.race] || s.race} ${m}:${sec} · ${Math.floor(s.minerals || 0)}矿/${Math.floor(s.gas || 0)}气`;
  }
  function refreshSaveSlotLabel() {
    const btn = document.getElementById('btn-menu-load');
    if (!btn) return;
    try {
      const raw = localStorage.getItem('sc1_web_quicksave');
      if (!raw) { btn.textContent = '读取上次存档 (F7 LOAD · 暂无存档)'; return; }
      const s = JSON.parse(raw);
      btn.textContent = `读取上次存档 (F7 · ${formatSaveSummary(s)})`;
    } catch (_) { btn.textContent = '读取上次存档 (F7 LOAD)'; }
  }
  function saveMatchState() {
    try {
      const snap = {
        race: G.race, aiRace: G.aiRace, mapId: G.mapId, scenario: G.scenario, difficulty: G.difficulty,
        time: G.time, minerals: G.minerals, gas: G.gas,
        upgrades: { ...G.upgrades }, activeResearch: G.activeResearch ? { ...G.activeResearch } : null,
        camBookmarks: G.camBookmarks ? JSON.parse(JSON.stringify(G.camBookmarks)) : {},
        controlGroups: G.controlGroups ? JSON.parse(JSON.stringify(G.controlGroups)) : {},
        selectedIds: [...G.selectedIds],
        surv: G.surviveGoal, stats: { ...G.stats }, ai: { ...G.ai }, cheats: { ...G.cheats }, scanCd: G.scanCd || 0, nukeCd: G.nukeCd || 0, macroCd: G.macroCd || 0, chronoTimer: G.chronoTimer || 0, camX: G.camX, camY: G.camY,
        entities: G.entities.map(e => ({
          id: e.id, type: e.type, team: e.team, x: e.x, y: e.y, hp: e.hp, shield: e.shield, mp: e.mp,
          angle: e.angle, state: e.state, tx: e.tx, ty: e.ty, kills: e.kills, sieged: e.sieged,
          lifted: e.lifted, burrowed: e.burrowed, underConstruction: e.underConstruction, buildProgress: e.buildProgress,
          rallyX: e.rallyX, rallyY: e.rallyY, rallyResId: e.rallyResId || null, minesLeft: e.minesLeft,
          resId: e.resId || null, cargoType: e.cargoType || null, cargoAmt: e.cargoAmt || 0,
          queue: Array.isArray(e.queue) ? [...e.queue] : [], prodProgress: e.prodProgress || 0,
          eggs: Array.isArray(e.eggs) ? e.eggs.map(eg => ({ ...eg })) : undefined, larvaCount: e.larvaCount,
          interceptors: e.interceptors, halted: !!e.halted,
          addon: e.addon || null, addonBuilding: e.addonBuilding || null, addonProgress: e.addonProgress || 0,
          nukeReady: !!e.nukeReady, nukeArming: !!e.nukeArming, nukeProgress: e.nukeProgress || 0,
          matrixTimer: e.matrixTimer || 0, matrixHp: e.matrixHp, stasisTimer: e.stasisTimer || 0,
          irradiateTimer: e.irradiateTimer || 0, lockdownTimer: e.lockdownTimer || 0,
          ensnareTimer: e.ensnareTimer || 0, stimTimer: e.stimTimer || 0, cloakTimer: e.cloakTimer || 0,
          isFly: !!e.isFly, blinded: !!e.blinded, parasited: !!e.parasited,
          isHallucination: !!e.isHallucination, timedLife: e.timedLife || 0,
          landTarget: e.landTarget ? { x: e.landTarget.x, y: e.landTarget.y } : null,
          cargo: Array.isArray(e.cargo) && e.cargo.length ? e.cargo.map(c => ({ id: c.id, type: c.type, team: c.team, hp: c.hp, shield: c.shield, mp: c.mp, kills: c.kills || 0 })) : []
        })),
        mines: G.mines.map(m => ({ x: m.x, y: m.y, team: m.team, triggered: !!m.triggered, targetId: m.targetId || null })),
        storms: G.storms.map(st => ({ x: st.x, y: st.y, t: st.t, maxT: st.maxT, team: st.team ?? TEAM_PLAYER })),
        plagues: G.plagues.map(pl => ({ x: pl.x, y: pl.y, t: pl.t, maxT: pl.maxT, r: pl.r, team: pl.team ?? TEAM_PLAYER })),
        swarms: G.swarms.map(sw => ({ x: sw.x, y: sw.y, t: sw.t, maxT: sw.maxT, r: sw.r, team: sw.team ?? TEAM_PLAYER })),
        dwebs: G.dwebs.map(dw => ({ x: dw.x, y: dw.y, t: dw.t, maxT: dw.maxT, r: dw.r, team: dw.team ?? TEAM_PLAYER })),
        resources: G.resources.map(r => ({ id: r.id, kind: r.kind, x: r.x, y: r.y, amount: r.amount, maxAmount: r.maxAmount, refineryId: r.refineryId }))
      };
      localStorage.setItem('sc1_web_quicksave', JSON.stringify(snap));
      refreshSaveSlotLabel();
      SFX.ready(); addAlert(`💾 战局已保存：${formatSaveSummary(snap)} (按 F7 读档)`, 'info');
    } catch (_) { SFX.error(); addAlert('存档失败（浏览器存储不可用）', 'warn'); }
  }
  function loadMatchState() {
    try {
      const raw = localStorage.getItem('sc1_web_quicksave');
      if (!raw) { SFX.error(); addAlert('未找到战局存档！请先按 F6 保存', 'warn'); return; }
      const s = JSON.parse(raw);
      G.race = s.race; G.aiRace = s.aiRace; G.mapId = s.mapId; G.scenario = s.scenario; G.difficulty = s.difficulty;
      document.body.dataset.race = G.race || 'terran';
      G.time = s.time; G.minerals = s.minerals; G.gas = s.gas;
      G.upgrades = s.upgrades ? { ...s.upgrades } : { atk: 0, arm: 0 };
      G.activeResearch = s.activeResearch ? { ...s.activeResearch } : null;
      G.camBookmarks = s.camBookmarks ? JSON.parse(JSON.stringify(s.camBookmarks)) : {};
      G.controlGroups = s.controlGroups ? JSON.parse(JSON.stringify(s.controlGroups)) : { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [] };
      G.surviveGoal = s.surv || 0;
      G.stats = s.stats ? { ...s.stats } : { trained: 0, lost: 0, killed: 0, mined: 0, gasMined: 0, built: 0, razed: 0, structLost: 0 };
      G.ai = s.ai ? { ...s.ai } : G.ai;
      G.camX = s.camX; G.camY = s.camY; G.followId = null; G.selectedResId = null;
      G.cmdMode = 'normal'; G.buildSubMenu = false; G.pendingBuild = null;
      if (s.cheats) G.cheats = { ...G.cheats, ...s.cheats };
      G.scanCd = s.scanCd || 0; G.nukeCd = s.nukeCd || 0; G.macroCd = s.macroCd || 0; G.chronoTimer = s.chronoTimer || 0;
      if (G.fog && G.fog.fill) G.fog.fill(0);
      ['modal-start', 'modal-menu', 'modal-end', 'modal-help', 'modal-objectives', 'modal-log', 'modal-assets'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
      G.entities = []; G.resources = []; G.projectiles = []; G.particles = []; G.deathAnims = []; G.nukes = []; G.scans = []; G.selectedIds.clear();
      G.mines = Array.isArray(s.mines) ? s.mines.map(m => ({ ...m })) : [];
      G.storms = Array.isArray(s.storms) ? s.storms.map(st => ({ ...st })) : [];
      G.plagues = Array.isArray(s.plagues) ? s.plagues.map(pl => ({ ...pl })) : [];
      G.swarms = Array.isArray(s.swarms) ? s.swarms.map(sw => ({ ...sw })) : [];
      G.dwebs = Array.isArray(s.dwebs) ? s.dwebs.map(dw => ({ ...dw })) : [];
      for (const r of s.resources) { const nr = spawnResource(r.kind, r.x, r.y, r.amount); nr.id = r.id; if (r.maxAmount) nr.maxAmount = r.maxAmount; nr.refineryId = r.refineryId; }
      for (const e of s.entities) {
        const savedCargo = Array.isArray(e.cargo) ? e.cargo : [];
        const ne = spawnEntity(e.type, e.x, e.y, e.team, e.underConstruction);
        Object.assign(ne, e);
        ne.cargo = savedCargo.map(c => {
          const def = DEFS[c.type];
          return def ? Object.assign({ id: c.id || G.nextId++, type: c.type, def, team: c.team ?? ne.team, x: ne.x, y: ne.y, hp: c.hp ?? def.maxHp, maxHp: def.maxHp, shield: c.shield ?? (def.maxShield || 0), maxShield: def.maxShield || 0, mp: c.mp ?? 0, maxMp: def.maxMp || 0, kills: c.kills || 0, state: 'idle', waypoints: [], cargo: [] }) : null;
        }).filter(Boolean);
      }
      if (Array.isArray(s.selectedIds)) {
        for (const sid of s.selectedIds) if (getEntity(sid)) G.selectedIds.add(sid);
      }
      const cargoIds = G.entities.flatMap(e => (e.cargo || []).map(c => c.id || 0));
      G.nextId = Math.max(100, ...G.entities.map(e => e.id), ...cargoIds, ...G.resources.map(r => r.id)) + 1;
      buildTerrain(); renderConsoleChassis(); syncCamBookmarkBtns(); updateSupply(); updateFog(); refreshHud(); updateTopHud(); refreshSaveSlotLabel();
      closeGameMenu(); G.running = true; SFX.ready(); SFX.startBgm();
      addAlert(`📂 已读取存档：${formatSaveSummary(s)}`, 'info');
    } catch (_) { SFX.error(); addAlert('读档失败！', 'warn'); }
  }
  document.getElementById('btn-menu-sandbox').addEventListener('click', () => {
    SFX.unlock(); SFX.click(); closeGameMenu();
    document.getElementById('sandbox-bar').classList.toggle('visible');
  });
  document.getElementById('btn-sb-clear').addEventListener('click', () => {
    SFX.explode();
    G.entities.forEach(e => { if (e.team === TEAM_ENEMY && !e.def.isBuilding && !e.def.worker) e.hp = 0; });
    addAlert('[沙盒] 已清空场上敌方战斗单位', 'info');
  });
  document.getElementById('btn-sb-close').addEventListener('click', () => {
    SFX.click(); document.getElementById('sandbox-bar').classList.remove('visible');
  });
  document.querySelectorAll('.sb-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      SFX.unlock();
      const [type, teamStr] = btn.dataset.sb.split(':');
      const team = Number(teamStr);
      const cx = clamp(G.camX + G.viewW / 2, 120, MAP_W - 120);
      const cy = clamp(G.camY + (G.mapViewportH || getMapViewportHeight()) / 2, 120, MAP_H - 120);
      const count = type === 'zergling' ? 4 : (type === 'hydralisk' && team === 1 ? 2 : 1);
      for (let i = 0; i < count; i++) {
        spawnEntity(type, cx + (Math.random()-0.5)*70, cy + (Math.random()-0.5)*70, team);
      }
      SFX.warp(); updateSupply(); refreshHud();
    });
  });
  document.getElementById('btn-menu-save').addEventListener('click', () => { SFX.unlock(); saveMatchState(); });
  document.getElementById('btn-menu-load').addEventListener('click', () => { SFX.unlock(); loadMatchState(); });
  document.getElementById('btn-menu-restart').addEventListener('click', () => { SFX.unlock(); SFX.ready(); closeGameMenu(); initMatch(G.difficulty); });
  document.getElementById('btn-menu-surrender').addEventListener('click', () => { SFX.unlock(); finishMatch(false); });
  document.getElementById('score-tabs')?.addEventListener('click', ev => {
    const btn = ev.target.closest ? ev.target.closest('.score-tab') : (ev.target.dataset && ev.target.dataset.tab ? ev.target : null);
    if (!btn || !btn.dataset || !btn.dataset.tab || !G._renderScoreTab) return;
    SFX.click(); G._renderScoreTab(btn.dataset.tab);
  });

  document.getElementById('btn-mini-terrain').addEventListener('click', () => {
    SFX.unlock(); G.miniShowTerrain = !G.miniShowTerrain;
    document.getElementById('btn-mini-terrain').classList.toggle('active', G.miniShowTerrain); SFX.click(); addAlert(G.miniShowTerrain ? '小地图：实景地形模式' : '小地图：职业高对比纯黑模式', 'info'); recordAction();
  });
  function toggleAllyColorMode() {
    SFX.unlock(); G.allyColorMode = !G.allyColorMode;
    const btn = document.getElementById('btn-mini-color');
    if (btn) { btn.classList.toggle('active', G.allyColorMode); btn.setAttribute('aria-pressed', G.allyColorMode ? 'true' : 'false'); btn.textContent = G.allyColorMode ? '友敌' : '配色'; }
    SFX.click(); recordAction();
    addAlert(G.allyColorMode ? '🎨 配色模式：友敌高对比 (己绿/敌红)' : '🎨 配色模式：标准阵营色', 'info');
  }
  document.getElementById('btn-mini-color')?.addEventListener('click', toggleAllyColorMode);
  document.getElementById('btn-mini-ally').addEventListener('click', () => {
    SFX.unlock(); centerCameraOn(G.ai.lastAlertX, G.ai.lastAlertY); SFX.click(); recordAction();
  });

  const SCEN_BRIEFS = {
    melee: '<b>1998《星际争霸：母巢之战》自由遭遇战 1v1</b><br>• <b>胜利条件：</b>发展经济、扩张分矿并摧毁敌方全部建筑。<br>• <b>全微操实装：</b>地堡驻军 <b>(L/U)</b>、航母截击机 <b>(I)</b>、水晶塔供能网格、运输机空投 <b>(L/U)</b>、幽灵核弹 <b>(N)</b>。',
    marsara: '<b>战役 I · 玛萨拉防线 (Mar Sara Holdout · 人族)</b><br>• <b>简报：</b>异虫大军正涌向西北坡道，你的前哨已部署地堡、防空塔与 2 台架设攻城坦克。<br>• <b>主要目标：</b>坚守防线 <b>03:00</b> 直到救援舰队抵达（或提前摧毁敌方全部建筑）。',
    nukeops: '<b>战役 II · 核爆突袭 (Ghost Ops · 人族)</b><br>• <b>简报：</b>帝国幽灵特工小队与战列巡洋舰已潜入敌后，资源 450/450 就绪。<br>• <b>主要目标：</b>运用隐身核弹 <b>(N)</b> 与大和炮 <b>(Y)</b> 摧毁敌方全部建筑。',
    aiur: '<b>战役 III · 艾尔之怒 (Fury of Aiur · 星灵)</b><br>• <b>简报：</b>执行官，黄金舰队与圣堂武士已在艾尔集结完毕。<br>• <b>主要目标：</b>结合灵能风暴 <b>(T)</b> 与航母截击机 <b>(I)</b> 摧毁敌方全部建筑。',
    char: '<b>战役 IV · 虫群崛起 (Swarm of Char · 异虫)</b><br>• <b>简报：</b>主宰指令：让潜伏者地刺与飞龙群踏平查尔星球的人族/星灵前哨。<br>• <b>主要目标：</b>突破敌方防线并摧毁敌方全部建筑。'
  };
  document.querySelectorAll('.scen-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const sb = document.getElementById('start-briefing');
      if (sb && SCEN_BRIEFS[btn.dataset.scen]) sb.innerHTML = SCEN_BRIEFS[btn.dataset.scen];
      document.querySelectorAll('.scen-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected'); G.scenario = btn.dataset.scen; SFX.unlock(); SFX.click();
      if (G.scenario === 'marsara' || G.scenario === 'nukeops') { G.race = 'terran'; G.aiRace = 'zerg'; }
      else if (G.scenario === 'aiur') { G.race = 'protoss'; G.aiRace = 'terran'; }
      else if (G.scenario === 'char') { G.race = 'zerg'; G.aiRace = 'protoss'; }
      document.querySelectorAll('.race-btn').forEach(b => b.classList.toggle('selected', b.dataset.race === G.race));
      document.querySelectorAll('.ai-race-btn').forEach(b => b.classList.toggle('selected', b.dataset.airace === G.aiRace));
      initMatch(G.difficulty); G.running = false; SFX.stopBgm();
    });
  });
  document.querySelectorAll('.race-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.race-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected'); G.race = btn.dataset.race; SFX.unlock(); SFX.click(); recordAction();
      initMatch(G.difficulty); G.running = false; SFX.stopBgm();
    });
  });
  document.querySelectorAll('.ai-race-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ai-race-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected'); G.aiRace = btn.dataset.airace; SFX.unlock(); SFX.click();
    });
  });
  document.querySelectorAll('.map-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.map-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected'); G.mapId = btn.dataset.map; SFX.unlock(); SFX.click();
      buildTerrain(); initMatch(G.difficulty); G.running = false; SFX.stopBgm();
    });
  });
  document.querySelectorAll('.diff-btn[data-diff]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn[data-diff]').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected'); G.difficulty = btn.dataset.diff; SFX.unlock(); SFX.click(); recordAction();
    });
  });
  document.getElementById('btn-launch').addEventListener('click', () => {
    SFX.unlock(); SFX.ready();
    document.getElementById('overlay-screen').classList.add('hidden');
    initMatch(G.difficulty);
  });
  const TRACKS = [{ id: 'auto', name: '跟随阵营' }, { id: 'terran', name: '人族太空摇滚' }, { id: 'protoss', name: '星灵空灵钟琴' }, { id: 'zerg', name: '异虫暗黑工业' }];
  let trackIdx = 0;
  document.getElementById('btn-menu-track').addEventListener('click', () => {
    SFX.unlock(); trackIdx = (trackIdx + 1) % TRACKS.length;
    const tr = TRACKS[trackIdx];
    SFX.trackMode = tr.id;
    document.getElementById('btn-menu-track').textContent = `切换配乐风格: ${tr.name} (TRACK)`;
    if (SFX.bgmOn && G.running) { SFX.stopBgm(); SFX.startBgm(); }
    SFX.click();
    addAlert(`🎵 配乐风格已切换：${tr.name}`, 'info');
  });
  document.getElementById('vol-slider').addEventListener('input', e => {
    const v = Number(e.target.value);
    SFX.masterVol = v / 100;
    document.getElementById('vol-val').textContent = v + '%';
    try { localStorage.setItem('sc1_web_vol', String(v)); } catch (_) {}
  });
  document.getElementById('btn-copy-stats').addEventListener('click', () => {
    const mvpU = G.entities.filter(u => u.team === TEAM_PLAYER && u.kills > 0).sort((a, b) => b.kills - a.kills)[0];
    const txt = `[StarCraft 1998 Web v70] ${document.getElementById('end-title').textContent} | ${G.race.toUpperCase()} vs ${G.aiRace.toUpperCase()} | Map: ${G.mapId} | Time: ${Math.floor(G.time / 60)}m${Math.floor(G.time % 60)}s | Mined: ${G.stats.mined} | Killed: ${G.stats.killed} | Trained: ${G.stats.trained} | Peak APM: ${G.peakApm}${mvpU ? ` | MVP: ${mvpU.def.cn}(${mvpU.kills})` : ''}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
      else {
        const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      }
      SFX.ready(); document.getElementById('btn-copy-stats').textContent = '已复制到剪贴板！';
      setTimeout(() => { document.getElementById('btn-copy-stats').textContent = '复制战网战绩 (COPY REPORT)'; }, 1800);
    } catch (_) {}
  });
  document.getElementById('btn-back-lobby').addEventListener('click', () => {
    SFX.unlock(); SFX.click();
    document.getElementById('modal-end').style.display = 'none';
    document.getElementById('modal-start').style.display = 'block';
    document.getElementById('overlay-screen').classList.remove('hidden');
  });
  document.getElementById('btn-next-camp').addEventListener('click', () => {
    SFX.unlock(); SFX.click();
    const order = ['marsara', 'nukeops', 'aiur', 'char'];
    const idx = order.indexOf(G.scenario);
    if (idx >= 0 && idx < order.length - 1) {
      const nextScen = order[idx + 1];
      document.querySelectorAll('.scen-btn').forEach(b => b.classList.toggle('selected', b.dataset.scen === nextScen));
      const nextBtn = document.querySelector(`.scen-btn[data-scen="${nextScen}"]`);
      if (nextBtn) nextBtn.click();
    }
    document.getElementById('overlay-screen').classList.add('hidden');
    initMatch(G.difficulty);
    renderConsoleChassis(); updateFog(); refreshHud(); SFX.startBgm();
  });
  document.getElementById('btn-end-menu').addEventListener('click', () => {
    SFX.unlock(); SFX.click();
    document.getElementById('modal-end').style.display = 'none';
    document.getElementById('modal-menu').style.display = 'none';
    document.getElementById('modal-start').style.display = 'block';
    document.getElementById('overlay-screen').classList.remove('hidden');
  });
  document.getElementById('btn-restart').addEventListener('click', () => {
    SFX.unlock(); SFX.ready();
    document.getElementById('modal-end').style.display = 'none';
    document.getElementById('overlay-screen').classList.add('hidden');
    initMatch(G.difficulty);
  });

  function resizeCanvas() {
    const wrap = document.getElementById('viewport-wrap');
    G.viewW = Math.max(320, wrap.clientWidth);
    G.viewH = Math.max(240, wrap.clientHeight);
    canvas.width = G.viewW; canvas.height = G.viewH;
    G.camX = clamp(G.camX, 0, Math.max(0, MAP_W - G.viewW));
    G.mapViewportH = getMapViewportHeight();
    G.camY = clamp(G.camY, 0, getMaxCameraY());
    G.edgeScrollCandidate = '';
    G.edgeScrollSince = 0;
    G.edgeScrollArmed = false;
    if (G.mouseInViewport && Number.isFinite(G.mouseClient.x) && Number.isFinite(G.mouseClient.y)) {
      updatePointerScreenCoords(G.mouseClient.x, G.mouseClient.y, 'resize', false, 0);
    }
    renderConsoleChassis();
    renderGame();
  }

  function loop(ts) {
    if (!G.lastTs) G.lastTs = ts;
    const rawDt = Math.max(0.001, (ts - G.lastTs) / 1000); G.fps = Math.round(G.fps * 0.85 + Math.min(120, 1 / rawDt) * 0.15); const dt = Math.min(0.05, rawDt);
    G.lastTs = ts;
    if (G.running && !G.paused) updateSimulation(dt * G.gameSpeed, dt);
    renderGame();
    G.rafId = requestAnimationFrame(loop);
  }

  G.runtimeErrors = []; G.gameConsoleErrors = 0;
  if (typeof console !== 'undefined' && typeof console.error === 'function' && !console._scWrapped) {
    const _origErr = console.error.bind(console);
    console.error = (...args) => { G.gameConsoleErrors = (G.gameConsoleErrors || 0) + 1; _origErr(...args); };
    console._scWrapped = true;
  }
  window.addEventListener('error', ev => {
    const msg = (ev && (ev.message || (ev.error && ev.error.message))) || 'Unknown runtime error';
    G.runtimeErrors.push({ t: G.time || 0, msg: String(msg) });
    addAlert(`⚠ 运行异常: ${msg}`, 'danger');
  });
  window.addEventListener('unhandledrejection', ev => {
    const msg = (ev && ev.reason && (ev.reason.message || String(ev.reason))) || 'Unhandled promise rejection';
    G.runtimeErrors.push({ t: G.time || 0, msg: String(msg) });
    addAlert(`⚠ 异步异常: ${msg}`, 'danger');
  });
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('load', () => {
    bakeAllUnitSprites();
    bakeBuildingSprites();
    drawHudIcons();
    loadArtAssets(() => {
      buildTerrain();
      resizeCanvas();
      loadCareer();
      initMatch('standard');
      G.running = false;
      SFX.stopBgm();
      if (G.rafId) cancelAnimationFrame(G.rafId);
      G.rafId = requestAnimationFrame(loop);
    });
  });
  window.__SC_DEBUG = { G, DEFS, spawnEntity, dealDamage, getUnitSize, getDamageType, isBuildingPowered, isDetectedBy, loadUnitIntoBunker, unloadBunker, updateSimulation, renderGame, initMatch };

  function toggleEdgeDiagPanel(force) {
    const pEl = document.getElementById('edge-diag-panel');
    if (!pEl) return;
    const show = (typeof force === 'boolean') ? force : (pEl.style.display !== 'block');
    G.edgeDiagPinned = show;
    pEl.style.display = show ? 'block' : 'none';
  }
  function runEdgeScrollSyntheticCheck() {
    if (!G.running) return null;
    const saved = { camX: G.camX, camY: G.camY, paused: G.paused, edgeScroll: G.edgeScroll, inVp: G.mouseInViewport, sx: G.mouseScreen.x, sy: G.mouseScreen.y, cx: G.mouseClient.x, cy: G.mouseClient.y, lp: G.lastPointerInfo ? { ...G.lastPointerInfo } : null };
    const rect = canvas.getBoundingClientRect();
    const mapH = getMapViewportHeight();
    const maxX = Math.max(0, MAP_W - G.viewW);
    const maxY = Math.max(0, MAP_H - mapH);
    const startX = Math.round(maxX / 2);
    const startY = Math.round(maxY / 2);
    const toClient = (sx, sy) => ({
      cx: rect.left + (sx / Math.max(1, G.viewW)) * Math.max(1, rect.width),
      cy: rect.top + (sy / Math.max(1, G.viewH)) * Math.max(1, rect.height)
    });
    const toMini = (x, y) => `(${Math.round((x / MAP_W) * 138)},${Math.round((y / MAP_H) * 134)})`;
    const runOne = (label, sx, sy, expectFn, setupFn) => {
      G.camX = startX; G.camY = startY; G.paused = false; G.edgeScroll = true; G.drag.active = false; G.miniDragging = false;
      const c0 = { x: Math.round(G.camX), y: Math.round(G.camY), m: toMini(G.camX, G.camY) };
      const { cx, cy } = toClient(sx, sy);
      if (setupFn) setupFn();
      G.edgeScrollCandidate = ''; G.edgeScrollSince = 0; G.edgeScrollArmed = false;
      updatePointerScreenCoords(cx, cy, 'synthetic_pointermove', false);
      // Advance hold clock past bottom anti-pass-through dwell for deliberate-hold cases
      updateSimulation(1 / 30, 1 / 30);
      if (G.edgeScrollCandidate) G.edgeScrollSince = performance.now() - 260;
      for (let i = 0; i < 8; i++) updateSimulation(1 / 30, 1 / 30);
      const c1 = { x: Math.round(G.camX), y: Math.round(G.camY), m: toMini(G.camX, G.camY) };
      const dx = c1.x - c0.x, dy = c1.y - c0.y;
      return { label, sx: Math.round(sx), sy: Math.round(sy), start: c0, end: c1, dx, dy, pass: !!expectFn(dx, dy) };
    };
    // Temporarily hide diag panel while probing real DOM hit targets so it doesn't shadow top-left corner
    const pEl = document.getElementById('edge-diag-panel');
    const prevDisp = pEl ? pEl.style.display : 'none';
    if (pEl) pEl.style.display = 'none';
    const cmdBtn = document.querySelector('.cmd-btn');
    const cmdRect = cmdBtn ? cmdBtn.getBoundingClientRect() : null;
    const cmdSx = cmdRect && rect.width ? ((cmdRect.left + cmdRect.width / 2 - rect.left) * (G.viewW / rect.width)) : (G.viewW - 90);
    const cmdSy = cmdRect && rect.height ? ((cmdRect.top + cmdRect.height / 2 - rect.top) * (G.viewH / rect.height)) : (G.viewH - 60);
    const mapBotY = Math.max(24, mapH - 4);
    const rows = [
      runOne('地图左沿', 4, Math.min(mapH / 2, 250), (dx, dy) => dx < 0 && dy === 0),
      runOne('地图右沿', G.viewW - 4, Math.min(mapH / 2, 250), (dx, dy) => dx > 0 && dy === 0),
      runOne('地图上沿', G.viewW / 2, 4, (dx, dy) => dx === 0 && dy < 0),
      runOne('地图下沿(驻留)', G.viewW / 2, mapBotY, (dx, dy) => dx === 0 && dy > 0),
      runOne('地图左上角', 4, 4, (dx, dy) => dx < 0 && dy < 0),
      runOne('地图右上角', G.viewW - 4, 4, (dx, dy) => dx > 0 && dy < 0),
      runOne('地图左下角', 4, mapBotY, (dx, dy) => dx < 0 && dy > 0),
      runOne('地图右下角', G.viewW - 4, mapBotY, (dx, dy) => dx > 0 && dy > 0),
      runOne('地图内区', G.viewW / 2, mapH / 2, (dx, dy) => dx === 0 && dy === 0),
      runOne('底栏下沿(禁滚)', G.viewW / 2, G.viewH - 3, (dx, dy) => dx === 0 && dy === 0),
      runOne('指令卡按钮', cmdSx, cmdSy, (dx, dy) => dx === 0 && dy === 0),
      runOne('暂停态左沿', 4, mapH / 2, (dx, dy) => dx === 0 && dy === 0, () => { G.paused = true; })
    ];
    if (pEl) pEl.style.display = prevDisp;
    G.camX = saved.camX; G.camY = saved.camY; G.paused = saved.paused; G.edgeScroll = saved.edgeScroll;
    G.mouseInViewport = saved.inVp; G.mouseScreen.x = saved.sx; G.mouseScreen.y = saved.sy;
    G.mouseClient.x = saved.cx; G.mouseClient.y = saved.cy;
    G.lastPointerInfo = saved.lp;
    const passed = rows.filter(r => r.pass).length;
    const report = { isSynthetic: true, note: '页内合成PointerEvent自检（验证真实DOM/Rect/缩放/命中区，非硬件指针悬停）', passed, total: rows.length, rows };
    G.lastEdgeSynthResults = report;
    const resEl = document.getElementById('edge-diag-results');
    if (resEl) {
      resEl.innerHTML = `<div style="color:#ffd878;margin-bottom:4px;">⚠ 页内合成 PointerEvent 自检：<b>${passed}/${rows.length} PASS</b>（非硬件指针悬停）</div>` +
        rows.map(r => `<div style="color:${r.pass ? '#78ff98' : '#ff7878'};">${r.pass ? '✓' : '✗'} ${r.label} (${r.sx},${r.sy}) CAM(${r.start.x},${r.start.y})→(${r.end.x},${r.end.y}) MINI${r.start.m}→${r.end.m}</div>`).join('');
    }
    return report;
  }
  document.getElementById('btn-edge-diag-toggle')?.addEventListener('click', () => { SFX.click(); toggleEdgeDiagPanel(); });
  document.getElementById('btn-diag-close')?.addEventListener('click', () => { SFX.click(); toggleEdgeDiagPanel(false); });
  document.getElementById('btn-diag-center')?.addEventListener('click', () => {
    SFX.click();
    const mapH = getMapViewportHeight();
    G.followId = null;
    G.camX = Math.round(Math.max(0, MAP_W - G.viewW) / 2);
    G.camY = Math.round(Math.max(0, MAP_H - mapH) / 2);
    addAlert(`🎯 镜头已居中 (${G.camX}, ${G.camY})，四向均有滚屏余量`, 'info');
  });
  document.getElementById('btn-diag-run-synth')?.addEventListener('click', () => {
    SFX.click();
    runEdgeScrollSyntheticCheck();
  });
})();
