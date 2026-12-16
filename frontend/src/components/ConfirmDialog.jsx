import { Button, Modal } from 'react-bootstrap';

// a reusable "Are you sure?" dialog, used before deleting
export default function ConfirmDialog({ show, title, children, confirmLabel = 'Delete', busy, onConfirm, onCancel }) {
  return (
    <Modal show={show} onHide={onCancel} centered aria-labelledby="confirm-title">
      <Modal.Header closeButton>
        <Modal.Title id="confirm-title" as="h2" className="h5">
          {title}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>{children}</Modal.Body>
      <Modal.Footer>
        <Button variant="link" className="text-body" onClick={onCancel}>
          Keep it
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Deleting…' : confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
