// turn the daily expiry email on or off (FR5). turning it on subscribes the
// user's email to the SNS topic; SNS then emails them a confirmation link
import { useState } from 'react';
import { Alert, Button, Card, Form } from 'react-bootstrap';
import { useApi } from '../api/ApiContext';
import { useApiData } from '../api/useApiData';

const STATUS_TEXT = {
  off: 'Off. Turn it on to get a short email each morning when something is about to expire.',
  pending: 'Almost there: open the email from AWS Notifications and click “Confirm subscription”.',
  confirmed: 'On. You’ll get an email each morning when something needs using up.',
  none: 'The subscription was removed. Turn alerts off and on again to resubscribe.',
};

export default function AlertSettingsCard() {
  const api = useApi();
  const { data, error, loading, reload } = useApiData(() => api.alertSettings(), [api]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function toggle(event) {
    setBusy(true);
    setMessage(null);
    try {
      await api.setAlerts(event.target.checked);
      await reload();
    } catch (err) {
      setMessage({ variant: 'danger', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function sendNow() {
    setBusy(true);
    setMessage(null);
    try {
      const result = await api.sendAlertNow();
      setMessage({
        variant: 'success',
        text: result.usersNotified
          ? `Sent an email listing ${result.itemsIncluded} item${result.itemsIncluded === 1 ? '' : 's'}.`
          : 'Nothing needs using up right now, so no email was sent.',
      });
    } catch (err) {
      setMessage({ variant: 'danger', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card as="section" aria-labelledby="alerts-title">
      <Card.Header>
        <h2 id="alerts-title" className="h5 mb-0">
          Email alerts
        </h2>
      </Card.Header>
      <Card.Body>
      {loading && !data && <p className="text-body-secondary mb-0">Checking your alert settings…</p>}
      {error && <p className="text-danger mb-0">{error.message}</p>}
      {data && !data.available && (
        <p className="text-body-secondary mb-0">Email alerts aren’t set up on this server yet.</p>
      )}
      {data && data.available && (
        <>
          <Form.Check
            type="switch"
            role="switch"
            id="alerts-switch"
            label={`Email me at ${data.email}`}
            checked={data.enabled}
            onChange={toggle}
            disabled={busy}
          />
          <p className={`small mt-2 ${data.status === 'pending' ? 'fw-semibold' : 'text-body-secondary'}`}>
            {STATUS_TEXT[data.status] ?? STATUS_TEXT.off}
          </p>
          {data.enabled && (
            <Button variant="outline-primary" size="sm" onClick={sendNow} disabled={busy}>
              Send today’s alert now
            </Button>
          )}
        </>
      )}
      {message && (
        <Alert variant={message.variant} className="mt-3 mb-0 py-2">
          {message.text}
        </Alert>
      )}
      </Card.Body>
    </Card>
  );
}
