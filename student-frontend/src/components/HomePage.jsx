import React from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { useAuth } from '../contexts/AuthContext';
import { LinkContainer } from 'react-router-bootstrap';

const HomePage = () => {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <Container className="mt-5">
        <Row className="justify-content-center">
          <Col md={8}>
            <Card>
              <Card.Body className="text-center">
                <h1>Welcome to Student Management System</h1>
                <p className="lead">Please log in to access the system.</p>
                <LinkContainer to="/login">
                  <Button variant="primary" size="lg" className="me-3">
                    Login
                  </Button>
                </LinkContainer>
                <LinkContainer to="/register">
                  <Button variant="outline-primary" size="lg">
                    Register
                  </Button>
                </LinkContainer>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    );
  }

  return (
    <Container className="mt-4">
      <Row>
        <Col>
          <h1>Dashboard</h1>
          <p className="lead">Welcome back, {user?.email}!</p>
        </Col>
      </Row>
      
      <Row className="mt-4 g-4">
        <Col md={4}>
          <Card>
            <Card.Body>
              <Card.Title>Students</Card.Title>
              <Card.Text>
                View and manage student records.
              </Card.Text>
              <LinkContainer to="/students">
                <Button variant="primary">View Students</Button>
              </LinkContainer>
            </Card.Body>
          </Card>
        </Col>
        
        {user?.role === 'Admin' && (
          <>
            <Col md={4}>
              <Card>
                <Card.Body>
                  <Card.Title>Courses</Card.Title>
                  <Card.Text>
                    Manage course catalog and offerings.
                  </Card.Text>
                  <LinkContainer to="/courses">
                    <Button variant="primary">Manage Courses</Button>
                  </LinkContainer>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card>
                <Card.Body>
                  <Card.Title>Terms</Card.Title>
                  <Card.Text>
                    Manage academic terms and schedules.
                  </Card.Text>
                  <LinkContainer to="/terms">
                    <Button variant="primary">Manage Terms</Button>
                  </LinkContainer>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card>
                <Card.Body>
                  <Card.Title>Enrollments</Card.Title>
                  <Card.Text>
                    Review all student enrollments across sections.
                  </Card.Text>
                  <LinkContainer to="/enrollments">
                    <Button variant="primary">View Enrollments</Button>
                  </LinkContainer>
                </Card.Body>
              </Card>
            </Col>
          </>
        )}
      </Row>
    </Container>
  );
};

export default HomePage;