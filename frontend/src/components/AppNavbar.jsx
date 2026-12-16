import { Container, Nav, Navbar } from 'react-bootstrap';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function AppNavbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/sign-in');
  }

  return (
    <Navbar expand="md" bg="dark" data-bs-theme="dark" collapseOnSelect>
      <Container>
        <Navbar.Brand as={NavLink} to="/">
          Expiration Check
        </Navbar.Brand>
        {user && (
          <>
            <Navbar.Toggle aria-controls="main-nav" />
            <Navbar.Collapse id="main-nav">
              <Nav className="me-auto">
                <Nav.Link as={NavLink} to="/" end>
                  Dashboard
                </Nav.Link>
                <Nav.Link as={NavLink} to="/items" end>
                  All items
                </Nav.Link>
                <Nav.Link as={NavLink} to="/items/new">
                  Add item
                </Nav.Link>
              </Nav>
              <Nav className="align-items-md-center">
                <Navbar.Text className="me-md-3">{user.email}</Navbar.Text>
                <Nav.Link as="button" type="button" onClick={handleSignOut} className="text-start">
                  Sign out
                </Nav.Link>
              </Nav>
            </Navbar.Collapse>
          </>
        )}
      </Container>
    </Navbar>
  );
}
