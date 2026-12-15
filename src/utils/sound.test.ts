import assert from 'node:assert/strict';
import test from 'node:test';
import { isLobbyMusicScreen, midiToFreq, soundEngine } from './sound.ts';

test('isLobbyMusicScreen enables music only for lobby UI screens', () => {
  assert.equal(isLobbyMusicScreen('title'), true);
  assert.equal(isLobbyMusicScreen('quick-setup'), true);
  assert.equal(isLobbyMusicScreen('tournament-setup'), true);

  assert.equal(isLobbyMusicScreen('quick-play'), false);
  assert.equal(isLobbyMusicScreen('tournament-play'), false);
});

test('midiToFreq converts standard MIDI notes accurately', () => {
  assert.equal(midiToFreq(69), 440);
  assert.equal(Math.round(midiToFreq(60) * 100) / 100, 261.63);
  assert.equal(midiToFreq(81), 880);
});

test('soundEngine handles lobby music state safely without browser AudioContext', () => {
  soundEngine.setLobbyMusicActive(true);
  assert.equal(soundEngine.isLobbyMusicActive(), true);
  soundEngine.setMuted(true);
  assert.equal(soundEngine.isMuted(), true);
  soundEngine.setMuted(false);
  assert.equal(soundEngine.isMuted(), false);
  soundEngine.setLobbyMusicActive(false);
  assert.equal(soundEngine.isLobbyMusicActive(), false);
});
