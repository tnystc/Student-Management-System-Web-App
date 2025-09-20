import React from 'react';
import { Navbar, Nav, Button, Container } from 'react-bootstrap';
import { useAuth } from '../../contexts/AuthContext';
import { LinkContainer } from 'react-router-bootstrap';

const AppNavbar = () => {
  const { user, logout, isAuthenticated } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <Navbar bg="primary" variant="dark" expand="lg">
      <Container>
        <LinkContainer to="/">
          <Navbar.Brand>Student Management</Navbar.Brand>
        </LinkContainer>
        
        {isAuthenticated ? (
          <>
            <Navbar.Toggle aria-controls="basic-navbar-nav" />
            <Navbar.Collapse id="basic-navbar-nav">
              <Nav className="me-auto">
                <LinkContainer to="/students">
                  <Nav.Link>Students</Nav.Link>
                </LinkContainer>
                {user?.role === 'Admin' && (
                  <>
                    <LinkContainer to="/courses">
                      <Nav.Link>Courses</Nav.Link>
                    </LinkContainer>
                    <LinkContainer to="/terms">
                      <Nav.Link>Terms</Nav.Link>
                    </LinkContainer>
                    <LinkContainer to="/enrollments">
                      <Nav.Link>Enrollments</Nav.Link>
                    </LinkContainer>
                  </>
                )}
              </Nav>
              <Nav>
                <Navbar.Text className="me-3">
                  Welcome, {user?.email} ({user?.role})
                </Navbar.Text>
                <Button variant="outline-light" onClick={handleLogout}>
                  Logout
                </Button>
              </Nav>
            </Navbar.Collapse>
          </>
        ) : (
          <Nav>
            <LinkContainer to="/login">
              <Nav.Link>Login</Nav.Link>
            </LinkContainer>
            <LinkContainer to="/register">
              <Nav.Link>Register</Nav.Link>
            </LinkContainer>
          </Nav>
        )}
      </Container>
    </Navbar>
  );
};

export default AppNavbar;