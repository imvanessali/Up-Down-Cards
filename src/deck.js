const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export function getDeckFields(cards) {
  return [...new Set(cards.flatMap((card) => Object.keys(card)))]
    .filter((key) => !key.startsWith('_'));
}

export function validateDeck(data) {
  if (!isPlainObject(data)) {
    throw new Error('The deck must be a JSON object.');
  }
  if (!Array.isArray(data.cards) || data.cards.length === 0) {
    throw new Error('"cards" must be a non-empty array.');
  }

  data.cards.forEach((card, index) => {
    if (!isPlainObject(card) || Object.keys(card).length === 0) {
      throw new Error(`Card ${index + 1} must be a non-empty object.`);
    }
  });

  const fields = getDeckFields(data.cards);
  if (fields.length === 0) {
    throw new Error('Cards must contain at least one displayable field.');
  }

  const titleField = data._title ?? fields[0];
  if (typeof titleField !== 'string' || !fields.includes(titleField)) {
    throw new Error('"_title" must name a field used by the cards.');
  }
  const missingTitle = data.cards.findIndex((card) => card[titleField] == null);
  if (missingTitle !== -1) {
    throw new Error(`Card ${missingTitle + 1} is missing the title field "${titleField}".`);
  }

  const blurFields = data._blur ?? fields.filter((field) => field !== titleField);
  if (!Array.isArray(blurFields) || blurFields.some((field) => typeof field !== 'string')) {
    throw new Error('"_blur" must be an array of field names.');
  }
  const unknownBlurField = blurFields.find((field) => !fields.includes(field));
  if (unknownBlurField) {
    throw new Error(`"_blur" references the unknown field "${unknownBlurField}".`);
  }

  return { cards: data.cards, fields, titleField, blurFields };
}

export function sampleCards(cards, limit = 50, random = Math.random) {
  const shuffled = [...cards];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, Math.min(limit, shuffled.length));
}

export function parseStoredDecks(serialized) {
  if (!serialized) return [];
  const parsed = JSON.parse(serialized);
  if (!Array.isArray(parsed)) throw new Error('Saved decks must be an array.');

  return parsed.filter((deck) => {
    if (!isPlainObject(deck) || typeof deck.id !== 'string' || typeof deck.name !== 'string') {
      return false;
    }
    try {
      validateDeck(deck.data);
      return true;
    } catch {
      return false;
    }
  });
}
