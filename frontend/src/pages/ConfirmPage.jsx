import { useState } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';

export default function ConfirmPage() {
  const { confirmSignUp, resendCode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email ?? '');
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(location.state?.notice ?? null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await confirmSignUp(email, code);
      navigate('/sign-in', { state: { email: email.trim(), notice: 'Email confirmed. Sign in to continue.' } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function handleResend() {
    setError(null);
    try {
      await resendCode(email);
      setNotice(`We sent a new code to ${email}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthLayout
      title="Check your email"
      intro="Enter the 6-digit code we sent you to confirm your address."
      footer={<Link to="/sign-in">Back to sign in</Link>}
    >
      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      <Form noValidate onSubmit={handleSubmit}>
        <FormField id="email" label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        <FormField
          id="code"
          label="Confirmation code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
        <Button type="submit" variant="primary" className="w-100" disabled={busy}>
          {busy ? 'Confirming…' : 'Confirm email'}
        </Button>
      </Form>
      <Button variant="link" className="mt-2 px-0" onClick={handleResend} disabled={!email}>
        Send a new code
      </Button>
    </AuthLayout>
  );
}
