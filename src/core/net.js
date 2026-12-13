import { createMqttRelay } from './mqttRelay.js';

const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const DEFAULT_NTFY_BASE = 'https://ntfy.sh';
const DEFAULT_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' }
];
const ICE_GATHER_TIMEOUT_MS = 2200;

/**
 * Generates a short human-readable 6-character room code.
 * @param {() => number} [rng]
 * @returns {string}
 */
export function generateRoomCode(rng = Math.random) {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ROOM_ALPHABET[Math.floor(rng() * ROOM_ALPHABET.length)];
  }
  return out;
}

/**
 * Normalizes user-entered room codes.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeRoomCode(raw = '') {
  return String(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function transformStreamBytes(bytes, streamCtor) {
  const cs = new streamCtor('deflate-raw');
  const writer = cs.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const buf = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(buf);
}

/**
 * Encodes a WebRTC offer/answer payload into a compact copyable string.
 * @param {{ kind: 'offer' | 'answer', sdp: { type: string, sdp: string } }} payload
 * @returns {Promise<string>}
 */
export async function encodeSignalCode(payload) {
  const rawBytes = new TextEncoder().encode(JSON.stringify(payload));
  if (typeof CompressionStream === 'function' && typeof Response === 'function') {
    try {
      const compressed = await transformStreamBytes(rawBytes, CompressionStream);
      return `GA1.${bytesToBase64Url(compressed)}`;
    } catch {
      // Fall back to uncompressed base64url below
    }
  }
  return `GA0.${bytesToBase64Url(rawBytes)}`;
}

/**
 * Decodes a compact WebRTC signal code back into { kind, sdp }.
 * @param {string} rawCode
 * @returns {Promise<{ kind: 'offer' | 'answer', sdp: { type: string, sdp: string } }>}
 */
export async function decodeSignalCode(rawCode) {
  const code = String(rawCode || '').trim();
  let bytes;
  if (code.startsWith('GA1.')) {
    if (typeof DecompressionStream !== 'function' || typeof Response !== 'function') {
      throw new Error('DecompressionStream is not supported in this browser');
    }
    bytes = await transformStreamBytes(base64UrlToBytes(code.slice(4)), DecompressionStream);
  } else if (code.startsWith('GA0.')) {
    bytes = base64UrlToBytes(code.slice(4));
  } else {
    throw new Error('Invalid signal code format');
  }

  const parsed = JSON.parse(new TextDecoder().decode(bytes));
  if (!parsed || !parsed.sdp || typeof parsed.sdp.sdp !== 'string' || typeof parsed.sdp.type !== 'string') {
    throw new Error('Invalid SDP payload');
  }
  return parsed;
}

function makePeerId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 12);
  }
  return Math.random().toString(36).slice(2, 12);
}

function getDefaultRtcCtor() {
  return (
    globalThis.RTCPeerConnection ??
    globalThis.webkitRTCPeerConnection ??
    globalThis.mozRTCPeerConnection ??
    null
  );
}

function waitForIceGathering(pc, timeoutMs = ICE_GATHER_TIMEOUT_MS) {
  if (pc.iceGatheringState === 'complete') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      pc.removeEventListener('icegatheringstatechange', onState);
      pc.removeEventListener('icecandidate', onCand);
      resolve();
    };
    const onState = () => {
      if (pc.iceGatheringState === 'complete') finish();
    };
    const onCand = (e) => {
      if (!e.candidate) finish();
    };
    const timer = setTimeout(finish, timeoutMs);
    pc.addEventListener('icegatheringstatechange', onState);
    pc.addEventListener('icecandidate', onCand);
  });
}

/**
 * Unified room bus combining BroadcastChannel (same browser), MQTT over WSS (internet relay & signaling),
 * and optional ntfy.sh SSE/POST for signaling backup.
 */
function createRoomBus(roomCode, peerId, role, { onSignal, onPacket, onMqttReady }, deps = {}) {
  const sigTopic = `ga2p/v1/${roomCode}/sig`;
  const rxPktTopic = `ga2p/v1/${roomCode}/${role === 'host' ? 'g' : 'h'}`;
  const txPktTopic = `ga2p/v1/${roomCode}/${role === 'host' ? 'h' : 'g'}`;
  const bcName = `ga2p-v1-${roomCode}`;
  const ntfyTopic = `ga2p-v1-${roomCode}`;
  const ntfyBase = deps.ntfyBase ?? DEFAULT_NTFY_BASE;

  const BroadcastImpl =
    deps.BroadcastChannelImpl ?? (typeof BroadcastChannel !== 'undefined' ? BroadcastChannel : null);
  const EventSourceImpl =
    deps.EventSourceImpl !== undefined
      ? deps.EventSourceImpl
      : typeof EventSource !== 'undefined'
        ? EventSource
        : null;
  const fetchImpl =
    deps.fetchImpl !== undefined
      ? deps.fetchImpl
      : typeof fetch !== 'undefined'
        ? fetch.bind(globalThis)
        : null;
  const WebSocketImpl =
    deps.WebSocketImpl !== undefined
      ? deps.WebSocketImpl
      : deps.disableMqtt
        ? null
        : typeof WebSocket !== 'undefined'
          ? WebSocket
          : null;

  let closed = false;
  let bc = null;
  let es = null;
  let mqtt = null;
  const seenSigIds = new Set();

  function handleSignal(msg) {
    if (closed || !msg || msg.from === peerId) return;
    if (msg.target && msg.target !== peerId) return;
    const dedupeKey = `${msg.kind}:${msg.from}:${msg.seq ?? ''}`;
    if (seenSigIds.has(dedupeKey)) return;
    seenSigIds.add(dedupeKey);
    onSignal?.(msg);
  }

  function handlePacket(env) {
    if (closed || !env || env.from === peerId || !env.d) return;
    onPacket?.(env.d);
  }

  if (BroadcastImpl) {
    try {
      bc = new BroadcastImpl(bcName);
      bc.onmessage = (e) => {
        const msg = e.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.ch === 'sig') handleSignal(msg.body);
        else if (msg.ch === 'pkt' && msg.to === role) handlePacket(msg.body);
      };
    } catch {
      bc = null;
    }
  }

  if (WebSocketImpl) {
    mqtt = createMqttRelay({
      clientId: `ga2p_${peerId}_${Math.random().toString(36).slice(2, 6)}`,
      topics: [sigTopic, rxPktTopic],
      WebSocketImpl,
      brokers: deps.brokers,
      onReady() {
        if (!closed) onMqttReady?.();
      },
      onMessage(topic, text) {
        if (closed) return;
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch {
          return;
        }
        if (topic === sigTopic) handleSignal(parsed);
        else if (topic === rxPktTopic) handlePacket(parsed);
      }
    });
  }

  if (EventSourceImpl) {
    try {
      es = new EventSourceImpl(`${ntfyBase}/${encodeURIComponent(ntfyTopic)}/sse?since=all`);
      es.onmessage = (e) => {
        try {
          const envelope = JSON.parse(e.data);
          if (envelope.event !== 'message' || typeof envelope.message !== 'string') return;
          handleSignal(JSON.parse(envelope.message));
        } catch {
          // Ignore malformed relay messages
        }
      };
    } catch {
      es = null;
    }
  }

  function closeSignalingOnly() {
    if (es) {
      try {
        es.close();
      } catch {
        // Ignore
      }
      es = null;
    }
  }

  async function publishSignal(payload) {
    if (closed) return;
    const msg = { v: 1, ...payload, from: peerId };
    if (bc) {
      try {
        bc.postMessage({ ch: 'sig', body: msg });
      } catch {
        // Ignore
      }
    }
    if (mqtt) {
      mqtt.publish(sigTopic, JSON.stringify(msg));
    }
    if (fetchImpl) {
      try {
        await fetchImpl(`${ntfyBase}/${encodeURIComponent(ntfyTopic)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg)
        });
      } catch {
        // Ignore offline/rate-limited ntfy
      }
    }
  }

  function publishPacket(packet, droppable) {
    if (closed) return false;
    const targetRole = role === 'host' ? 'guest' : 'host';
    const env = { from: peerId, d: packet };
    let sent = false;
    if (bc) {
      try {
        bc.postMessage({ ch: 'pkt', to: targetRole, body: env });
        sent = true;
      } catch {
        // Ignore
      }
    }
    if (mqtt && mqtt.publish(txPktTopic, JSON.stringify(env), { droppable, input: packet.t === 'in' })) {
      sent = true;
    }
    return sent;
  }

  function close() {
    closed = true;
    closeSignalingOnly();
    if (bc) {
      try {
        bc.close();
      } catch {
        // Ignore
      }
      bc = null;
    }
    if (mqtt) {
      mqtt.close();
      mqtt = null;
    }
  }

  return {
    publishSignal,
    publishPacket,
    closeSignalingOnly,
    close,
    hasLiveChannel: () => Boolean(bc || mqtt?.isReady())
  };
}

/**
 * Manages the online session state exposed to both UI and game modules.
 * Supports WebRTC DataChannel with automatic WebSocket-MQTT + BroadcastChannel relay fallback.
 */
export function createNetManager(deps = {}) {
  const RTCPeerImpl =
    deps.RTCPeerConnectionImpl !== undefined ? deps.RTCPeerConnectionImpl : getDefaultRtcCtor();
  const iceServers = deps.iceServers ?? DEFAULT_ICE_SERVERS;

  const peerId = makePeerId();
  let mode = 'local'; // 'local' | 'online'
  let role = 'local'; // 'local' | 'host' | 'guest'
  let status = 'idle'; // 'idle' | 'creating' | 'waiting' | 'joining' | 'connected' | 'disconnected' | 'error'
  let transport = 'none'; // 'none' | 'webrtc' | 'relay'
  let roomCode = '';
  let errorCode = '';
  let pingMs = null;

  let pc = null;
  let dc = null;
  let frames = null;
  let sentFrame = 0;
  let receivedFrame = 0;
  let bus = null;
  let cachedOffer = null;
  let generation = 0;
  let seqCounter = 0;
  let helloTimer = null;
  let rtcTimer = null;
  let rtcPeer = null;
  const localIce = [];
  const remoteIce = [];
  let pingTimer = null;
  let lastPongAt = 0;

  const statusListeners = new Set();
  const messageListeners = new Set();

  function isConnected() {
    if (status !== 'connected') return false;
    if (transport === 'webrtc') return dc?.readyState === 'open';
    if (transport === 'relay') return Boolean(bus);
    return false;
  }

  function getSnapshot() {
    return {
      mode,
      role,
      status,
      transport,
      roomCode,
      errorCode,
      pingMs,
      connected: isConnected(),
      rtcSupported: Boolean(RTCPeerImpl)
    };
  }

  function emitStatus() {
    const snap = getSnapshot();
    for (const fn of statusListeners) {
      fn(snap);
    }
  }

  function clearTimers() {
    clearTimeout(rtcTimer);
    rtcTimer = null;
    if (helloTimer !== null) {
      clearInterval(helloTimer);
      helloTimer = null;
    }
    if (pingTimer !== null) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
  }

  function closeRtcOnly() {
    rtcPeer = null;
    localIce.length = remoteIce.length = 0;
    if (frames) {
      frames.onmessage = null;
      frames.close();
      frames = null;
    }
    if (dc) {
      try {
        dc.onopen = null;
        dc.onclose = null;
        dc.onerror = null;
        dc.onmessage = null;
        dc.close();
      } catch {
        // Ignore
      }
      dc = null;
    }
    if (pc) {
      try {
        pc.onconnectionstatechange = null;
        pc.ondatachannel = null;
        pc.onicecandidate = null;
        pc.close();
      } catch {
        // Ignore
      }
      pc = null;
    }
  }

  function teardownConnection() {
    generation++;
    sentFrame = receivedFrame = 0;
    clearTimers();
    closeRtcOnly();
    if (bus) {
      bus.close();
      bus = null;
    }
    transport = 'none';
    cachedOffer = null;
    pingMs = null;
    lastPongAt = 0;
  }

  function handleIncomingPacket(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'ping') {
      // Older guests treat every incoming channel as the main game channel.
      if (msg.frames && role === 'host' && transport === 'webrtc' && !frames) {
        try {
          bindDataChannel(pc.createDataChannel('frames', { ordered: false, maxRetransmits: 0 }));
        } catch {
          // Keep using the reliable channel if a second stream is unavailable.
        }
      }
      sendPacket({ t: 'pong', ts: msg.ts });
      return;
    }
    if (msg.t === 'pong' && typeof msg.ts === 'number') {
      lastPongAt = Date.now();
      pingMs = Math.max(1, Math.round((lastPongAt - msg.ts) * 0.5));
      emitStatus();
      return;
    }
    if (msg.t === 'bye') {
      if (mode === 'online' && status === 'connected') {
        status = 'disconnected';
        clearTimers();
        emitStatus();
      }
      return;
    }
    // Reliable resets and transient updates share a single snapshot timeline.
    if (msg.t === 'snap' && Number.isSafeInteger(msg.frame)) {
      if (msg.frame <= receivedFrame) return;
      receivedFrame = msg.frame;
      delete msg.frame;
    }
    for (const fn of messageListeners) {
      fn(msg);
    }
  }

  function startPingLoop() {
    if (pingTimer !== null) clearInterval(pingTimer);
    lastPongAt = Date.now();
    pingTimer = setInterval(() => {
      if (isConnected()) {
        sendPacket({ t: 'ping', ts: Date.now(), frames: role === 'guest' });
      }
    }, 2000);
    sendPacket({ t: 'ping', ts: Date.now(), frames: role === 'guest' });
  }

  // The room SDP already contains the first batch of addresses. STUN may
  // finish much later, even after the other peer has applied that SDP.
  function roomDescription(conn) {
    conn.onicecandidate = ({ candidate }) => {
      if (conn !== pc || !candidate || status === 'connected') return;
      localIce.push(candidate.toJSON?.() ?? candidate);
      flushIce();
    };
    const { type, sdp } = conn.localDescription;
    return { type, sdp };
  }

  function flushIce() {
    if (!rtcPeer || !bus || !pc) return;
    for (const candidate of localIce.splice(0)) {
      bus.publishSignal({ kind: 'ice', target: rtcPeer, candidate, seq: ++seqCounter });
    }
    if (!pc.remoteDescription) return;
    for (const msg of remoteIce.splice(0)) {
      if (msg.from === rtcPeer) pc.addIceCandidate(msg.candidate).catch(() => {});
    }
  }

  function receiveIce(msg) {
    if (!pc || !msg.candidate || remoteIce.length >= 64) return;
    if (rtcPeer && rtcPeer !== msg.from) return;
    remoteIce.push(msg);
    flushIce();
  }

  function requestRelay(target) {
    if (!bus || status !== 'joining') return;
    bus.publishSignal({ kind: 'answer', mode: 'relay', target, seq: ++seqCounter });
    activateRelayConnection();
  }

  function activateRelayConnection() {
    if (status === 'connected' && transport === 'webrtc') return;
    closeRtcOnly();
    bus?.closeSignalingOnly();
    transport = 'relay';
    status = 'connected';
    errorCode = '';
    clearTimers();
    startPingLoop();
    emitStatus();
  }

  function readChannelMessage(e) {
    let msg;
    try {
      msg = JSON.parse(e.data);
    } catch {
      return;
    }
    handleIncomingPacket(msg);
  }

  function bindDataChannel(channel) {
    if (channel.label === 'frames') {
      frames = channel;
      frames.onmessage = readChannelMessage;
      return;
    }
    dc = channel;
    dc.onopen = () => {
      transport = 'webrtc';
      status = 'connected';
      errorCode = '';
      clearTimers();
      if (bus) {
        bus.close();
        bus = null;
      }
      startPingLoop();
      emitStatus();
    };
    dc.onclose = () => {
      if (mode === 'online' && status === 'connected' && transport === 'webrtc') {
        status = 'disconnected';
        clearTimers();
        emitStatus();
      }
    };
    dc.onerror = () => {
      if (mode === 'online' && status !== 'connected' && !bus) {
        status = 'error';
        errorCode = 'channelError';
        emitStatus();
      }
    };
    dc.onmessage = readChannelMessage;
  }

  function createPeerConnection() {
    if (!RTCPeerImpl) {
      throw new Error('WebRTC is not supported in this browser');
    }
    const conn = new RTCPeerImpl({ iceServers });
    conn.onconnectionstatechange = () => {
      if (conn !== pc) return;
      if (conn.connectionState === 'failed' || conn.connectionState === 'closed') {
        if (mode === 'online' && status === 'connected' && transport === 'webrtc') {
          status = 'disconnected';
          clearTimers();
          emitStatus();
        }
      }
    };
    return conn;
  }

  function sendPacket(packet, { droppable = false } = {}) {
    if (!isConnected()) return false;
    if (packet.t === 'snap') packet = { ...packet, frame: ++sentFrame };
    if (transport === 'webrtc') {
      const channel = droppable && frames?.readyState === 'open' ? frames : dc;
      if (droppable && channel.bufferedAmount > (channel === dc ? 4096 : 0)) return false;
      try {
        channel.send(JSON.stringify(packet));
        return true;
      } catch {
        return false;
      }
    }
    if (transport === 'relay' && bus) {
      return bus.publishPacket(packet, droppable);
    }
    return false;
  }

  function setMode(nextMode) {
    if (nextMode !== 'local' && nextMode !== 'online') return;
    if (nextMode === 'local') {
      if (isConnected()) sendPacket({ t: 'bye' });
      teardownConnection();
      mode = 'local';
      role = 'local';
      status = 'idle';
      roomCode = '';
      errorCode = '';
      emitStatus();
      return;
    }
    mode = 'online';
    if (role === 'local') {
      role = 'host';
      status = 'idle';
    }
    emitStatus();
  }

  async function hostRoom(customCode = '') {
    teardownConnection();
    mode = 'online';
    role = 'host';
    roomCode = normalizeRoomCode(customCode) || generateRoomCode(deps.rng);
    errorCode = '';
    status = 'creating';
    emitStatus();

    const tryInitRtcOffer = async () => {
      let conn;
      if (!RTCPeerImpl) return null;
      try {
        conn = pc = createPeerConnection();
        bindDataChannel(conn.createDataChannel('game', { ordered: true }));
        await conn.setLocalDescription(await conn.createOffer());
        await waitForIceGathering(conn, deps.iceTimeoutMs ?? 350);
        if (conn !== pc) return null;
        return { kind: 'offer', mode: 'rtc', sdp: roomDescription(conn) };
      } catch {
        if (conn === pc) closeRtcOnly();
        return null;
      }
    };

    const attempt = generation;
    const offer = await tryInitRtcOffer();
    if (attempt !== generation) return getSnapshot();
    cachedOffer = offer ?? { kind: 'offer', mode: 'relay' };

    bus = createRoomBus(
      roomCode,
      peerId,
      'host',
      {
        onMqttReady() {
          if (status !== 'connected' && cachedOffer) {
            seqCounter += 1;
            bus?.publishSignal({ ...cachedOffer, seq: seqCounter });
          }
        },
        async onSignal(msg) {
          if (status === 'connected') return;
          if (msg.kind === 'ice') return receiveIce(msg);
          if (msg.kind === 'hello' && cachedOffer) {
            const replyOffer = msg.rtc === false ? { kind: 'offer', mode: 'relay' } : cachedOffer;
            seqCounter += 1;
            bus?.publishSignal({ ...replyOffer, target: msg.from, seq: seqCounter });
          } else if (msg.kind === 'answer') {
            if (msg.mode === 'relay') {
              seqCounter += 1;
              bus?.publishSignal({ kind: 'ready', mode: 'relay', target: msg.from, seq: seqCounter });
              activateRelayConnection();
              return;
            }
            if (msg.sdp && pc && pc.signalingState === 'have-local-offer') {
              try {
                const conn = pc;
                await conn.setRemoteDescription(msg.sdp);
                if (pc !== conn) return;
                rtcPeer = msg.from;
                flushIce();
              } catch {
                // Ignore invalid/duplicate answer
              }
            }
          } else if (msg.kind === 'ready' && msg.mode === 'relay') {
            activateRelayConnection();
          }
        },
        onPacket: handleIncomingPacket
      },
      deps
    );

    seqCounter += 1;
    bus.publishSignal({ ...cachedOffer, seq: seqCounter });

    if (status !== 'connected') {
      status = 'waiting';
      emitStatus();
    }
    return getSnapshot();
  }

  async function joinRoom(rawCode) {
    const normalized = normalizeRoomCode(rawCode);
    if (normalized.length < 4) {
      status = 'error';
      errorCode = 'invalidRoom';
      emitStatus();
      return getSnapshot();
    }

    teardownConnection();
    mode = 'online';
    role = 'guest';
    roomCode = normalized;
    errorCode = '';
    status = 'joining';
    emitStatus();

    let handledOffer = false;

    const sendHello = () => {
      if (!bus || handledOffer || status === 'connected') return;
      seqCounter += 1;
      bus.publishSignal({ kind: 'hello', rtc: Boolean(RTCPeerImpl), seq: seqCounter });
    };

    bus = createRoomBus(
      roomCode,
      peerId,
      'guest',
      {
        onMqttReady() {
          sendHello();
        },
        async onSignal(msg) {
          if (status === 'connected') return;
          if (msg.kind === 'ice') return receiveIce(msg);
          if (msg.kind === 'ready' && msg.mode === 'relay') {
            activateRelayConnection();
            return;
          }
          if (handledOffer) return;
          if (msg.kind === 'offer') {
            handledOffer = true;

            if (msg.mode === 'relay' || !RTCPeerImpl || !msg.sdp) {
              requestRelay(msg.from);
              return;
            }

            let conn;
            try {
              conn = pc = createPeerConnection();
              rtcPeer = msg.from;
              conn.ondatachannel = (e) => bindDataChannel(e.channel);
              await conn.setRemoteDescription(msg.sdp);
              if (conn !== pc) return;
              flushIce();
              await conn.setLocalDescription(await conn.createAnswer());
              await waitForIceGathering(conn, deps.iceTimeoutMs ?? 350);
              if (conn !== pc || !bus) return;
              const answer = roomDescription(conn);
              rtcTimer = setTimeout(() => {
                if (pc === conn) requestRelay(msg.from);
              }, deps.rtcTimeoutMs ?? 8000);
              bus.publishSignal({
                kind: 'answer', mode: 'rtc', sdp: answer, target: msg.from, seq: ++seqCounter
              });
            } catch {
              if (!conn || conn === pc) requestRelay(msg.from);
            }
          }
        },
        onPacket: handleIncomingPacket
      },
      deps
    );

    sendHello();
    helloTimer = setInterval(sendHello, 2200);
    return getSnapshot();
  }

  /**
   * Manual serverless Offer creation (fallback when relay servers are unavailable).
   */
  async function createManualOffer() {
    teardownConnection();
    mode = 'online';
    role = 'host';
    roomCode = '';
    errorCode = '';
    status = 'creating';
    emitStatus();

    try {
      pc = createPeerConnection();
      const channel = pc.createDataChannel('game', { ordered: true });
      bindDataChannel(channel);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIceGathering(pc, deps.iceTimeoutMs ?? ICE_GATHER_TIMEOUT_MS);

      status = 'waiting';
      emitStatus();
      return encodeSignalCode({ kind: 'offer', sdp: pc.localDescription });
    } catch (err) {
      teardownConnection();
      status = 'error';
      errorCode = RTCPeerImpl ? 'hostFailed' : 'noWebRTC';
      emitStatus();
      throw err;
    }
  }

  /**
   * Manual serverless Guest step: accepts Host's offer code, returns Answer code.
   */
  async function acceptManualOffer(offerCode) {
    const parsed = await decodeSignalCode(offerCode);
    if (parsed.kind !== 'offer' && parsed.sdp.type !== 'offer') {
      throw new Error('Expected an offer code');
    }
    teardownConnection();
    mode = 'online';
    role = 'guest';
    roomCode = '';
    errorCode = '';
    status = 'joining';
    emitStatus();

    try {
      pc = createPeerConnection();
      pc.ondatachannel = (e) => {
        bindDataChannel(e.channel);
      };

      await pc.setRemoteDescription(parsed.sdp);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await waitForIceGathering(pc, deps.iceTimeoutMs ?? ICE_GATHER_TIMEOUT_MS);
      return encodeSignalCode({ kind: 'answer', sdp: pc.localDescription });
    } catch (err) {
      teardownConnection();
      status = 'error';
      errorCode = RTCPeerImpl ? 'joinFailed' : 'noWebRTC';
      emitStatus();
      throw err;
    }
  }

  /**
   * Manual serverless Host completion: accepts Guest's answer code.
   */
  async function acceptManualAnswer(answerCode) {
    if (!pc || role !== 'host') {
      throw new Error('No pending host offer');
    }
    const parsed = await decodeSignalCode(answerCode);
    if (parsed.kind !== 'answer' && parsed.sdp.type !== 'answer') {
      throw new Error('Expected an answer code');
    }
    await pc.setRemoteDescription(parsed.sdp);
  }

  function disconnect() {
    if (isConnected()) sendPacket({ t: 'bye' });
    teardownConnection();
    if (mode === 'online') {
      status = 'idle';
      roomCode = '';
      errorCode = '';
      emitStatus();
    }
  }

  function onStatus(fn) {
    statusListeners.add(fn);
    return () => statusListeners.delete(fn);
  }

  function onMessage(fn) {
    messageListeners.add(fn);
    return () => messageListeners.delete(fn);
  }

  return {
    getSnapshot,
    setMode,
    hostRoom,
    joinRoom,
    createManualOffer,
    acceptManualOffer,
    acceptManualAnswer,
    disconnect,
    sendPacket,
    onStatus,
    onMessage
  };
}
