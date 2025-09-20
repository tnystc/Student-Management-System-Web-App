import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Table, Button, Form, Spinner, Alert } from 'react-bootstrap';
import { useAuth } from '../../contexts/AuthContext';
import enrollmentsService from '../../services/enrollments';

const AdminEnrollmentsPage = () => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const pageSize = 10;

  const fetchData = async (page = 1, searchTerm = '') => {
    try {
      setLoading(true);
      setError('');
      const { items, totalCount } = await enrollmentsService.getAdminEnrollments({ page, pageSize, search: searchTerm || undefined });
      setItems(items);
      setTotalCount(totalCount);
    } catch (e) {
      setError(e.message || 'Failed to load enrollments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(currentPage, search); }, [currentPage]);

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchData(1, search);
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  if (user?.role !== 'Admin') {
    return <Container className="mt-4"><Alert variant="warning">Not authorized.</Alert></Container>;
  }

  return (
    <Container className="mt-4">
      <Row>
        <Col>
          <Card>
            <Card.Header>
              <Row>
                <Col><h3>Enrollments (Admin)</h3></Col>
              </Row>
            </Card.Header>
            <Card.Body>
              {error && <Alert variant="danger">{error}</Alert>}

              <Form onSubmit={handleSearch} className="mb-3">
                <Row>
                  <Col md={8}>
                    <Form.Control
                      type="text"
                      placeholder="Search by student, course, or term..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </Col>
                  <Col md={4}>
                    <Button type="submit" variant="outline-primary" className="w-100">Search</Button>
                  </Col>
                </Row>
              </Form>

              {loading ? (
                <div className="text-center"><Spinner animation="border" /></div>
              ) : (
                <>
                  <Table striped bordered hover responsive>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Email</th>
                        <th>Course</th>
                        <th>Title</th>
                        <th>Term</th>
                        <th>Section</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.length ? items.map(e => (
                        <tr key={e.id}>
                          <td>{e.studentFirstName} {e.studentLastName}</td>
                          <td>{e.studentEmail}</td>
                          <td>{e.courseCode}</td>
                          <td>{e.courseTitle}</td>
                          <td>{e.termName}</td>
                          <td>{e.sectionNumber}</td>
                        </tr>
                      )) : (
                        <tr><td colSpan={6} className="text-center">No enrollments</td></tr>
                      )}
                    </tbody>
                  </Table>

                  <Row className="mt-3">
                    <Col>
                      <p>Showing {items.length} of {totalCount} enrollments{totalPages > 1 && ` (Page ${currentPage} of ${totalPages})`}</p>
                    </Col>
                    <Col xs="auto">
                      {totalPages > 1 && (
                        <div>
                          <Button className="me-2" variant="outline-primary" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Previous</Button>
                          <Button variant="outline-primary" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Next</Button>
                        </div>
                      )}
                    </Col>
                  </Row>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default AdminEnrollmentsPage;