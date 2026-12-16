import { Alert, Button, Spinner } from 'react-bootstrap';

// loading spinner and error message used by every page that fetches data
export function Loading({ label = 'Loading' }) {
  return (
    <div className="d-flex align-items-center gap-2 text-body-secondary py-4" role="status">
      <Spinner animation="border" size="sm" aria-hidden="true" /> {label}…
    </div>
  );
}

export function LoadError({ error, onRetry }) {
  return (
    <Alert variant="danger" className="d-flex flex-wrap align-items-center justify-content-between gap-2">
      <span>
        <strong>Couldn’t load this page.</strong> {error.message}
      </span>
      {onRetry && (
        <Button variant="outline-danger" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </Alert>
  );
}
