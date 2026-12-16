import { Col, Form, Nav, Row } from 'react-bootstrap';
import { LOCATION_INFO, LOCATIONS, STATUS_INFO } from '../labels';

// filters for the item list. values live in the URL, so links like /items?status=expired work
export default function ItemFilters({ filters, onChange }) {
  const update = (key) => (event) => onChange({ ...filters, [key]: event.target.value });

  return (
    <div>
      <Nav
        variant="tabs"
        activeKey={filters.location || 'all'}
        onSelect={(key) => onChange({ ...filters, location: key === 'all' ? '' : key })}
        aria-label="Filter by location"
      >
        <Nav.Item>
          <Nav.Link eventKey="all">All</Nav.Link>
        </Nav.Item>
        {LOCATIONS.map((location) => (
          <Nav.Item key={location}>
            <Nav.Link eventKey={location}>
              {LOCATION_INFO[location].label}
            </Nav.Link>
          </Nav.Item>
        ))}
      </Nav>
      <Row className="g-2 mt-2" as="form" role="search" onSubmit={(event) => event.preventDefault()}>
        <Col sm={6} md={5}>
          <Form.Label htmlFor="filter-search" className="visually-hidden">
            Search
          </Form.Label>
          <Form.Control
            id="filter-search"
            type="search"
            placeholder="Search by name"
            value={filters.search}
            onChange={update('search')}
          />
        </Col>
        <Col xs={6} sm={3} md={3}>
          <Form.Label htmlFor="filter-status" className="visually-hidden">
            Status
          </Form.Label>
          <Form.Select id="filter-status" value={filters.status} onChange={update('status')}>
            <option value="">Any status</option>
            {Object.entries(STATUS_INFO).map(([status, info]) => (
              <option key={status} value={status}>
                {info.label}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col xs={6} sm={3} md={4}>
          <Form.Label htmlFor="filter-sort" className="visually-hidden">
            Sort
          </Form.Label>
          <Form.Select id="filter-sort" value={filters.sort} onChange={update('sort')}>
            <option value="urgency">Most urgent first</option>
            <option value="name">Name A–Z</option>
            <option value="newest">Recently added</option>
          </Form.Select>
        </Col>
      </Row>
    </div>
  );
}
