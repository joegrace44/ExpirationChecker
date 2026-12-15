// server-side input validation with Joi (FR3). the allowed categories and
// locations come from the shared expiry-utils library, so the API and the
// front-end can never disagree about them
const Joi = require('joi');
const { CATEGORIES, LOCATIONS, STATUS, addDays, isValidDate, todayIn } = require('@expiration-check/expiry-utils');

const OPTIONS = { abortEarly: false, stripUnknown: true, errors: { wrap: { label: false } } };
const EARLIEST_DATE = '2000-01-01';
const MAX_YEARS_AHEAD = 10;

const isoDate = Joi.string()
  .trim()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((value, helpers) => (isValidDate(value) ? value : helpers.error('date.calendar')))
  .messages({
    'string.pattern.base': '{#label} must be a date in the format YYYY-MM-DD.',
    'date.calendar': '{#label} is not a real date.',
  });

const expiryDate = isoDate
  .custom((value, helpers) => {
    const latest = addDays(todayIn('UTC'), 365 * MAX_YEARS_AHEAD);
    if (value < EARLIEST_DATE) return helpers.error('date.tooEarly');
    if (value > latest) return helpers.error('date.tooLate');
    return value;
  })
  .messages({
    'date.tooEarly': 'Expiry date can’t be before 2000.',
    'date.tooLate': `Expiry date can’t be more than ${MAX_YEARS_AHEAD} years away.`,
  });

const itemSchema = Joi.object({
  name: Joi.string().trim().min(1).max(80).required().label('Name'),
  category: Joi.string()
    .valid(...CATEGORIES)
    .required()
    .label('Category')
    .messages({ 'any.only': 'Choose a category from the list.' }),
  location: Joi.string()
    .valid(...LOCATIONS)
    .required()
    .label('Location')
    .messages({ 'any.only': 'Choose where the item is kept.' }),
  quantity: Joi.number().integer().min(1).max(999).default(1).label('Quantity'),
  expiryDate: expiryDate.empty('').required().label('Expiry date'),
  notes: Joi.string().trim().max(255).allow('', null).empty('').default(null).label('Notes'),
}).options(OPTIONS);

const listQuerySchema = Joi.object({
  location: Joi.string().valid(...LOCATIONS).label('location'),
  category: Joi.string().valid(...CATEGORIES).label('category'),
  status: Joi.string().valid(...Object.values(STATUS)).label('status'),
  search: Joi.string().trim().max(80).allow('').label('search'),
  sort: Joi.string().valid('urgency', 'name', 'newest').default('urgency').label('sort'),
}).options(OPTIONS);

const suggestionQuerySchema = Joi.object({
  category: Joi.string().valid(...CATEGORIES).required().label('category'),
  location: Joi.string().valid(...LOCATIONS).label('location'),
  from: isoDate.label('from'),
}).options(OPTIONS);

const alertSettingsSchema = Joi.object({
  enabled: Joi.boolean().strict().required().label('enabled'),
}).options(OPTIONS);

const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().max(4294967295).required().label('id'),
}).options(OPTIONS);

// Joi error details -> { field: "message" } (first message per field)
function toFieldErrors(details) {
  const fields = {};
  for (const detail of details) {
    const key = detail.path.join('.') || '_';
    fields[key] ??= detail.message;
  }
  return fields;
}

module.exports = {
  itemSchema,
  listQuerySchema,
  suggestionQuerySchema,
  alertSettingsSchema,
  idParamSchema,
  toFieldErrors,
};
