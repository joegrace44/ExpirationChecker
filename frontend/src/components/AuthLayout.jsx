import { Card, Col, Row } from 'react-bootstrap';

// shared layout for the sign-in, sign-up and confirmation pages: one centred card
export default function AuthLayout({ title, intro, children, footer }) {
  return (
    <Row className="justify-content-center">
      <Col md={7} lg={5}>
        <Card className="shadow-sm">
          <Card.Body className="p-4">
            <h1 className="h3 mb-2">{title}</h1>
            {intro && <p className="text-body-secondary">{intro}</p>}
            {children}
          </Card.Body>
          {footer && <Card.Footer className="text-body-secondary">{footer}</Card.Footer>}
        </Card>
        <p className="text-center text-body-secondary small mt-3">
          Expiration Check keeps track of food expiry dates and emails you before things go off.
        </p>
      </Col>
    </Row>
  );
}
