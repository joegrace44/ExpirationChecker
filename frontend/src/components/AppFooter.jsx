import { Container } from 'react-bootstrap';
import config from '../config';

export default function AppFooter() {
  return (
    <footer className="border-top bg-body py-3 small text-body-secondary">
      <Container>
        Expiration Check (build {config.commit}). Suggested dates are based on published food storage guidance and err on the
        early side, so always check the label.
      </Container>
    </footer>
  );
}
