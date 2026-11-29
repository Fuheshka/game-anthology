const SNAPSHOT_INTERVAL_MS = 33; // ~30 Hz state sync over WebRTC
const RELAY_SNAPSHOT_INTERVAL_MS = 45; // ~22 Hz state sync over WebSocket relay
const INPUT_KEEPALIVE_MS = 80;

/**
 * Returns true if the keyboard event originates from a text input or textarea.
 */
export function isInputFocused(e) {
  const tag = e?.target?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || Boolean(e?.target?.isContentEditable);
}

/**
 * Computes P1/P2 directional axes from local keyboard state and online role.
 * - local: P1 uses WASD, P2 uses Arrows.
 * - host: local player controls P1 with either WASD or Arrows; P2 comes from remoteInput.
 * - guest: local player controls P2 with either WASD or Arrows (sent to host).
 */
export function resolveControls(keys, role, remoteInput = {}) {
  const wasdMove = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const arrowMove = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  const wasdVert = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  const arrowVert = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0);

  if (role === 'host') {
    const p1Move = arrowMove !== 0 ? arrowMove : wasdMove;
    const p1Up = Boolean(keys.KeyW || keys.ArrowUp);
    const p1Down = Boolean(keys.KeyS || keys.ArrowDown);
    return {
      p1Move,
      p1Up,
      p1Down,
      p2Move: Number(remoteInput.move ?? 0),
      p2Up: Boolean(remoteInput.up),
      p2Down: Boolean(remoteInput.down)
    };
  }

  if (role === 'guest') {
    const p2Move = arrowMove !== 0 ? arrowMove : wasdMove;
    const p2Up = Boolean(keys.ArrowUp || keys.KeyW);
    const p2Down = Boolean(keys.ArrowDown || keys.KeyS);
    return {
      p1Move: 0,
      p1Up: false,
      p1Down: false,
      p2Move,
      p2Up,
      p2Down,
      localGuestInput: {
        move: p2Move,
        up: p2Up,
        down: p2Down,
        vert: arrowVert !== 0 ? arrowVert : wasdVert
      }
    };
  }

  return {
    p1Move: wasdMove,
    p1Up: Boolean(keys.KeyW),
    p1Down: Boolean(keys.KeyS),
    p2Move: arrowMove,
    p2Up: Boolean(keys.ArrowUp),
    p2Down: Boolean(keys.ArrowDown)
  };
}

/**
 * Resolves a single keydown code into a player-scoped semantic action according to role.
 * Returns null if the key shouldn't trigger a local action in the current role.
 * @param {string} code
 * @param {'local' | 'host' | 'guest'} role
 */
export function mapKeyToPlayerAction(code, role) {
  const isP1Move = code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD';
  const isP2Move =
    code === 'ArrowUp' || code === 'ArrowLeft' || code === 'ArrowDown' || code === 'ArrowRight';

  if (role === 'local') {
    if (code === 'KeyW') return { player: 'p1', action: 'up' };
    if (code === 'KeyS') return { player: 'p1', action: 'down' };
    if (code === 'KeyA') return { player: 'p1', action: 'left' };
    if (code === 'KeyD') return { player: 'p1', action: 'right' };
    if (code === 'ArrowUp') return { player: 'p2', action: 'up' };
    if (code === 'ArrowDown') return { player: 'p2', action: 'down' };
    if (code === 'ArrowLeft') return { player: 'p2', action: 'left' };
    if (code === 'ArrowRight') return { player: 'p2', action: 'right' };
    if (code === 'Space' || code === 'Enter') return { player: 'p2', action: 'fire' };
    return null;
  }

  if (role === 'host') {
    if (!isP1Move && !isP2Move) return null;
    if (code === 'KeyW' || code === 'ArrowUp') return { player: 'p1', action: 'up' };
    if (code === 'KeyS' || code === 'ArrowDown') return { player: 'p1', action: 'down' };
    if (code === 'KeyA' || code === 'ArrowLeft') return { player: 'p1', action: 'left' };
    if (code === 'KeyD' || code === 'ArrowRight') return { player: 'p1', action: 'right' };
  }

  if (role === 'guest') {
    if (code === 'Space' || code === 'Enter') return { player: 'p2', action: 'fire' };
    if (!isP1Move && !isP2Move) return null;
    if (code === 'KeyW' || code === 'ArrowUp') return { player: 'p2', action: 'up' };
    if (code === 'KeyS' || code === 'ArrowDown') return { player: 'p2', action: 'down' };
    if (code === 'KeyA' || code === 'ArrowLeft') return { player: 'p2', action: 'left' };
    if (code === 'KeyD' || code === 'ArrowRight') return { player: 'p2', action: 'right' };
  }

  return null;
}

/**
 * Linearly blends numeric entity fields toward a target snapshot for smooth 60fps rendering on guest.
 */
export function smoothEntity(curr, target, dt, snapDist = 140) {
  if (!curr || !target) return;
  const dist = Math.hypot((target.x ?? 0) - (curr.x ?? 0), (target.y ?? 0) - (curr.y ?? 0));
  if (dist > snapDist) {
    Object.assign(curr, target);
    return;
  }
  const alpha = 1 - Math.exp(-24 * dt);
  for (const key of Object.keys(target)) {
    if (key === 'x' || key === 'y' || key === 'rot') {
      curr[key] = curr[key] + (target[key] - curr[key]) * alpha;
    } else {
      curr[key] = target[key];
    }
  }
}

/**
 * Wraps api.net for a mounted game instance with snapshot throttling, input streaming, and cleanup.
 */
export function createCoopSession(api, handlers = {}) {
  const net = api?.net ?? null;
  let remoteInput = { move: 0, up: false, down: false };
  let lastSnapshotAt = 0;
  let lastInputSig = '';
  let lastInputAt = 0;
  let wasConnected = Boolean(net?.getSnapshot().connected);

  function getRole() {
    if (!net) return 'local';
    const snap = net.getSnapshot();
    if (snap.mode !== 'online') return 'local';
    return snap.role === 'guest' ? 'guest' : 'host';
  }

  function isConnected() {
    return Boolean(net?.getSnapshot().connected);
  }

  function isGuest() {
    return getRole() === 'guest';
  }

  function isHost() {
    return getRole() === 'host';
  }

  function sendSnapshot(data, { immediate = false } = {}) {
    if (!net || !isHost() || !isConnected()) return false;
    const now = performance.now();
    const interval =
      net.getSnapshot().transport === 'relay' ? RELAY_SNAPSHOT_INTERVAL_MS : SNAPSHOT_INTERVAL_MS;
    if (!immediate && now - lastSnapshotAt < interval) {
      return false;
    }
    lastSnapshotAt = now;
    return net.sendPacket({ t: 'snap', d: data }, { droppable: !immediate });
  }

  function sendFx(name, data = {}) {
    if (!net || !isHost() || !isConnected()) return false;
    return net.sendPacket({ t: 'fx', name, data });
  }

  function sendAction(name, data = {}) {
    if (!net || !isGuest() || !isConnected()) return false;
    return net.sendPacket({ t: 'act', name, data });
  }

  function syncGuestInput(inputObj) {
    if (!net || !isGuest() || !isConnected()) return false;
    const now = performance.now();
    const sig = `${inputObj.move}|${inputObj.up ? 1 : 0}|${inputObj.down ? 1 : 0}`;
    const hasActivity = inputObj.move !== 0 || inputObj.up || inputObj.down;
    if (sig === lastInputSig && (!hasActivity || now - lastInputAt < INPUT_KEEPALIVE_MS)) {
      return false;
    }
    lastInputSig = sig;
    lastInputAt = now;
    return net.sendPacket({
      t: 'in',
      d: { move: inputObj.move, up: Boolean(inputObj.up), down: Boolean(inputObj.down) }
    });
  }

  const unsubs = [];
  if (net) {
    unsubs.push(
      net.onMessage((msg) => {
        const role = getRole();
        if (role === 'host') {
          if (msg.t === 'in' && msg.d) {
            remoteInput = {
              move: Math.max(-1, Math.min(1, Number(msg.d.move) || 0)),
              up: Boolean(msg.d.up),
              down: Boolean(msg.d.down)
            };
          } else if (msg.t === 'act' && msg.name) {
            handlers.onAction?.(msg.name, msg.data ?? {});
          }
        } else if (role === 'guest') {
          if (msg.t === 'snap' && msg.d) {
            handlers.onSnapshot?.(msg.d);
          } else if (msg.t === 'fx' && msg.name) {
            handlers.onFx?.(msg.name, msg.data ?? {});
          }
        }
      })
    );

    unsubs.push(
      net.onStatus((snap) => {
        if (!snap.connected) {
          remoteInput = { move: 0, up: false, down: false };
          lastInputSig = '';
        }
        if (snap.connected && !wasConnected && snap.role === 'host') {
          handlers.onPeerReady?.();
        }
        wasConnected = snap.connected;
        handlers.onRoleChange?.(snap);
      })
    );
  }

  return {
    getRole,
    isConnected,
    isHost,
    isGuest,
    getRemoteInput() {
      return remoteInput;
    },
    resolve(keys) {
      return resolveControls(keys, getRole(), remoteInput);
    },
    mapKey(code) {
      return mapKeyToPlayerAction(code, getRole());
    },
    sendSnapshot,
    sendFx,
    sendAction,
    syncGuestInput,
    destroy() {
      for (const unsub of unsubs) unsub();
    }
  };
}
