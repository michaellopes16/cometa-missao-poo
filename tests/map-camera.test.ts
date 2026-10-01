import test from 'node:test';
import assert from 'node:assert/strict';
import { WIDTH, HEIGHT, BASE, STATION_POINTS } from '../lib/board';
import { mapCameraSize, mapCameraOrigin } from '../lib/map-camera';
import { translate } from '../lib/i18n';

test('expanded map fills portrait, landscape and square viewports without distorting the world', () => {
  for (const ratio of [390/844, 844/390, 1363/936, 1]) {
    const size=mapCameraSize(ratio,1,true);
    assert.ok(Math.abs(size.width/size.height-ratio)<1e-8);
    assert.ok(size.width<=WIDTH && size.height<=HEIGHT);
    const zoomed=mapCameraSize(ratio,3,true);
    assert.equal(zoomed.width,size.width/3);
    assert.equal(zoomed.height,size.height/3);
  }
});

test('Map all contains every station and the base at any viewport aspect ratio', () => {
  for (const ratio of [390/844,844/390,1]) {
    const size=mapCameraSize(ratio,1,true,true);
    const origin=mapCameraOrigin(BASE,size.width,size.height);
    assert.ok(size.width>=WIDTH && size.height>=HEIGHT);
    for (const p of [BASE,...STATION_POINTS]) {
      assert.ok(p.x>=origin.x && p.x<=origin.x+size.width);
      assert.ok(p.y>=origin.y && p.y<=origin.y+size.height);
    }
  }
});

test('zoomed camera remains bounded; ordinary board preserves its existing aspect', () => {
  const normal=mapCameraSize(390/844,2,false);
  assert.deepEqual(normal,{width:WIDTH/2,height:HEIGHT/2});
  assert.deepEqual(mapCameraSize(NaN,0,true),{width:WIDTH,height:HEIGHT});
  assert.deepEqual(mapCameraOrigin({x:-100,y:-100},800,600),{x:0,y:0});
  assert.deepEqual(mapCameraOrigin({x:10000,y:10000},800,600),{x:WIDTH-800,y:HEIGHT-600});
});

test('map scene controls and queue messages have translations in every language', () => {
  for(const locale of ['en','es','it'] as const) {
    for(const source of ['Sair do mapa ampliado','Mapa e controles da missão','Recolher controles','Abrir controles']) assert.notEqual(translate(source,locale),source);
    assert.ok(!translate('Fila: {n}',locale,{n:3}).includes('{n}'));
    assert.ok(translate('Agora joga {name}',locale,{name:'QA'}).includes('QA'));
  }
});
