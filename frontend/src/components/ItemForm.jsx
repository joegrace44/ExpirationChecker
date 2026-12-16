// add / edit form for an item. validation happens on the server (Joi); its
// message for each field is shown under that field. the expiry preview and
// the suggested date both come from the expiry-utils library
import { describeExpiry, getExpiryStatus, isValidDate, todayIn } from '@expiration-check/expiry-utils';
import { useState } from 'react';
import { Alert, Button, Col, Form, Row, ToggleButton, ToggleButtonGroup } from 'react-bootstrap';
import { useApi } from '../api/ApiContext';
import { CATEGORIES, CATEGORY_LABELS, LOCATION_INFO, LOCATIONS, STATUS_INFO } from '../labels';
import FormField from './FormField';

const EMPTY = { name: '', category: 'dairy', location: 'fridge', quantity: 1, expiryDate: '', notes: '' };
const BROWSER_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

export default function ItemForm({ initial, submitLabel, onSubmit, onCancel }) {
  const api = useApi();
  const [values, setValues] = useState({ ...EMPTY, ...initial, notes: initial?.notes ?? '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [suggestion, setSuggestion] = useState(null);

  const set = (field) => (event) => setValues((previous) => ({ ...previous, [field]: event.target.value }));

  async function suggest() {
    setSuggestion(null);
    try {
      const result = await api.suggestExpiry({ category: values.category, location: values.location });
      setValues((previous) => ({ ...previous, expiryDate: result.expiryDate }));
      setErrors((previous) => ({ ...previous, expiryDate: undefined }));
      const what = `${CATEGORY_LABELS[values.category].toLowerCase()} in the ${LOCATION_INFO[values.location].label.toLowerCase()}`;
      setSuggestion(
        result.basis === 'category'
          ? `Food storage guidance gives about ${result.days} days for ${what}. Check the label if there is one.`
          : `There's no specific guidance for ${what}, so this is a cautious ${result.days} days. Check the label if there is one.`,
      );
    } catch (err) {
      setSuggestion(`Couldn’t suggest a date: ${err.message}`);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError(null);
    try {
      await onSubmit({ ...values, quantity: values.quantity === '' ? undefined : Number(values.quantity) });
    } catch (err) {
      setErrors(err.fields ?? {});
      setFormError(err.message);
      setSaving(false);
    }
  }

  const today = todayIn(BROWSER_TIME_ZONE);
  // plain text such as "Expiring soon. Expires in 2 days"
  const preview = isValidDate(values.expiryDate)
    ? `${STATUS_INFO[getExpiryStatus(values.expiryDate, { today })].label}. ${describeExpiry(values.expiryDate, { today })}`
    : null;

  return (
    <Form noValidate onSubmit={handleSubmit}>
      {formError && (
        <Alert variant="danger" role="alert">
          <strong>That didn’t save.</strong> {formError}
        </Alert>
      )}
      <FormField
        id="name"
        label="What is it?"
        value={values.name}
        onChange={set('name')}
        error={errors.name}
        placeholder="e.g. Greek yoghurt"
        maxLength={80}
        autoComplete="off"
      />

      <Row className="g-3">
        <Col sm={8}>
          <FormField id="category" label="Category" error={errors.category}>
            <Form.Select value={values.category} onChange={set('category')} isInvalid={Boolean(errors.category)}>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </Form.Select>
          </FormField>
        </Col>
        <Col sm={4}>
          <FormField
            id="quantity"
            label="Quantity"
            type="number"
            min={1}
            max={999}
            value={values.quantity}
            onChange={set('quantity')}
            error={errors.quantity}
          />
        </Col>
      </Row>

      <fieldset className="mb-3">
        <legend className="form-label fs-6">Where is it kept?</legend>
        <ToggleButtonGroup
          type="radio"
          name="location"
          value={values.location}
          onChange={(location) => setValues((previous) => ({ ...previous, location }))}
          className="flex-wrap"
        >
          {LOCATIONS.map((location) => (
            <ToggleButton key={location} id={`location-${location}`} value={location} variant="outline-secondary">
              {LOCATION_INFO[location].label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        {errors.location && <div className="invalid-feedback d-block">{errors.location}</div>}
      </fieldset>

      <FormField id="expiryDate" label="Expiry date" error={errors.expiryDate}>
        <div className="d-flex flex-wrap gap-2">
          <Form.Control
            type="date"
            className="w-auto"
            value={values.expiryDate}
            onChange={set('expiryDate')}
            isInvalid={Boolean(errors.expiryDate)}
            aria-describedby="expiry-preview"
          />
          <Button variant="outline-primary" onClick={suggest} type="button">
            Suggest a date
          </Button>
        </div>
      </FormField>
      <div id="expiry-preview" className="mb-3 small text-body-secondary" aria-live="polite">
        {preview}
        {suggestion && <p className="mb-0 mt-1">{suggestion}</p>}
      </div>

      <FormField
        id="notes"
        label="Notes"
        optional
        as="textarea"
        rows={2}
        value={values.notes}
        onChange={set('notes')}
        error={errors.notes}
        maxLength={255}
        placeholder="e.g. opened on Monday"
      />

      <div className="d-flex gap-2 mt-4">
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </Button>
        <Button variant="link" onClick={onCancel} type="button">
          Cancel
        </Button>
      </div>
    </Form>
  );
}
