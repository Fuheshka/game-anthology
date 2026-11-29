import { normalizeRoomCode } from '../core/net.js';
import { buildGameHash } from '../core/router.js';

/**
 * Renders and wires the online lobby / room status bar inside the game stage.
 */
export function createOnlinePanel({ container, net, getLang, translate, getActiveGameId, audio }) {
  function t(key) {
    return translate(getLang(), key);
  }

  function buildShareUrl(roomCode) {
    const gameId = getActiveGameId();
    if (!gameId || !roomCode) return window.location.href;
    const base = window.location.href.split('#')[0];
    return `${base}${buildGameHash(gameId, { room: roomCode })}`;
  }

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = t('onlineCopied');
      setTimeout(() => {
        if (btn.isConnected) btn.textContent = prev;
      }, 1500);
    } catch {
      // Clipboard API may fail on non-HTTPS without gesture; ignore gracefully
    }
  }

  let manualOfferCode = '';
  let manualAnswerCode = '';

  function render() {
    const snap = net.getSnapshot();
    container.classList.toggle('is-hidden', snap.mode !== 'online');
    if (snap.mode !== 'online') {
      manualOfferCode = '';
      manualAnswerCode = '';
      return;
    }

    if (snap.connected) {
      const roleLabel = snap.role === 'host' ? t('onlineConnectedHost') : t('onlineConnectedGuest');
      const transportTag = snap.transport === 'webrtc' ? 'P2P' : 'Relay';
      const pingText =
        typeof snap.pingMs === 'number' ? `${t('onlinePing')}: ${snap.pingMs} ${t('onlineMs')}` : '';
      container.innerHTML = `
        <div class="online-bar is-connected">
          <div class="online-bar-info">
            <span class="online-dot is-on" aria-hidden="true"></span>
            <strong>${roleLabel}</strong>
            ${snap.roomCode ? `<span class="online-room-chip">${t('onlineRoomLabel')} <code>${snap.roomCode}</code></span>` : ''}
            <span class="online-room-chip">${transportTag}</span>
            ${pingText ? `<span class="online-ping">${pingText}</span>` : ''}
          </div>
          <div class="online-bar-actions">
            <button type="button" class="btn btn-ghost" data-net-action="disconnect">${t('onlineDisconnect')}</button>
          </div>
        </div>
      `;
      return;
    }

    const statusLine = (() => {
      if (snap.errorCode === 'invalidRoom') return t('onlineErrorInvalidRoom');
      if (snap.errorCode === 'noWebRTC') return t('onlineErrorNoWebRTC');
      if (snap.status === 'error') return t('onlineErrorGeneric');
      if (snap.status === 'creating') return t('onlineCreating');
      if (snap.status === 'waiting') return t('onlineWaiting');
      if (snap.status === 'joining') return t('onlineJoining');
      if (snap.status === 'disconnected') return t('onlineDisconnected');
      return '';
    })();

    const statusClass =
      snap.status === 'error' || snap.status === 'disconnected'
        ? 'is-error'
        : snap.status === 'waiting' || snap.status === 'joining' || snap.status === 'creating'
          ? 'is-waiting'
          : '';

    container.innerHTML = `
      <div class="online-lobby">
        <div class="online-cards">
          <div class="online-card">
            <div class="online-card-title">${t('onlineCreateTitle')}</div>
            ${
              snap.roomCode && snap.role === 'host'
                ? `
              <div class="online-code-row">
                <span class="online-room-code">${snap.roomCode}</span>
                <button type="button" class="btn btn-pill" data-net-action="copy-code">${t('onlineCopyCode')}</button>
                <button type="button" class="btn btn-primary" data-net-action="copy-link">${t('onlineCopyLink')}</button>
                <button type="button" class="btn btn-ghost" data-net-action="disconnect">${t('onlineDisconnect')}</button>
              </div>
            `
                : `
              <button type="button" class="btn btn-primary" data-net-action="host" ${snap.status === 'creating' ? 'disabled' : ''}>
                ${t('onlineCreateBtn')}
              </button>
            `
            }
          </div>

          <div class="online-card">
            <div class="online-card-title">${t('onlineJoinTitle')}</div>
            <form class="online-join-form" data-net-form="join">
              <input
                type="text"
                class="online-input"
                data-net-input="room"
                maxlength="12"
                autocomplete="off"
                placeholder="${t('onlineJoinPlaceholder')}"
                value="${snap.role === 'guest' && snap.roomCode ? snap.roomCode : ''}"
              />
              <button type="submit" class="btn btn-primary">${t('onlineJoinBtn')}</button>
              ${
                snap.status === 'joining'
                  ? `<button type="button" class="btn btn-ghost" data-net-action="disconnect">${t('onlineDisconnect')}</button>`
                  : ''
              }
            </form>
          </div>
        </div>

        ${
          statusLine
            ? `<div class="online-status ${statusClass}"><span class="online-dot" aria-hidden="true"></span><span>${statusLine}</span></div>`
            : ''
        }

        ${
          snap.rtcSupported
            ? `
        <details class="online-manual">
          <summary>${t('onlineManualSummary')}</summary>
          <div class="online-manual-grid">
            <div class="online-manual-col">
              <button type="button" class="btn btn-pill" data-net-action="manual-offer">${t('onlineManualOfferBtn')}</button>
              ${
                manualOfferCode
                  ? `
                <textarea class="online-textarea" readonly rows="2" data-net-out="offer">${manualOfferCode}</textarea>
                <div class="online-manual-row">
                  <input type="text" class="online-input" data-net-in="answer" placeholder="${t('onlineManualAnswerPlaceholder')}" />
                  <button type="button" class="btn btn-primary" data-net-action="manual-connect">${t('onlineManualConnectBtn')}</button>
                </div>
              `
                  : ''
              }
            </div>
            <div class="online-manual-col">
              <div class="online-manual-row">
                <input type="text" class="online-input" data-net-in="offer" placeholder="${t('onlineManualOfferPlaceholder')}" />
                <button type="button" class="btn btn-pill" data-net-action="manual-answer">${t('onlineManualAnswerBtn')}</button>
              </div>
              ${
                manualAnswerCode
                  ? `<textarea class="online-textarea" readonly rows="2" data-net-out="answer">${manualAnswerCode}</textarea>`
                  : ''
              }
            </div>
          </div>
        </details>`
            : ''
        }
      </div>
    `;
  }

  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-net-action]');
    if (!btn) return;
    audio.playClick();
    const action = btn.dataset.netAction;

    if (action === 'host') {
      manualOfferCode = '';
      manualAnswerCode = '';
      await net.hostRoom();
    } else if (action === 'disconnect') {
      manualOfferCode = '';
      manualAnswerCode = '';
      net.disconnect();
    } else if (action === 'copy-code') {
      copyText(net.getSnapshot().roomCode, btn);
    } else if (action === 'copy-link') {
      copyText(buildShareUrl(net.getSnapshot().roomCode), btn);
    } else if (action === 'manual-offer') {
      try {
        manualAnswerCode = '';
        manualOfferCode = await net.createManualOffer();
        render();
      } catch {
        // Error state already emitted by net
      }
    } else if (action === 'manual-answer') {
      const input = container.querySelector('[data-net-in="offer"]');
      if (!input) return;
      try {
        manualAnswerCode = await net.acceptManualOffer(input.value);
        render();
      } catch (err) {
        console.error(err);
      }
    } else if (action === 'manual-connect') {
      const input = container.querySelector('[data-net-in="answer"]');
      if (!input) return;
      try {
        await net.acceptManualAnswer(input.value);
      } catch (err) {
        console.error(err);
      }
    }
  });

  container.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-net-form="join"]');
    if (!form) return;
    e.preventDefault();
    audio.playClick();
    const input = form.querySelector('[data-net-input="room"]');
    const code = normalizeRoomCode(input?.value ?? '');
    if (input) input.value = code;
    await net.joinRoom(code);
  });

  return { render };
}
