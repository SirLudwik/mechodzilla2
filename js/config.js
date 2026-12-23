// ============================================================================
//  MEGA GODZILLA v1.0 — konfiguracja
//  Wszystkie liczby balansu w jednym miejscu. Zmieniasz tutaj, nie w silniku.
// ============================================================================

export const WORLD = {
  W: 3200,
  H: 2200,
};

export const TITAN = {
  radius: 34,
  maxHp: 100,
  maxEnergy: 100,
  maxShield: 60,
  speedNormal: 240,
  speedFiring: 145,
  accel: 10,
  turnRate: 16,
  energyDrain: 22,      // energia/s podczas strzału
  energyRegen: 24,      // energia/s poza strzałem
};

export const LASER = {
  range: 900,
  dpsBuilding: 250,
  dpsBridge: 220,
  dpsVehicle: 270,
  dpsHeli: 230,
};

export const WAVE = {
  cooldown: 3.2,
  radius: 540,
  damage: 260,
  megaRadius: 980,
  megaDamage: 850,
  heliMargin: 62,       // dodatkowy margines trafienia dla helikopterów
};

export const COMBO = {
  step: 0.25,
  max: 12,
  window: 3.6,
};

export const POINTS = {
  buildingBase: 150,
  buildingPerFloor: 35,
  bridge: 450,
  vehicleCivil: 45,
  vehiclePolice: 120,
  heli: 320,
};

export const REWARDS = {
  civilVehicleHeal: 3.5,
  heliEnergy: 14,
  mapBonusBase: 1500,
  mapHealBonus: 25,
};

export const POWERUP = {
  buildingMin: 3,
  buildingMax: 5,
  unitMin: 15,
  unitMax: 25,
  lifetime: 26,
};

export const MAP = {
  blockStep: 240,
  buildingMin: 78,
  buildingMax: 160,
  floorsMin: 4,
  floorsMax: 14,
  hpBase: 110,
  hpPerFloor: 24,
  clearDelay: 900,      // ms opóźnienia po zburzeniu miasta
};

export const UNITS = {
  vehicleCount: 36,
  policeCount: 12,
  civilHp: 18,
  policeHp: 42,
  policeSpeed: 155,
  civilSpeed: 105,
  policeRange: 620,
  policeDamage: 5.5,
  heliHpBase: 75,
  heliHpPerWave: 12,
  heliDamage: 11,
  titanBridgeDamage: 95,   // dmg/s gdy tytan stoi na moście
  rammingSpeed: 45,        // min. prędkość by taranowanie niszczyło budynki
};
