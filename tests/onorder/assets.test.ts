import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SEED_MENU } from '@shared/menu-seed';
import { foodUrl } from '@/onorder/Food';

function webp(url: string) {
  const bytes = readFileSync('public' + url);
  expect(bytes.toString('ascii', 0, 4), url).toBe('RIFF');
  expect(bytes.readUInt32LE(4) + 8, url).toBe(bytes.length);
  expect(bytes.toString('ascii', 8, 16), url).toMatch(/^WEBPVP8[ LX]$/);
  expect(bytes.readUInt32LE(16), url).toBeLessThanOrEqual(bytes.length - 20);
  return bytes;
}

it('ships distinct photos for every menu item and available set', () => {
  webp('/images/hero.webp');
  expect(SEED_MENU.length).toBeGreaterThanOrEqual(30);
  const photos: Buffer[] = [];
  for (const item of SEED_MENU) {
    const base = '/food/' + item.id;
    expect(item.image).toBe(base + '.webp');
    if (!item.setAvailable) expect(foodUrl(item, true)).toBe(item.image);
    for (const isSet of item.setAvailable ? [false, true] : [false]) {
      const url = foodUrl(item, isSet);
      expect(url).toBe(base + (isSet ? '-set' : '') + '.webp');
      const photo = webp(url);
      expect(photos.some(other => other.equals(photo)), url).toBe(false);
      photos.push(photo);
    }
  }
});

it('preserves uploaded photos even when a store reuses a seed ID', () => {
  const burger = SEED_MENU.find(item => item.setAvailable)!;
  for (const image of ['/uploads/special.webp', 'https://cdn.example.org/special.jpg?v=2']) {
    for (const id of [burger.id, 'store-special']) {
      const item = { ...burger, id, image, storeId: 'local-store' };
      expect(foodUrl(item)).toBe(image);
      expect(foodUrl(item, true)).toBe(image);
    }
  }
});

const frames = `
  idle_01 idle_02 blink greeting smile listening thinking confused confirm success goodbye
  talk_closed talk_small talk_medium talk_open walk_left_01 walk_left_02 walk_right_01 walk_right_02
  point_up point_down point_left point_right point_up_left point_up_right point_down_left point_down_right
  press_left press_right press_up press_down
`.trim().split(/\s+/);

it('indexes every guide frame with consistent anchors and valid target coordinates', () => {
  const metadata = JSON.parse(readFileSync('public/character/metadata.json', 'utf8'));
  expect(Object.keys(metadata).sort()).toEqual([...frames].sort());
  for (const name of frames) {
    const frame = metadata[name];
    expect(frame.center, name).toEqual([0.5, 0.53]);
    expect(frame.feet, name).toEqual([0.5, 0.93]);
    const pointing = /^(point|press)_/.test(name);
    if (pointing) expect(frame.direction, name).toBe(name.slice(6));
    for (const key of ['face', 'bubble', 'fingertip']) {
      const xy = frame[key];
      if (!pointing && key === 'fingertip' && xy === null) continue;
      expect(xy, name + '.' + key).toHaveLength(2);
      for (const n of xy) expect(Number.isFinite(n) && n >= 0 && n <= 1, name + '.' + key).toBe(true);
    }
  }
});

it.each(frames)('%s has a transparent 768px square canvas', name => {
  const bytes = webp('/character/' + name + '.webp');
  // VP8L packs the canvas dimensions and alpha flag into the lossless header.
  if (bytes.toString('ascii', 12, 16) === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    expect([bits & 0x3fff, (bits >>> 14) & 0x3fff, (bits >>> 28) & 1]).toEqual([767, 767, 1]);
  } else {
    expect(bytes.toString('ascii', 12, 16)).toBe('VP8X');
    expect(bytes[20] & 0x10).toBe(0x10);
    expect([bytes.readUIntLE(24, 3), bytes.readUIntLE(27, 3)]).toEqual([767, 767]);
  }
});
