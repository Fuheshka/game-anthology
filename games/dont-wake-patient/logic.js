import { LEVELS, OUTER_WALLS } from './levels.js';

export const PATIENT_TYPES = {
  normal: {
    id: 'normal',
    wakeMult: 1.0,
    carrySpeedMult: 1.0,
    coopCarrySpeedMult: 1.22,
    radius: 15,
    hueBias: 0,
    label: { ru: 'Обычный', en: 'Normal' }
  },
  light: {
    id: 'light',
    wakeMult: 1.45,
    carrySpeedMult: 1.06,
    coopCarrySpeedMult: 1.25,
    radius: 14,
    hueBias: 20,
    label: { ru: 'Чуткий', en: 'Light Sleeper' }
  },
  heavy: {
    id: 'heavy',
    wakeMult: 0.88,
    carrySpeedMult: 0.62,
    coopCarrySpeedMult: 1.12,
    radius: 18,
    hueBias: -15,
    label: { ru: 'Тяжёлый', en: 'Heavy' }
  },
  wanderer: {
    id: 'wanderer',
    wakeMult: 1.15,
    carrySpeedMult: 0.94,
    coopCarrySpeedMult: 1.18,
    radius: 15,
    hueBias: 35,
    label: { ru: 'Лунатик', en: 'Sleepwalker' }
  }
};

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function normalizeInput(x, y) {
  const len = Math.hypot(x, y);
  if (len > 1) {
    return { mx: x / len, my: y / len };
  }
  return { mx: x, my: y };
}

export function circleRectOverlap(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy < circle.r * circle.r;
}

export function resolveCircleRect(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const dist2 = dx * dx + dy * dy;

  if (dist2 >= circle.r * circle.r) {
    return false;
  }

  if (dist2 === 0) {
    const left = circle.x - rect.x;
    const right = rect.x + rect.w - circle.x;
    const top = circle.y - rect.y;
    const bottom = rect.y + rect.h - circle.y;
    const min = Math.min(left, right, top, bottom);

    if (min === left) {
      circle.x = rect.x - circle.r;
    } else if (min === right) {
      circle.x = rect.x + rect.w + circle.r;
    } else if (min === top) {
      circle.y = rect.y - circle.r;
    } else {
      circle.y = rect.y + rect.h + circle.r;
    }
    return true;
  }

  const dist = Math.sqrt(dist2);
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = circle.r - dist;

  circle.x += nx * overlap;
  circle.y += ny * overlap;

  if (typeof circle.vx === 'number' && typeof circle.vy === 'number') {
    const dot = circle.vx * nx + circle.vy * ny;
    if (dot < 0) {
      circle.vx -= dot * nx * 1.1;
      circle.vy -= dot * ny * 1.1;
    }
  }

  return true;
}

export function resolveWalls(circle, walls) {
  for (const wall of walls) {
    resolveCircleRect(circle, wall);
  }
}

export function normalizeAngleDiff(a, b) {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

export function getSensorAngle(sensor, time) {
  return sensor.baseAngle + Math.sin(time * sensor.speed) * sensor.sweepAngle;
}

export function isPointInSensorCone(px, py, sensor, time) {
  const dx = px - sensor.x;
  const dy = py - sensor.y;
  const dist = Math.hypot(dx, dy);
  if (dist > sensor.range) return false;
  if (dist < 10) return true;
  const angle = Math.atan2(dy, dx);
  const aim = getSensorAngle(sensor, time);
  return normalizeAngleDiff(angle, aim) <= sensor.halfFov;
}

export function computeStars(state) {
  if (state.gameState !== 'win') return 0;
  if (state.alarm < 25 && state.time <= state.level.parTime) return 3;
  if (state.alarm < 60) return 2;
  return 1;
}

export function computeLevelScore(state) {
  if (state.gameState !== 'win') return state.score;
  const base = state.delivered * 300 + state.silentDeliveries * 250;
  const alarmBonus = Math.round(Math.max(0, 100 - state.alarm) * 8);
  const timeBonus = Math.round(Math.max(0, state.level.parTime - state.time) * 10);
  return base + alarmBonus + timeBonus;
}

export function setGameMessage(state, key, params = {}, duration = 2.6) {
  state.messageKey = key;
  state.messageParams = params;
  state.messageTimer = duration;
}

export function spawnRing(state, x, y, maxR, color, life = 0.6) {
  state.effects.push({
    x,
    y,
    r: 10,
    maxR,
    life,
    maxLife: life,
    color
  });
}

export function createGameState(levelIndex = 0, options = {}) {
  const idx = clamp(levelIndex, 0, LEVELS.length - 1);
  const level = LEVELS[idx];
  const playerCount = clamp(Math.round(Number(options.playerCount ?? 3)), 1, 3);

  const playerDefsByCount = {
    1: [{ name: 'P1', color: '#57e389', spawnIndex: 1 }],
    2: [
      { name: 'P1', color: '#ff5d5d', spawnIndex: 0 },
      { name: 'P2', color: '#5aa2ff', spawnIndex: 2 }
    ],
    3: [
      { name: 'P1', color: '#ff5d5d', spawnIndex: 0 },
      { name: 'P2', color: '#5aa2ff', spawnIndex: 1 },
      { name: 'P3', color: '#57e389', spawnIndex: 2 }
    ]
  };

  const players = playerDefsByCount[playerCount].map((def, index) => ({
    id: index,
    name: def.name,
    color: def.color,
    x: level.spawns[def.spawnIndex].x,
    y: level.spawns[def.spawnIndex].y,
    r: 15,
    vx: 0,
    vy: 0,
    speed: 180,
    sneakSpeed: 88,
    carrySpeed: 124,
    sneakCarrySpeed: 74,
    carrying: null,
    assisting: null,
    sneak: false,
    facing: -Math.PI / 2,
    noiseRadius: 0,
    noisePower: 0,
    interactHeld: false,
    sootheHeld: false,
    sootheCooldown: 0,
    hazardCooldown: 0,
    stepTimer: 0,
    onPuddle: false
  }));

  const patients = level.beds.map((bed, index) => {
    const spec = PATIENT_TYPES[bed.type] || PATIENT_TYPES.normal;
    return {
      id: index,
      type: spec.id,
      x: bed.x,
      y: bed.y,
      r: spec.radius,
      vx: 0,
      vy: 0,
      wanderAngle: (index * 1.9) % (Math.PI * 2),
      wake: 0,
      state: 'sleeping',
      carriedBy: null,
      assistedBy: null,
      delivered: false,
      anim: index * 1.37
    };
  });

  const pickups = (level.pickups || []).map((p, index) => ({
    id: index,
    x: p.x,
    y: p.y,
    r: 12,
    kind: p.kind,
    collected: false
  }));

  const walls = [...OUTER_WALLS, ...level.walls.map((w) => ({ ...w }))];
  const sensors = (level.sensors || []).map((s, index) => ({
    ...s,
    id: index,
    alertCooldown: 0,
    triggered: false
  }));

  return {
    levelIndex: idx,
    level,
    playerCount,
    gameState: 'playing',
    lightsOn: Boolean(options.lightsOn),
    flickerTimer: 5.5,
    flickerDark: false,
    delivered: 0,
    silentDeliveries: 0,
    alarm: 0,
    time: 0,
    score: 0,
    stars: 0,
    shake: 0,
    messageKey: 'intro',
    messageParams: {},
    messageTimer: 4.5,
    players,
    patients,
    walls,
    delivery: { ...level.delivery },
    beds: level.beds.map((b) => ({ ...b })),
    hazards: (level.hazards || []).map((h) => ({ ...h })),
    sensors,
    pickups,
    effects: [],
    events: []
  };
}

export function toggleLights(state) {
  if (state.gameState !== 'playing') return;
  state.lightsOn = !state.lightsOn;
  state.flickerDark = false;
  state.events.push({ type: 'lights', on: state.lightsOn });
  setGameMessage(state, state.lightsOn ? 'lightsOn' : 'lightsOff', {}, 2.4);
}

export function applyNoise(state, x, y, radius, power, ringColor = 'rgba(255,255,255,0.28)') {
  spawnRing(state, x, y, radius, ringColor, 0.45);

  for (const patient of state.patients) {
    if (patient.delivered || patient.state === 'awake') continue;
    const dist = Math.hypot(x - patient.x, y - patient.y);
    if (dist < radius + patient.r) {
      const spec = PATIENT_TYPES[patient.type] || PATIENT_TYPES.normal;
      const lightMult = state.lightsOn ? 1.22 : 1;
      patient.wake = clamp(patient.wake + power * spec.wakeMult * lightMult, 0, 100);
    }
  }
}

export function clearPatientCarriers(state, patient) {
  if (patient.carriedBy !== null) {
    const carrier = state.players[patient.carriedBy];
    if (carrier && carrier.carrying === patient.id) {
      carrier.carrying = null;
    }
    patient.carriedBy = null;
  }
  if (patient.assistedBy !== null) {
    const helper = state.players[patient.assistedBy];
    if (helper && helper.assisting === patient.id) {
      helper.assisting = null;
    }
    patient.assistedBy = null;
  }
}

export function deliverPatient(state, player, patient) {
  const silent = patient.wake < 35;
  clearPatientCarriers(state, patient);
  patient.delivered = true;

  state.delivered += 1;
  if (silent) {
    state.silentDeliveries += 1;
    state.score += 550;
    state.alarm = Math.max(0, state.alarm - 10);
  } else {
    state.score += 300;
    state.alarm = Math.max(0, state.alarm - 6);
  }

  const cx = state.delivery.x + state.delivery.w / 2;
  const cy = state.delivery.y + state.delivery.h / 2;
  spawnRing(state, cx, cy, 150, silent ? 'rgba(110,255,180,0.75)' : 'rgba(87,227,137,0.6)', 0.8);

  state.events.push({
    type: silent ? 'silentDeliver' : 'deliver',
    playerId: player.id,
    patientId: patient.id,
    x: cx,
    y: cy
  });

  setGameMessage(
    state,
    silent ? 'deliveredSilent' : 'delivered',
    { player: player.name, num: patient.id + 1 },
    2.6
  );

  if (state.delivered >= state.patients.length) {
    state.gameState = 'win';
    state.stars = computeStars(state);
    state.score = computeLevelScore(state);
    state.events.push({ type: 'win', score: state.score, stars: state.stars });
  }
}

export function dropPatient(state, player, noisy = true) {
  const patient = state.patients[player.carrying];
  if (!patient) {
    player.carrying = null;
    return;
  }

  const angle = player.facing;
  patient.x = player.x + Math.cos(angle) * (player.r + patient.r + 10);
  patient.y = player.y + Math.sin(angle) * (player.r + patient.r + 10);
  clearPatientCarriers(state, patient);
  resolveWalls(patient, state.walls);

  if (noisy) {
    applyNoise(state, patient.x, patient.y, 165, 18, 'rgba(255,120,90,0.5)');
    state.events.push({ type: 'drop', playerId: player.id, x: patient.x, y: patient.y });
    setGameMessage(state, 'droppedLoud', {}, 2.2);
  }
}

export function nearestPickablePatient(state, player) {
  let best = null;
  let bestDist = Infinity;

  for (const patient of state.patients) {
    if (patient.delivered || patient.carriedBy !== null) continue;
    const dist = Math.hypot(player.x - patient.x, player.y - patient.y);
    if (dist < 52 && dist < bestDist) {
      best = patient;
      bestDist = dist;
    }
  }
  return best;
}

export function nearestAssistablePatient(state, player) {
  let best = null;
  let bestDist = Infinity;

  for (const patient of state.patients) {
    if (
      patient.delivered ||
      patient.carriedBy === null ||
      patient.carriedBy === player.id ||
      patient.assistedBy !== null
    ) {
      continue;
    }
    const dist = Math.hypot(player.x - patient.x, player.y - patient.y);
    if (dist < 58 && dist < bestDist) {
      best = patient;
      bestDist = dist;
    }
  }
  return best;
}

export function tryInteract(state, player) {
  if (state.gameState !== 'playing') return;

  if (player.assisting !== null) {
    const patient = state.patients[player.assisting];
    if (patient && patient.assistedBy === player.id) {
      patient.assistedBy = null;
    }
    player.assisting = null;
    setGameMessage(state, 'assistReleased', { player: player.name }, 1.6);
    return;
  }

  if (player.carrying !== null) {
    const patient = state.patients[player.carrying];
    if (!patient) {
      player.carrying = null;
      return;
    }

    if (circleRectOverlap(player, state.delivery)) {
      if (patient.state === 'sleeping' && patient.wake < 85) {
        deliverPatient(state, player, patient);
      } else {
        setGameMessage(state, 'tooAgitated', {}, 2.4);
        spawnRing(state, player.x, player.y, 90, 'rgba(255,90,90,0.5)', 0.5);
      }
    } else {
      dropPatient(state, player, true);
    }
    return;
  }

  const assistTarget = nearestAssistablePatient(state, player);
  if (assistTarget) {
    assistTarget.assistedBy = player.id;
    player.assisting = assistTarget.id;
    spawnRing(state, assistTarget.x, assistTarget.y, 75, 'rgba(90,162,255,0.55)', 0.45);
    state.events.push({
      type: 'coopCarry',
      playerId: player.id,
      patientId: assistTarget.id,
      x: assistTarget.x,
      y: assistTarget.y
    });
    setGameMessage(state, 'coopCarry', { player: player.name }, 2.0);
    return;
  }

  const patient = nearestPickablePatient(state, player);
  if (!patient) return;

  if (patient.state === 'awake') {
    setGameMessage(state, 'patientAwake', {}, 2.2);
    spawnRing(state, patient.x, patient.y, 80, 'rgba(255,80,80,0.5)', 0.45);
    return;
  }

  player.carrying = patient.id;
  patient.carriedBy = player.id;
  applyNoise(state, player.x, player.y, 115, 7);
  state.events.push({
    type: 'carry',
    playerId: player.id,
    patientId: patient.id,
    x: patient.x,
    y: patient.y
  });
}

export function useSoothe(state, player) {
  if (state.gameState !== 'playing') return false;
  if (player.sootheCooldown > 0) return false;

  player.sootheCooldown = 6;
  spawnRing(state, player.x, player.y, 195, 'rgba(87,227,137,0.55)', 0.8);
  state.events.push({ type: 'soothe', playerId: player.id, x: player.x, y: player.y });

  let calmedSomeone = false;
  for (const patient of state.patients) {
    if (patient.delivered) continue;
    const dist = Math.hypot(player.x - patient.x, player.y - patient.y);
    if (dist < 200) {
      patient.wake = Math.max(0, patient.wake - 48);
      if (patient.state === 'awake' && patient.wake < 70) {
        patient.state = 'sleeping';
        calmedSomeone = true;
      }
    }
  }

  if (calmedSomeone) {
    setGameMessage(state, 'calmed', {}, 2.2);
  }
  return true;
}

function updatePlayer(state, player, dt, input) {
  player.sootheCooldown = Math.max(0, player.sootheCooldown - dt);
  player.hazardCooldown = Math.max(0, player.hazardCooldown - dt);

  player.sneak = Boolean(input.sneak);
  const carrying = player.carrying !== null;
  const carriedPatient = carrying ? state.patients[player.carrying] : null;
  const assisted = Boolean(carriedPatient && carriedPatient.assistedBy !== null);

  let maxSpeed = carrying ? player.carrySpeed : player.speed;
  if (player.sneak) {
    maxSpeed = carrying ? player.sneakCarrySpeed : player.sneakSpeed;
  }
  if (carriedPatient) {
    const spec = PATIENT_TYPES[carriedPatient.type] || PATIENT_TYPES.normal;
    maxSpeed *= assisted ? spec.coopCarrySpeedMult : spec.carrySpeedMult;
  }
  if (player.assisting !== null) {
    maxSpeed = player.speed * 1.05;
  }

  let mx = input.mx || 0;
  let my = input.my || 0;
  const norm = normalizeInput(mx, my);
  mx = norm.mx;
  my = norm.my;

  player.onPuddle = false;
  for (const h of state.hazards) {
    if (h.kind === 'puddle' && circleRectOverlap(player, h)) {
      player.onPuddle = true;
      break;
    }
  }

  const targetVx = mx * maxSpeed * (player.onPuddle ? 1.15 : 1);
  const targetVy = my * maxSpeed * (player.onPuddle ? 1.15 : 1);
  const accelRate = player.onPuddle ? 2.6 : 12;
  const smoothing = 1 - Math.exp(-accelRate * dt);

  player.vx += (targetVx - player.vx) * smoothing;
  player.vy += (targetVy - player.vy) * smoothing;

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  resolveWalls(player, state.walls);

  // Assist partner stays tethered smoothly near the carried patient.
  if (player.assisting !== null) {
    const targetPatient = state.patients[player.assisting];
    if (!targetPatient || targetPatient.delivered || targetPatient.carriedBy === null) {
      player.assisting = null;
    } else {
      const dx = targetPatient.x - player.x;
      const dy = targetPatient.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 44 && dist > 0.001) {
        const pull = Math.min(dist - 38, 220 * dt);
        player.x += (dx / dist) * pull;
        player.y += (dy / dist) * pull;
        resolveWalls(player, state.walls);
      }
    }
  }

  const speed = Math.hypot(player.vx, player.vy);
  if (speed > 8) {
    player.facing = Math.atan2(player.vy, player.vx);
  }

  if (speed > 15) {
    if (player.assisting !== null) {
      player.noiseRadius = 52;
      player.noisePower = 2.2;
    } else if (player.sneak) {
      player.noiseRadius = carrying ? 72 : 46;
      player.noisePower = carrying ? 4.5 : 2.0;
    } else {
      player.noiseRadius = carrying ? 145 : 105;
      player.noisePower = carrying ? 17 : 12;
    }
    player.stepTimer -= dt;
    if (player.stepTimer <= 0) {
      player.stepTimer = player.sneak ? 0.52 : 0.3;
      state.events.push({ type: 'step', playerId: player.id, sneak: player.sneak, x: player.x, y: player.y });
    }
  } else {
    player.noiseRadius = 0;
    player.noisePower = 0;
    player.stepTimer = 0.08;
  }

  // Hazard checks when moving across creaks, glass, or puddles.
  if (speed > 28 && player.hazardCooldown <= 0) {
    for (const h of state.hazards) {
      if (!circleRectOverlap(player, h)) continue;
      if (h.kind === 'creak') {
        player.hazardCooldown = 1.05;
        if (player.sneak) {
          applyNoise(state, player.x, player.y, 70, 3, 'rgba(255,215,120,0.3)');
        } else {
          applyNoise(state, player.x, player.y, 175, 16, 'rgba(255,190,90,0.55)');
          state.events.push({ type: 'creak', playerId: player.id, x: player.x, y: player.y });
          setGameMessage(state, 'hazardCreak', {}, 1.8);
        }
        break;
      }
      if (h.kind === 'glass') {
        player.hazardCooldown = 0.95;
        if (player.sneak) {
          applyNoise(state, player.x, player.y, 85, 5, 'rgba(170,230,255,0.35)');
        } else {
          applyNoise(state, player.x, player.y, 215, 22, 'rgba(140,220,255,0.65)');
          state.shake = Math.max(state.shake, 4);
          state.events.push({ type: 'glass', playerId: player.id, x: player.x, y: player.y });
          setGameMessage(state, 'hazardGlass', {}, 1.9);
        }
        break;
      }
      if (h.kind === 'puddle' && !player.sneak) {
        player.hazardCooldown = 1.1;
        applyNoise(state, player.x, player.y, 125, 8, 'rgba(90,175,255,0.45)');
        state.events.push({ type: 'splash', playerId: player.id, x: player.x, y: player.y });
        break;
      }
    }
  }

  // Sedative pickups.
  for (const pickup of state.pickups) {
    if (pickup.collected) continue;
    const dist = Math.hypot(player.x - pickup.x, player.y - pickup.y);
    if (dist < player.r + pickup.r + 4) {
      pickup.collected = true;
      player.sootheCooldown = 0;
      for (const p of state.patients) {
        if (p.delivered) continue;
        if (Math.hypot(player.x - p.x, player.y - p.y) < 250) {
          p.wake = Math.max(0, p.wake - 35);
          if (p.state === 'awake' && p.wake < 70) {
            p.state = 'sleeping';
          }
        }
      }
      spawnRing(state, pickup.x, pickup.y, 160, 'rgba(94,234,212,0.75)', 0.65);
      state.events.push({ type: 'sedative', playerId: player.id, x: pickup.x, y: pickup.y });
      setGameMessage(state, 'sedativeUsed', { player: player.name }, 2.3);
    }
  }

  const interactPressed = Boolean(input.interact) && !player.interactHeld;
  player.interactHeld = Boolean(input.interact);
  if (interactPressed) {
    tryInteract(state, player);
  }

  const soothePressed = Boolean(input.soothe) && !player.sootheHeld;
  player.sootheHeld = Boolean(input.soothe);
  if (soothePressed) {
    useSoothe(state, player);
  }
}

function updateSensors(state, dt) {
  for (const sensor of state.sensors) {
    sensor.alertCooldown = Math.max(0, sensor.alertCooldown - dt);
    let hit = false;
    for (const player of state.players) {
      if (isPointInSensorCone(player.x, player.y, sensor, state.time)) {
        hit = true;
        const speed = Math.hypot(player.vx, player.vy);
        const rate = player.sneak || speed < 12 ? 6 : 16;
        state.alarm += rate * dt;
      }
    }
    sensor.triggered = hit;
    if (hit && sensor.alertCooldown <= 0) {
      sensor.alertCooldown = 0.75;
      state.events.push({ type: 'sensorAlert', x: sensor.x, y: sensor.y });
      setGameMessage(state, 'sensorHit', {}, 1.8);
    }
  }
}

function updatePatients(state, dt) {
  for (const patient of state.patients) {
    if (patient.delivered) continue;
    patient.anim += dt;
    const spec = PATIENT_TYPES[patient.type] || PATIENT_TYPES.normal;

    if (patient.carriedBy !== null) {
      const carrier = state.players[patient.carriedBy];
      if (!carrier) {
        clearPatientCarriers(state, patient);
      } else {
        const angle = carrier.facing;
        patient.x = carrier.x + Math.cos(angle) * (carrier.r + patient.r + 8);
        patient.y = carrier.y + Math.sin(angle) * (carrier.r + patient.r + 8);
        resolveWalls(patient, state.walls);

        const speed = Math.hypot(carrier.vx, carrier.vy);
        let wakeRate = carrier.sneak ? 2.0 + speed * 0.015 : 6.0 + speed * 0.05;
        if (patient.assistedBy !== null) {
          wakeRate *= 0.35;
        }
        if (state.lightsOn) {
          wakeRate *= 1.1;
        }
        patient.wake += wakeRate * spec.wakeMult * dt;
      }
    } else if (patient.state === 'sleeping') {
      patient.wake = Math.max(0, patient.wake - 4.5 * dt);
    }

    if (patient.state === 'sleeping') {
      for (const player of state.players) {
        if (player.noiseRadius <= 0) continue;
        if (player.carrying === patient.id || player.assisting === patient.id) continue;
        const dist = Math.hypot(player.x - patient.x, player.y - patient.y);
        if (dist < player.noiseRadius + patient.r) {
          let power = player.noisePower * spec.wakeMult;
          if (state.lightsOn) power *= 1.25;
          patient.wake += power * dt;
        }
      }
    }

    if (patient.state === 'awake') {
      state.alarm += 4.5 * dt;

      if (patient.type === 'wanderer') {
        const wanderSpeed = 72;
        patient.vx = Math.cos(patient.wanderAngle) * wanderSpeed;
        patient.vy = Math.sin(patient.wanderAngle) * wanderSpeed;
        patient.x += patient.vx * dt;
        patient.y += patient.vy * dt;
        for (const wall of state.walls) {
          if (resolveCircleRect(patient, wall)) {
            patient.wanderAngle += Math.PI * 0.65;
          }
        }
      }

      for (const other of state.patients) {
        if (other === patient || other.delivered || other.state !== 'sleeping') continue;
        const dist = Math.hypot(patient.x - other.x, patient.y - other.y);
        if (dist < 155) {
          const otherSpec = PATIENT_TYPES[other.type] || PATIENT_TYPES.normal;
          other.wake += 7.5 * otherSpec.wakeMult * dt;
        }
      }
    }

    if (patient.wake >= 100 && patient.state === 'sleeping') {
      patient.state = 'awake';
      patient.wake = 100;
      state.alarm += 18;
      state.shake = Math.max(state.shake, 10);
      clearPatientCarriers(state, patient);
      spawnRing(state, patient.x, patient.y, 240, 'rgba(255,80,80,0.75)', 0.9);
      state.events.push({ type: 'wake', patientId: patient.id, x: patient.x, y: patient.y });
      setGameMessage(state, 'wokeUp', { num: patient.id + 1 }, 2.6);
    }

    patient.wake = clamp(patient.wake, 0, 100);
  }
}

function updateEffects(state, dt) {
  state.effects = state.effects.filter((effect) => {
    effect.life -= dt;
    const progress = 1 - effect.life / effect.maxLife;
    effect.r = 10 + (effect.maxR - 10) * progress;
    return effect.life > 0;
  });
}

export function stepGame(state, dt, inputs = [{}, {}, {}]) {
  state.events = [];
  state.shake = Math.max(0, state.shake - dt * 24);

  if (state.messageTimer > 0) {
    state.messageTimer -= dt;
  }

  updateEffects(state, dt);

  if (state.gameState !== 'playing') {
    return state.events;
  }

  state.time += dt;

  if (state.level.flicker && !state.lightsOn) {
    state.flickerTimer -= dt;
    if (state.flickerTimer <= 0) {
      state.flickerDark = !state.flickerDark;
      state.flickerTimer = state.flickerDark ? 1.4 : 6.0;
    }
  } else {
    state.flickerDark = false;
  }

  for (let i = 0; i < state.players.length; i++) {
    updatePlayer(state, state.players[i], dt, inputs[i] || {});
  }

  updateSensors(state, dt);
  updatePatients(state, dt);

  if (state.alarm >= 100) {
    state.alarm = 100;
    state.gameState = 'lose';
    state.events.push({ type: 'lose' });
  }

  return state.events;
}
