// Run with: node --test
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { build, hourRows, slots } from '../tools/build.mjs';

const file = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const json = (name) => JSON.parse(file(`content/${name}.json`));
const languages = ['en', 'fr', 'ar'];

function leaves(value, path = '') {
  if (typeof value !== 'object' || value === null) return { [path]: value };
  return Object.assign({}, ...Object.entries(value).map(([k, v]) => leaves(v, `${path}.${k}`)));
}

test('the published pages match the content files', () => {
  for (const [name, text] of Object.entries(build())) assert.equal(file(name), text, `${name} is out of date: run node tools/build.mjs`);
});

test('every language has the same texts and placeholders', () => {
  const english = leaves(json('en'));
  const places = (text) => (String(text).match(/\{\w+\}/g) ?? []).sort();
  for (const code of languages) {
    const other = leaves(json(code));
    assert.deepEqual(Object.keys(other).sort(), Object.keys(english).sort());
    for (const key of Object.keys(english)) {
      assert.ok(String(other[key]).trim(), `${code}${key} is empty`);
      assert.deepEqual(places(other[key]), places(english[key]), `${code}${key}`);
    }
  }
});

test('every dish is complete', () => {
  const tags = Object.keys(json('en').tags);
  for (const course of json('menu')) for (const dish of course.items) {
    assert.ok(dish.price > 0);
    for (const code of languages) assert.ok(dish.name[code] && dish.text[code], JSON.stringify(dish.name));
    for (const tag of dish.tags) assert.ok(tags.includes(tag), tag);
  }
});

test('every local file used by the pages exists', () => {
  for (const [page, folder] of [['index.html', ''], ['fr/index.html', 'fr/'], ['ar/index.html', 'ar/']]) {
    const links = [...file(page).matchAll(/(?:src|href|data-photo)="([^"#:]+)"/g)].map((m) => m[1]);
    const sets = [...file(page).matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(' ')[0]));
    for (const link of [...links, ...sets]) assert.ok(existsSync(new URL(link, new URL(`../${folder}`, import.meta.url))), `${page}: ${link}`);
  }
});

test('days with the same hours are grouped', () => {
  const rows = hourRows({ mon: null, tue: ['18:00', '23:00'], wed: ['18:00', '23:00'], thu: null, fri: null, sat: ['12:00', '24:00'], sun: null });
  assert.deepEqual(rows.map((r) => [r.from, r.to]), [['mon', 'mon'], ['tue', 'wed'], ['thu', 'fri'], ['sat', 'sat'], ['sun', 'sun']]);
});

test('booking times stop before closing', () => {
  assert.deepEqual(slots(['18:00', '20:30'], 30, 90), ['18:00', '18:30', '19:00']);
  assert.equal(slots(['18:00', '24:00'], 30, 90).at(-1), '22:30');
  assert.deepEqual(slots(null, 30, 90), []);
});
