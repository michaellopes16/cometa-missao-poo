import test from 'node:test';
import assert from 'node:assert/strict';
import { MUSIC_TRACKS, musicVolume, shuffledTracks } from '../lib/music';
import { translate } from '../lib/i18n';
import { readFileSync } from 'node:fs';

test('playlist visits all songs once per cycle, without repeating at the boundary', () => {
  for (const r of [0, .2, .55, .99]) {
    for (let previous = 0; previous < MUSIC_TRACKS.length; previous++) {
      const cycle = shuffledTracks(previous, () => r);
      assert.equal(new Set(cycle).size, MUSIC_TRACKS.length);
      assert.notEqual(cycle[0], previous);
      assert.deepEqual([...cycle].sort(), [0, 1, 2]);
    }
  }
  assert.notDeepEqual(shuffledTracks(undefined, () => 0), shuffledTracks(undefined, () => .99));
});

test('persisted volume always stays in the audio range, including corrupt preferences', () => {
  for (const value of [undefined, null, {}, NaN, Infinity, 'broken', '']) assert.equal(musicVolume(value), .22);
  assert.equal(musicVolume(-4), 0);
  assert.equal(musicVolume(50), 1);
  assert.equal(musicVolume('0.31'), .31);
  assert.equal(musicVolume(0), 0);
});

test('every original soundtrack is a shipped MP3, not a third-party streaming dependency', () => {
  for (const track of MUSIC_TRACKS) {
    assert.match(track.src, /^\/audio\/[a-z]+\.mp3$/);
    const bytes = readFileSync(`public${track.src}`);
    assert.ok(bytes.length > 100_000 && bytes.length < 600_000);
    assert.equal(bytes.subarray(0, 3).toString(), 'ID3');
  }
});

test('fullscreen and soundtrack controls are localized in all supported languages', () => {
  for (const locale of ['en', 'es', 'it'] as const) {
    for (const source of ['Tela cheia', 'Sair da tela cheia', 'Ativar música', 'Ajustar música', 'Próxima música', 'Trilha da missão', 'Tela e música da partida', 'Modo imersivo: seu navegador mantém a barra de navegação.']) {
      assert.notEqual(translate(source, locale), source);
    }
  }
});
