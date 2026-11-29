/**
 * Starter template for adding a new native 2-player module game to Two-Player Anthology.
 *
 * 1. Copy this folder to `games/<your-slug>/`.
 * 2. Keep pure game rules in `games/<your-slug>/logic.js` and test them with `node --test`.
 * 3. Implement `mount(container, api)` and clean up all listeners/timers/rAF in `unmount()`.
 * 4. Register the game in `src/core/registry.js`.
 */
export function mount(container, api) {
  let p1 = 0;
  let p2 = 0;

  container.innerHTML = `
    <div style="display:flex;gap:14px;justify-content:center;align-items:center;padding:32px;flex-wrap:wrap;">
      <button type="button" class="btn" data-role="p1-tap">P1 +1</button>
      <button type="button" class="btn" data-role="p2-tap">P2 +1</button>
    </div>
  `;

  function sync() {
    api.setHud({
      scoreLabel: api.lang === 'ru' ? 'Игрок 1' : 'Player 1',
      scoreValue: p1,
      bestLabel: api.lang === 'ru' ? 'Игрок 2' : 'Player 2',
      bestValue: p2,
      statusText: `${p1} : ${p2}`
    });
  }

  function onP1() {
    p1 += 1;
    api.audio.playScore();
    sync();
  }

  function onP2() {
    p2 += 1;
    api.audio.playScore();
    sync();
  }

  const p1Btn = container.querySelector('[data-role="p1-tap"]');
  const p2Btn = container.querySelector('[data-role="p2-tap"]');
  p1Btn.addEventListener('click', onP1);
  p2Btn.addEventListener('click', onP2);
  sync();

  return {
    restart() {
      p1 = 0;
      p2 = 0;
      sync();
    },
    unmount() {
      p1Btn.removeEventListener('click', onP1);
      p2Btn.removeEventListener('click', onP2);
    }
  };
}
