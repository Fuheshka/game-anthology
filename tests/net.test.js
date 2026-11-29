import test from 'node:test';
import assert from 'node:assert/strict';

import { buildGameHash, parseRoomFromHash, parseRoute } from '../src/core/router.js';
import {
  createNetManager,
  decodeSignalCode,
  encodeSignalCode,
  generateRoomCode,
  normalizeRoomCode
} from '../src/core/net.js';
import {
  buildConnectPacket,
  buildPublishPacket,
  buildSubscribePacket,
  decodePublishBody,
  parseMqttPackets
} from '../src/core/mqttRelay.js';
import {
  createCoopSession,
  isInputFocused,
  mapKeyToPlayerAction,
  resolveControls
} from '../src/core/coopSession.js';

function createMockNetworkEnv() {
  const channels = new Map();

  class MockBroadcastChannel {
    constructor(name) {
      this.name = name;
      this.onmessage = null;
      if (!channels.has(name)) channels.set(name, new Set());
      channels.get(name).add(this);
    }
    postMessage(data) {
      for (const peer of channels.get(this.name) ?? []) {
        if (peer !== this && typeof peer.onmessage === 'function') {
          queueMicrotask(() => peer.onmessage({ data }));
        }
      }
    }
    close() {
      channels.get(this.name)?.delete(this);
    }
  }

  class MockDataChannel {
    constructor(label) {
      this.label = label;
      this.readyState = 'connecting';
      this.bufferedAmount = 0;
      this.peer = null;
      this.onopen = null;
      this.onclose = null;
      this.onerror = null;
      this.onmessage = null;
    }
    send(data) {
      if (this.readyState !== 'open' || !this.peer || this.peer.readyState !== 'open') {
        throw new Error('Channel not open');
      }
      queueMicrotask(() => {
        this.peer.onmessage?.({ data });
      });
    }
    close() {
      if (this.readyState === 'closed') return;
      this.readyState = 'closed';
      this.onclose?.();
      if (this.peer && this.peer.readyState !== 'closed') {
        this.peer.readyState = 'closed';
        this.peer.onclose?.();
      }
    }
  }

  const pendingOffers = new Map();

  class MockRTCPeerConnection {
    constructor() {
      this.iceGatheringState = 'complete';
      this.signalingState = 'stable';
      this.connectionState = 'new';
      this.localDescription = null;
      this.remoteDescription = null;
      this.ondatachannel = null;
      this.onconnectionstatechange = null;
      this._dc = null;
      this._remotePc = null;
      this._listeners = new Map();
    }
    addEventListener(ev, fn) {
      if (!this._listeners.has(ev)) this._listeners.set(ev, new Set());
      this._listeners.get(ev).add(fn);
    }
    removeEventListener(ev, fn) {
      this._listeners.get(ev)?.delete(fn);
    }
    createDataChannel(label) {
      this._dc = new MockDataChannel(label);
      return this._dc;
    }
    async createOffer() {
      return { type: 'offer', sdp: `v=0\r\no=- ${Math.random()} 2 IN IP4 127.0.0.1\r\n` };
    }
    async createAnswer() {
      return { type: 'answer', sdp: `v=0\r\no=- ${Math.random()} 2 IN IP4 127.0.0.1\r\n` };
    }
    async setLocalDescription(desc) {
      this.localDescription = desc;
      if (desc.type === 'offer') {
        this.signalingState = 'have-local-offer';
        pendingOffers.set(desc.sdp, this);
      } else {
        this.signalingState = 'stable';
      }
    }
    async setRemoteDescription(desc) {
      this.remoteDescription = desc;
      if (desc.type === 'offer') {
        this.signalingState = 'have-remote-offer';
        this._remotePc = pendingOffers.get(desc.sdp) ?? null;
      } else if (desc.type === 'answer') {
        this.signalingState = 'stable';
        // Connect data channels between host (this) and guest
        for (const pc of pendingOffers.values()) {
          if (pc._remotePc === this || this._dc) {
            // Find the guest pc that referenced our offer
          }
        }
        const hostPc = this;
        const guestPc = [...pendingOffers.values()].find((p) => p !== hostPc && p._remotePc === hostPc);
        // Actually guestPc wasn't added to pendingOffers, store reverse ref on offer setRemoteDescription:
      }
    }
    close() {
      this.connectionState = 'closed';
      this._dc?.close();
    }
  }

  // Track guest->host pairing cleanly
  const offerToGuest = new Map();
  const origSetRemote = MockRTCPeerConnection.prototype.setRemoteDescription;
  MockRTCPeerConnection.prototype.setRemoteDescription = async function (desc) {
    await origSetRemote.call(this, desc);
    if (desc.type === 'offer' && this._remotePc) {
      offerToGuest.set(this._remotePc, this);
    } else if (desc.type === 'answer') {
      const guestPc = offerToGuest.get(this);
      if (guestPc && this._dc) {
        const guestDc = new MockDataChannel(this._dc.label);
        this._dc.peer = guestDc;
        guestDc.peer = this._dc;
        this.connectionState = 'connected';
        guestPc.connectionState = 'connected';
        queueMicrotask(() => {
          guestPc.ondatachannel?.({ channel: guestDc });
          this._dc.readyState = 'open';
          guestDc.readyState = 'open';
          this._dc.onopen?.();
          guestDc.onopen?.();
        });
      }
    }
  };

  return {
    BroadcastChannelImpl: MockBroadcastChannel,
    RTCPeerConnectionImpl: MockRTCPeerConnection,
    EventSourceImpl: null,
    fetchImpl: null,
    disableMqtt: true,
    iceTimeoutMs: 10
  };
}

test('router parses room query params and preserves route compatibility', () => {
  assert.deepEqual(parseRoute('#/game/dont-drop?room=K7M4P2'), {
    view: 'game',
    gameId: 'dont-drop'
  });
  assert.equal(parseRoomFromHash('#/game/dont-drop?room=k7m4-p2'), 'K7M4P2');
  assert.equal(parseRoomFromHash('#/game/dont-drop'), null);
  assert.equal(buildGameHash('dont-drop'), '#/game/dont-drop');
  assert.equal(buildGameHash('dont-drop', { room: 'ABC123' }), '#/game/dont-drop?room=ABC123');
});

test('room codes and compressed manual signal codes round-trip cleanly', async () => {
  const code = generateRoomCode(() => 0);
  assert.equal(code.length, 6);
  assert.equal(normalizeRoomCode(' ab-12_cd '), 'AB12CD');

  const payload = {
    kind: 'offer',
    sdp: { type: 'offer', sdp: 'v=0\r\no=- 123 2 IN IP4 127.0.0.1\r\ns=-\r\n' }
  };
  const encoded = await encodeSignalCode(payload);
  assert.ok(encoded.startsWith('GA1.') || encoded.startsWith('GA0.'));
  const decoded = await decodeSignalCode(encoded);
  assert.deepEqual(decoded, payload);

  await assert.rejects(() => decodeSignalCode('INVALID'), /Invalid signal code/);
});

test('netManager connects host and guest via room code and manual codes', async () => {
  const deps = createMockNetworkEnv();
  const host = createNetManager({ ...deps, rng: () => 0.1 });
  const guest = createNetManager(deps);

  const guestMsgs = [];
  const hostMsgs = [];
  guest.onMessage((m) => guestMsgs.push(m));
  host.onMessage((m) => hostMsgs.push(m));

  const hostSnap = await host.hostRoom('TEST99');
  assert.equal(hostSnap.roomCode, 'TEST99');
  assert.equal(hostSnap.role, 'host');

  await guest.joinRoom('test99');

  // Allow microtask signaling + DataChannel open to settle
  await new Promise((r) => setTimeout(r, 30));

  assert.equal(host.getSnapshot().connected, true);
  assert.equal(guest.getSnapshot().connected, true);

  host.sendPacket({ t: 'snap', d: { x: 42 } });
  guest.sendPacket({ t: 'act', name: 'jump' });
  await new Promise((r) => setTimeout(r, 20));

  assert.deepEqual(guestMsgs, [{ t: 'snap', d: { x: 42 } }]);
  assert.deepEqual(hostMsgs, [{ t: 'act', name: 'jump' }]);

  host.setMode('local');
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(host.getSnapshot().mode, 'local');
  assert.equal(host.getSnapshot().connected, false);
  guest.disconnect();

  // Manual code handshake
  const offerCode = await host.createManualOffer();
  const answerCode = await guest.acceptManualOffer(offerCode);
  await host.acceptManualAnswer(answerCode);
  await new Promise((r) => setTimeout(r, 25));

  assert.equal(host.getSnapshot().connected, true);
  assert.equal(guest.getSnapshot().connected, true);
  host.setMode('local');
  guest.setMode('local');
});

test('coopSession maps shared-keyboard vs online host/guest controls and syncs state', async () => {
  // Local mode: WASD -> P1, Arrows -> P2
  const localCtrl = resolveControls({ KeyD: true, ArrowLeft: true, ArrowDown: true }, 'local');
  assert.equal(localCtrl.p1Move, 1);
  assert.equal(localCtrl.p2Move, -1);
  assert.equal(localCtrl.p2Down, true);

  // Online Host: both WASD and Arrows control P1; P2 comes from remoteInput
  const hostCtrl = resolveControls({ ArrowRight: true }, 'host', { move: -1, down: true });
  assert.equal(hostCtrl.p1Move, 1);
  assert.equal(hostCtrl.p2Move, -1);
  assert.equal(hostCtrl.p2Down, true);

  // Online Guest: both WASD and Arrows map to P2
  const guestCtrl = resolveControls({ KeyA: true, KeyW: true }, 'guest');
  assert.equal(guestCtrl.p2Move, -1);
  assert.equal(guestCtrl.p2Up, true);
  assert.deepEqual(mapKeyToPlayerAction('KeyW', 'guest'), { player: 'p2', action: 'up' });
  assert.deepEqual(mapKeyToPlayerAction('ArrowUp', 'host'), { player: 'p1', action: 'up' });
  assert.equal(mapKeyToPlayerAction('Space', 'host'), null);
  assert.deepEqual(mapKeyToPlayerAction('Space', 'guest'), { player: 'p2', action: 'fire' });
  assert.equal(isInputFocused({ target: { tagName: 'INPUT' } }), true);
  assert.equal(isInputFocused({ target: { tagName: 'CANVAS' } }), false);

  // Live session sync between host and guest
  const deps = createMockNetworkEnv();
  const hostNet = createNetManager(deps);
  const guestNet = createNetManager(deps);

  let peerReadyFired = false;
  const hostActions = [];
  const guestSnaps = [];
  const guestFx = [];

  const hostSession = createCoopSession(
    { net: hostNet },
    {
      onPeerReady() {
        peerReadyFired = true;
        hostSession.sendSnapshot({ score: 10 }, { immediate: true });
      },
      onAction(name, data) {
        hostActions.push({ name, data });
      }
    }
  );

  const guestSession = createCoopSession(
    { net: guestNet },
    {
      onSnapshot(d) {
        guestSnaps.push(d);
      },
      onFx(name, data) {
        guestFx.push({ name, data });
      }
    }
  );

  await hostNet.hostRoom('COOP42');
  await guestNet.joinRoom('COOP42');
  await new Promise((r) => setTimeout(r, 30));

  assert.equal(peerReadyFired, true);
  assert.deepEqual(guestSnaps, [{ score: 10 }]);

  guestSession.syncGuestInput({ move: 1, up: false, down: true });
  guestSession.sendAction('jump');
  hostSession.sendFx('win', { stars: 3 });
  await new Promise((r) => setTimeout(r, 25));

  assert.deepEqual(hostSession.getRemoteInput(), { move: 1, up: false, down: true });
  assert.deepEqual(hostActions, [{ name: 'jump', data: {} }]);
  assert.deepEqual(guestFx, [{ name: 'win', data: { stars: 3 } }]);

  hostSession.destroy();
  guestSession.destroy();
  hostNet.setMode('local');
  guestNet.setMode('local');
});

test('mqttRelay encodes and parses chunked MQTT 3.1.1 packets', () => {
  const conn = buildConnectPacket('test_client');
  assert.equal((conn[0] >> 4) & 0x0f, 1);

  const sub = buildSubscribePacket(7, ['ga2p/v1/ROOM/sig']);
  assert.equal((sub[0] >> 4) & 0x0f, 8);

  const pub1 = buildPublishPacket('ga2p/v1/ROOM/h', JSON.stringify({ x: 1 }));
  const pub2 = buildPublishPacket('ga2p/v1/ROOM/g', JSON.stringify({ y: 2 }));
  const combined = new Uint8Array(pub1.length + pub2.length);
  combined.set(pub1, 0);
  combined.set(pub2, pub1.length);

  // Feed split across an arbitrary boundary to verify partial packet buffering
  const chunkA = combined.subarray(0, pub1.length + 3);
  const chunkB = combined.subarray(pub1.length + 3);

  const p1 = parseMqttPackets(chunkA);
  assert.equal(p1.packets.length, 1);
  assert.deepEqual(decodePublishBody(p1.packets[0].flags, p1.packets[0].body), {
    topic: 'ga2p/v1/ROOM/h',
    text: '{"x":1}'
  });

  const rem = new Uint8Array(p1.rest.length + chunkB.length);
  rem.set(p1.rest, 0);
  rem.set(chunkB, p1.rest.length);
  const p2 = parseMqttPackets(rem);
  assert.equal(p2.packets.length, 1);
  assert.equal(p2.rest.length, 0);
  assert.deepEqual(decodePublishBody(p2.packets[0].flags, p2.packets[0].body), {
    topic: 'ga2p/v1/ROOM/g',
    text: '{"y":2}'
  });
});

test('netManager falls back seamlessly to relay when WebRTC is unavailable', async () => {
  const baseDeps = createMockNetworkEnv();
  const hostNoRtc = createNetManager({ ...baseDeps, RTCPeerConnectionImpl: null });
  const guestWithRtc = createNetManager(baseDeps);

  const hostMsgs = [];
  const guestMsgs = [];
  hostNoRtc.onMessage((m) => hostMsgs.push(m));
  guestWithRtc.onMessage((m) => guestMsgs.push(m));

  const hostSnap = await hostNoRtc.hostRoom('REL123');
  assert.equal(hostSnap.status, 'waiting');
  assert.equal(hostSnap.errorCode, '');

  await guestWithRtc.joinRoom('REL123');
  await new Promise((r) => setTimeout(r, 30));

  assert.equal(hostNoRtc.getSnapshot().connected, true);
  assert.equal(hostNoRtc.getSnapshot().transport, 'relay');
  assert.equal(guestWithRtc.getSnapshot().connected, true);
  assert.equal(guestWithRtc.getSnapshot().transport, 'relay');

  hostNoRtc.sendPacket({ t: 'snap', d: { ok: true } });
  guestWithRtc.sendPacket({ t: 'act', name: 'jump' });
  await new Promise((r) => setTimeout(r, 20));

  assert.deepEqual(guestMsgs, [{ t: 'snap', d: { ok: true } }]);
  assert.deepEqual(hostMsgs, [{ t: 'act', name: 'jump' }]);

  hostNoRtc.setMode('local');
  guestWithRtc.setMode('local');
});
