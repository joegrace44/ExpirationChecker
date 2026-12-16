import { Form } from 'react-bootstrap';

// a labelled form control that shows the API's validation message for that
// field underneath it. children replace the default <Form.Control>
export default function FormField({ id, label, error, hint, optional, children, ...controlProps }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <Form.Group className="mb-3" controlId={id}>
      <Form.Label>
        {label}
        {optional && <span className="text-body-secondary"> (optional)</span>}
      </Form.Label>
      {children ?? <Form.Control isInvalid={Boolean(error)} aria-describedby={describedBy} {...controlProps} />}
      {hint && !error && <Form.Text id={`${id}-hint`}>{hint}</Form.Text>}
      {error && (
        <Form.Control.Feedback type="invalid" id={`${id}-error`} className="d-block">
          {error}
        </Form.Control.Feedback>
      )}
    </Form.Group>
  );
}
