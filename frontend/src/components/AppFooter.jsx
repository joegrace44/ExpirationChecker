import { Container } from 'react-bootstrap';

export default function AppFooter() {
  return (
    <footer className="border-top bg-body py-3 small text-body-secondary">
      <Container>
        Suggested dates are based on published food storage guidance and err on the early side, so always check the
        label.
      </Container>
    </footer>
  );
}
