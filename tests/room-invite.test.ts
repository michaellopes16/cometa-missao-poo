import test from 'node:test';
import assert from 'node:assert/strict';
import { roomCode, roomInviteUrl, roomProjectionPath, shouldResumeRoom } from '../lib/room-invite';
import { translate } from '../lib/i18n';

test('convites preservam o código comum às arenas e excluem sessões e parâmetros privados', () => {
  const url = new URL(roomInviteUrl('https://cometa-missao-poo.vercel.app/professor?token=SECRET&arena=3#private', 'a1b2c3d4'));
  assert.equal(url.href, 'https://cometa-missao-poo.vercel.app/?sala=A1B2C3D4');
  assert.deepEqual([...url.searchParams.keys()], ['sala']);
  assert.equal(roomProjectionPath('a1b2c3d4'), '/convite?sala=A1B2C3D4');
  assert.equal(roomInviteUrl('http://localhost:3000', 'A1B2C3D4'), 'http://localhost:3000/?sala=A1B2C3D4');
  assert.equal(roomInviteUrl('http://192.168.1.10:3000', 'A1B2C3D4'), 'http://192.168.1.10:3000/?sala=A1B2C3D4');
  assert.equal(roomInviteUrl('https://preview-project.vercel.app', 'A1B2C3D4'), 'https://preview-project.vercel.app/?sala=A1B2C3D4');
});

test('códigos inválidos e conteúdo executável não viram convite', () => {
  for (const value of [null, ['A1B2C3D4'], '', 'A1B2C3D', 'A1B2C3D45', 'ZZZZZZZZ', 'A1B2C3D4&token=SECRET', '<script>']) {
    assert.equal(roomCode(value), null);
  }
  assert.equal(roomCode(' a1b2c3d4 '), 'A1B2C3D4');
  assert.throws(() => roomInviteUrl('javascript:alert(1)', 'A1B2C3D4'));
  assert.throws(() => roomProjectionPath('invalid'));
});

test('QR de outra turma abre a sala convidada; voltar à projeção preserva a sessão da mesma turma', () => {
  assert.equal(shouldResumeRoom('11111111', '22222222'), false);
  assert.equal(shouldResumeRoom('a1b2c3d4', 'A1B2C3D4'), true);
  assert.equal(shouldResumeRoom('11111111', null), true);
  assert.equal(shouldResumeRoom(null, 'A1B2C3D4'), false);
});

test('instruções do convite, projeção e avisos têm versão em todos os idiomas', () => {
  for (const locale of ['en', 'es', 'it'] as const) {
    for (const source of ['Exibir em tela grande', 'Exibir código e QR Code', 'Convite recebido. O código da sala já está preenchido.', 'Voltar à sala', 'QR Code para entrar nesta sala', 'Escaneie o QR Code ou digite este código no jogo.', 'Convite inválido']) {
      assert.notEqual(translate(source, locale), source);
    }
  }
});
