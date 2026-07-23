import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { getDeckFields, parseStoredDecks, sampleCards, validateDeck } from '../src/deck.js';

const validDeck = {
  _title: 'term',
  _blur: ['answer'],
  cards: [
    { term: 'one', answer: '一' },
    { term: 'two', answer: '二', note: 'extra field' },
  ],
};

test('validates a deck and includes fields found on later cards', () => {
  const result = validateDeck(validDeck);
  assert.deepEqual(result.fields, ['term', 'answer', 'note']);
  assert.equal(result.titleField, 'term');
});

test('rejects empty cards and unknown configuration fields', () => {
  assert.throws(() => validateDeck({ cards: [] }), /non-empty array/);
  assert.throws(
    () => validateDeck({ ...validDeck, _blur: ['missing'] }),
    /unknown field/,
  );
});

test('samples without changing the source array', () => {
  const source = [1, 2, 3, 4];
  assert.deepEqual(sampleCards(source, 2, () => 0), [2, 3]);
  assert.deepEqual(source, [1, 2, 3, 4]);
});

test('restores only valid uploaded decks', () => {
  const serialized = JSON.stringify([
    { id: 'valid', name: 'Valid', data: validDeck },
    { id: 'invalid', name: 'Invalid', data: { cards: [] } },
  ]);
  assert.deepEqual(parseStoredDecks(serialized).map(({ id }) => id), ['valid']);
});

test('collects a stable union of card fields', () => {
  assert.deepEqual(getDeckFields([{ a: 1 }, { b: 2, a: 3 }]), ['a', 'b']);
});

test('validates the complete built-in vocabulary deck', async () => {
  const raw = await readFile(new URL('../vocabulary_learning.json', import.meta.url), 'utf8');
  const result = validateDeck(JSON.parse(raw));
  assert.equal(result.cards.length, 2751);
  assert.equal(result.titleField, 'word');
});
