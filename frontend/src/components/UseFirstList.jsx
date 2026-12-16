import { ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import LocationLabel from './LocationLabel';
import StatusBadge from './StatusBadge';

// the items to use (or check) first, most urgent at the top
export default function UseFirstList({ items }) {
  if (items.length === 0) {
    return (
      <p className="text-body-secondary mb-0 p-3">
        <strong>Nothing needs using up right now.</strong> Items show up here 3 days before they expire.
      </p>
    );
  }
  return (
    <ListGroup variant="flush" as="ul">
      {items.map((item) => (
        <ListGroup.Item as="li" key={item.id} className="d-flex justify-content-between align-items-center gap-3">
          <div>
            <Link to={`/items/${item.id}/edit`} className="fw-semibold">
              {item.name}
            </Link>
            {item.quantity > 1 && <span className="text-body-secondary"> ×{item.quantity}</span>}
            <span className="item-sub">
              <LocationLabel location={item.location} />, {item.expiryText}
            </span>
          </div>
          <StatusBadge status={item.status} />
        </ListGroup.Item>
      ))}
    </ListGroup>
  );
}
