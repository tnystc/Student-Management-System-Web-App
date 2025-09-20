import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Form, Alert, Spinner, Modal } from 'react-bootstrap';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

const TermsPage = () => {
  const [terms, setTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingTerm, setEditingTerm] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    startDate: '',
    endDate: ''
  });
  const { user } = useAuth();

  const pageSize = 10;

  const fetchTerms = async (page = 1, searchTerm = '') => {
    try {
      setLoading(true);
      const params = {
        page,
        pageSize,
        search: searchTerm || undefined
      };
      
      const response = await api.get('/terms', { params });
      setTerms(response.data.terms || response.data);
      setTotalCount(response.data.totalCount || response.data.length);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTerms(currentPage, search);
  }, [currentPage]);

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchTerms(1, search);
  };

  const handleAddTerm = () => {
    setEditingTerm(null);
    setFormData({
      name: '',
      startDate: '',
      endDate: ''
    });
    setShowModal(true);
  };

  const handleEditTerm = (term) => {
    setEditingTerm(term);
    setFormData({
      name: term.name,
      startDate: term.startDate ? term.startDate.split('T')[0] : '',
      endDate: term.endDate ? term.endDate.split('T')[0] : ''
    });
    setShowModal(true);
  };

  const handleSaveTerm = async (e) => {
    e.preventDefault();
    try {
      if (editingTerm) {
        await api.put(`/terms/${editingTerm.id}`, formData);
      } else {
        await api.post('/terms', formData);
      }
      setShowModal(false);
      fetchTerms(currentPage, search);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const handleDeleteTerm = async (termId) => {
    if (window.confirm('Are you sure you want to delete this term?')) {
      try {
        await api.delete(`/terms/${termId}`);
        fetchTerms(currentPage, search);
      } catch (err) {
        setError(err.response?.data?.message || err.message);
      }
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    const totalPages = Math.ceil(totalCount / pageSize);
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString();
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <Container className="mt-4">
      <Row>
        <Col>
          <Card>
            <Card.Header>
              <Row>
                <Col>
                  <h3>Terms</h3>
                </Col>
                <Col xs="auto">
                  {user?.role === 'Admin' && (
                    <Button variant="primary" onClick={handleAddTerm}>
                      Add Term
                    </Button>
                  )}
                </Col>
              </Row>
            </Card.Header>
            <Card.Body>
              {error && <Alert variant="danger">{error}</Alert>}
              
              <Form onSubmit={handleSearch} className="mb-3">
                <Row>
                  <Col md={8}>
                    <Form.Control
                      type="text"
                      placeholder="Search by term name..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </Col>
                  <Col md={4}>
                    <Button type="submit" variant="outline-primary" className="w-100">
                      Search
                    </Button>
                  </Col>
                </Row>
              </Form>

              {loading ? (
                <div className="text-center">
                  <Spinner animation="border" />
                </div>
              ) : (
                <>
                  <Table striped bordered hover responsive>
                    <thead>
                      <tr>
                        <th>Term Name</th>
                        <th>Start Date</th>
                        <th>End Date</th>
                        {user?.role === 'Admin' && <th>Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {terms.map((term) => (
                        <tr key={term.id}>
                          <td>{term.name}</td>
                          <td>{formatDate(term.startDate)}</td>
                          <td>{formatDate(term.endDate)}</td>
                          {user?.role === 'Admin' && (
                            <td>
                              <Button 
                                variant="outline-primary" 
                                size="sm" 
                                className="me-2"
                                onClick={() => handleEditTerm(term)}
                              >
                                Edit
                              </Button>
                              <Button 
                                variant="outline-danger" 
                                size="sm"
                                onClick={() => handleDeleteTerm(term.id)}
                              >
                                Delete
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </Table>

                  {/* Pagination */}
                  <Row className="mt-3">
                    <Col>
                      <p>
                        Showing {terms.length} of {totalCount} terms
                        {totalPages > 1 && ` (Page ${currentPage} of ${totalPages})`}
                      </p>
                    </Col>
                    <Col xs="auto">
                      {totalPages > 1 && (
                        <div>
                          <Button
                            variant="outline-primary"
                            onClick={handlePrevPage}
                            disabled={currentPage === 1}
                            className="me-2"
                          >
                            Previous
                          </Button>
                          <Button
                            variant="outline-primary"
                            onClick={handleNextPage}
                            disabled={currentPage === totalPages}
                          >
                            Next
                          </Button>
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

      {/* Add/Edit Term Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>{editingTerm ? 'Edit Term' : 'Add Term'}</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSaveTerm}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Term Name</Form.Label>
              <Form.Control
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="e.g., Fall 2024, Spring 2025"
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Start Date</Form.Label>
              <Form.Control
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>End Date</Form.Label>
              <Form.Control
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingTerm ? 'Update' : 'Create'} Term
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default TermsPage;