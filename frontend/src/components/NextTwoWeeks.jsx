// what expires on each of the next 14 days. only days with something on them
// are listed. the grouping comes from the expiry-utils library (groupByExpiryDay)
// through the API's dashboard endpoint
import { Card, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { formatDate } from '../labels';

function dayName(day) {
  if (day.offset === 0) return 'Today';
  if (day.offset === 1) return 'Tomorrow';
  return formatDate(day.date, { weekday: 'short', day: 'numeric', month: 'short' });
}

export default function NextTwoWeeks({ timeline, soonDays = 3 }) {
  const days = timeline.days.filter((day) => day.items.length > 0);
  return (
    <Card as="section" aria-labelledby="next-two-weeks">
      <Card.Header className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h2 id="next-two-weeks" className="h5 mb-0">
          The next two weeks
        </h2>
        <span className="small">
          {timeline.overdue > 0 && (
            <Link to="/items?status=expired" className="me-3">
              {timeline.overdue} already expired
            </Link>
          )}
          {timeline.later > 0 && <span className="text-body-secondary">{timeline.later} more after that</span>}
        </span>
      </Card.Header>
      {days.length === 0 ? (
        <Card.Body className="text-body-secondary">Nothing expires in the next two weeks.</Card.Body>
      ) : (
        <ListGroup variant="flush" as="ul">
          {days.map((day) => (
            <ListGroup.Item as="li" key={day.date} className="d-flex flex-wrap gap-2 align-items-baseline">
              <span className="fw-semibold" style={{ minWidth: '7.5rem' }}>
                {dayName(day)}
                {day.offset <= soonDays && (
                  <span className="text-body-secondary fw-normal ms-2">(soon)</span>
                )}
              </span>
              <span>
                {day.items.map((item, index) => (
                  <span key={item.id}>
                    {index > 0 && ', '}
                    <Link to={`/items/${item.id}/edit`}>{item.name}</Link>
                  </span>
                ))}
              </span>
            </ListGroup.Item>
          ))}
        </ListGroup>
      )}
    </Card>
  );
}
