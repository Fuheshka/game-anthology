import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { GAMES } from '../src/core/registry.js';
import { renderCartridgeSvg } from '../src/ui/cartridgeArt.js';

test('each catalog card loads its own local illustration', () => {
  for (const game of GAMES) {
    const svg = renderCartridgeSvg(game);
    const path = svg.match(/<image href="([^"]+)"/)?.[1];
    assert.ok(path?.startsWith(`./games/${game.id}/`), game.id);
    assert.ok(statSync(new URL(path, new URL('../', import.meta.url))).size > 0, path);
  }
});

test('both catalog languages show player capacity first', () => {
  for (const game of GAMES) {
    for (const lang of ['ru', 'en']) {
      const capacity = game.format[lang].match(/^(?:\d+–)?(\d+) (?:игрока|players) /);
      assert.equal(Number(capacity?.[1]), game.players, `${game.id} (${lang})`);
    }
  }
});
