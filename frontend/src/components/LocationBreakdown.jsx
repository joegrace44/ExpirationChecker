import { Badge, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { LOCATION_INFO, LOCATIONS } from '../labels';

// how many items are in each place, and how many of those need attention
export default function LocationBreakdown({ byLocation }) {
  return (
    <ListGroup variant="flush">
      {LOCATIONS.map((location) => {
        const counts = byLocation[location] ?? { total: 0, expired: 0, expiringSoon: 0 };
        const attention = counts.expired + counts.expiringSoon;
        return (
          <ListGroup.Item
            key={location}
            action
            as={Link}
            to={`/items?location=${location}`}
            className="d-flex justify-content-between align-items-center"
          >
            <span>
              {LOCATION_INFO[location].label}
            </span>
            <span>
              {attention > 0 && (
                <span className="text-body-secondary me-2">{attention} to check</span>
              )}
              <Badge bg="secondary">{counts.total}</Badge>
            </span>
          </ListGroup.Item>
        );
      })}
    </ListGroup>
  );
}
