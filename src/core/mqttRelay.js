const DEFAULT_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt'
];

function encodeRemainingLength(len) {
  const out = [];
  let n = len;
  do {
    let digit = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) digit |= 0x80;
    out.push(digit);
  } while (n > 0);
  return out;
}

function encodeUtf8String(str) {
  const bytes = new TextEncoder().encode(str);
  return [(bytes.length >> 8) & 0xff, bytes.length & 0xff, ...bytes];
}

export function buildConnectPacket(clientId) {
  const body = [
    ...encodeUtf8String('MQTT'),
    0x04, // MQTT 3.1.1
    0x02, // Clean session
    0x00,
    0x3c, // Keepalive 60s
    ...encodeUtf8String(clientId)
  ];
  return new Uint8Array([0x10, ...encodeRemainingLength(body.length), ...body]);
}

export function buildSubscribePacket(packetId, topics) {
  const body = [(packetId >> 8) & 0xff, packetId & 0xff];
  for (const topic of topics) {
    body.push(...encodeUtf8String(topic), 0x00);
  }
  return new Uint8Array([0x82, ...encodeRemainingLength(body.length), ...body]);
}

export function buildPublishPacket(topic, payloadText) {
  const tBytes = encodeUtf8String(topic);
  const pBytes = new TextEncoder().encode(payloadText);
  const remLen = tBytes.length + pBytes.length;
  const header = [0x30, ...encodeRemainingLength(remLen)];
  const out = new Uint8Array(header.length + remLen);
  out.set(header, 0);
  out.set(tBytes, header.length);
  out.set(pBytes, header.length + tBytes.length);
  return out;
}

/**
 * Parses as many complete MQTT packets as possible from a byte buffer.
 * @param {Uint8Array} buf
 * @returns {{ packets: Array<{ type: number, flags: number, body: Uint8Array }>, rest: Uint8Array }}
 */
export function parseMqttPackets(buf) {
  const packets = [];
  let offset = 0;

  while (offset + 2 <= buf.length) {
    const first = buf[offset];
    let idx = offset + 1;
    let mult = 1;
    let remLen = 0;
    let completeHeader = false;

    for (let k = 0; k < 4; k++) {
      if (idx >= buf.length) break;
      const b = buf[idx++];
      remLen += (b & 0x7f) * mult;
      mult *= 128;
      if ((b & 0x80) === 0) {
        completeHeader = true;
        break;
      }
    }

    if (!completeHeader || idx + remLen > buf.length) {
      break;
    }

    packets.push({
      type: (first >> 4) & 0x0f,
      flags: first & 0x0f,
      body: buf.subarray(idx, idx + remLen)
    });
    offset = idx + remLen;
  }

  return {
    packets,
    rest: offset === 0 ? buf : buf.subarray(offset)
  };
}

export function decodePublishBody(flags, body) {
  if (body.length < 2) return null;
  const topicLen = (body[0] << 8) | body[1];
  let pos = 2 + topicLen;
  if (pos > body.length) return null;
  const topic = new TextDecoder().decode(body.subarray(2, pos));
  const qos = (flags >> 1) & 0x03;
  if (qos > 0) pos += 2;
  if (pos > body.length) return null;
  const text = new TextDecoder().decode(body.subarray(pos));
  return { topic, text };
}

/**
 * Connects to a public MQTT-over-WSS broker with automatic broker fallback.
 */
export function createMqttRelay({
  clientId,
  topics,
  onMessage,
  onReady,
  brokers = DEFAULT_BROKERS,
  WebSocketImpl = typeof WebSocket !== 'undefined' ? WebSocket : null
}) {
  let closed = false;
  let ready = false;
  let ws = null;
  let brokerIdx = 0;
  let rxBuffer = new Uint8Array(0);
  let connectTimer = null;
  let pingTimer = null;
  const outbox = [];
  let pendingInput = null;

  function clearTimers() {
    if (connectTimer !== null) {
      clearTimeout(connectTimer);
      connectTimer = null;
    }
    if (pingTimer !== null) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
  }

  function appendBytes(chunk) {
    const next = new Uint8Array(rxBuffer.length + chunk.length);
    next.set(rxBuffer, 0);
    next.set(chunk, rxBuffer.length);
    rxBuffer = next;
  }

  function flushOutbox() {
    if (!ready || !ws || ws.readyState !== 1) return;
    if (pendingInput) {
      outbox.push(pendingInput);
      pendingInput = null;
    }
    while (outbox.length > 0) {
      const { topic, text } = outbox.shift();
      try {
        ws.send(buildPublishPacket(topic, text));
      } catch {
        break;
      }
    }
  }

  function tryNextBroker() {
    if (closed || !WebSocketImpl) return;
    clearTimers();
    if (ws) {
      try {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        ws.close();
      } catch {
        // Ignore
      }
      ws = null;
    }

    if (brokerIdx >= brokers.length) {
      brokerIdx = 0;
    }
    const url = brokers[brokerIdx++];
    ready = false;
    rxBuffer = new Uint8Array(0);

    try {
      const sock = new WebSocketImpl(url, 'mqtt');
      sock.binaryType = 'arraybuffer';
      ws = sock;

      connectTimer = setTimeout(() => {
        if (!ready && !closed && ws === sock) {
          tryNextBroker();
        }
      }, 3800);

      sock.onopen = () => {
        if (closed || ws !== sock) return;
        sock.send(buildConnectPacket(clientId));
      };

      sock.onmessage = (e) => {
        if (closed || ws !== sock) return;
        const data = e.data instanceof ArrayBuffer ? new Uint8Array(e.data) : new Uint8Array(e.data);
        appendBytes(data);
        const parsed = parseMqttPackets(rxBuffer);
        rxBuffer = parsed.rest;

        for (const pkt of parsed.packets) {
          if (pkt.type === 2) {
            // CONNACK
            sock.send(buildSubscribePacket(1, topics));
          } else if (pkt.type === 9) {
            // SUBACK
            clearTimeout(connectTimer);
            connectTimer = null;
            ready = true;
            pingTimer = setInterval(() => {
              if (ws === sock && sock.readyState === 1) {
                try {
                  sock.send(new Uint8Array([0xc0, 0x00]));
                } catch {
                  // Ignore
                }
              }
            }, 25000);
            flushOutbox();
            onReady?.();
          } else if (pkt.type === 3) {
            // PUBLISH
            const decoded = decodePublishBody(pkt.flags, pkt.body);
            if (decoded) {
              onMessage?.(decoded.topic, decoded.text);
            }
          }
        }
      };

      sock.onerror = () => {
        if (!closed && !ready && ws === sock) {
          tryNextBroker();
        }
      };

      sock.onclose = () => {
        if (!closed && ws === sock) {
          ready = false;
          clearTimers();
          setTimeout(() => {
            if (!closed) tryNextBroker();
          }, 900);
        }
      };
    } catch {
      tryNextBroker();
    }
  }

  if (WebSocketImpl && brokers.length > 0) {
    tryNextBroker();
  }

  function publish(topic, text, { droppable = false, input = false } = {}) {
    if (closed) return false;
    if (!ready || !ws || ws.readyState !== 1) {
      // A release must replace a queued press even when the event queue is full.
      if (input) {
        pendingInput = { topic, text };
        return true;
      }
      if (!droppable && outbox.length < 32) outbox.push({ topic, text });
      return false;
    }
    if (droppable && ws.bufferedAmount > 4096) return false;
    try {
      ws.send(buildPublishPacket(topic, text));
      return true;
    } catch {
      return false;
    }
  }

  function close() {
    closed = true;
    ready = false;
    clearTimers();
    outbox.length = 0;
    pendingInput = null;
    if (ws) {
      try {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        ws.close();
      } catch {
        // Ignore
      }
      ws = null;
    }
  }

  return {
    publish,
    close,
    isReady: () => ready
  };
}
