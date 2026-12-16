const { itemSchema, toFieldErrors } = require('../../src/validation/schemas');

const valid = { name: 'Milk', category: 'dairy', location: 'fridge', quantity: 2, expiryDate: '2026-12-20' };

function errorsFor(schema, input) {
  const { error } = schema.validate(input);
  return error ? toFieldErrors(error.details) : {};
}

describe('itemSchema', () => {
  test('accepts a valid item, trims text and applies defaults', () => {
    const { value, error } = itemSchema.validate({ ...valid, name: '  Milk  ', quantity: undefined, extra: 'x' });
    expect(error).toBeUndefined();
    expect(value).toEqual({ ...valid, quantity: 1, notes: null });
  });

  test('reports every invalid field at once with readable messages', () => {
    const errors = errorsFor(itemSchema, { name: '', category: 'sweets', location: 'garage', quantity: 0 });
    expect(errors).toEqual({
      name: 'Name is not allowed to be empty',
      category: 'Choose a category from the list.',
      location: 'Choose where the item is kept.',
      quantity: 'Quantity must be greater than or equal to 1',
      expiryDate: 'Expiry date is required',
    });
  });
});
