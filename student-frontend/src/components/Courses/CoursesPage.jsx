import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Form, Alert, Spinner, Modal } from 'react-bootstrap';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

const CoursesPage = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formData, setFormData] = useState({
    code: '',
    title: '',
    description: '',
    credits: 3
  });
  const { user } = useAuth();

  const pageSize = 10;

  const fetchCourses = async (page = 1, searchTerm = '') => {
    try {
      setLoading(true);
      const params = {
        page,
        pageSize,
        search: searchTerm || undefined
      };
      
      const response = await api.get('/courses', { params });
      setCourses(response.data);
      
      // Get total count from headers if available
      const totalCountHeader = response.headers['x-total-count'];
      setTotalCount(totalCountHeader ? parseInt(totalCountHeader) : response.data.length);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses(currentPage, search);
  }, [currentPage]);

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchCourses(1, search);
  };

  const handleAddCourse = () => {
    setEditingCourse(null);
    setFormData({
      code: '',
      title: '',
      description: '',
      credits: 3
    });
    setShowModal(true);
  };

  const handleEditCourse = (course) => {
    setEditingCourse(course);
    setFormData({
      code: course.code || '',
      title: course.title || '',
      description: course.description || '',
      credits: course.credits || 3
    });
    setShowModal(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    try {
      if (editingCourse) {
        await api.put(`/courses/${editingCourse.id}`, formData);
      } else {
        await api.post('/courses', formData);
      }
      setShowModal(false);
      fetchCourses(currentPage, search);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (window.confirm('Are you sure you want to delete this course?')) {
      try {
        await api.delete(`/courses/${courseId}`);
        fetchCourses(currentPage, search);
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

  const totalPages = Math.ceil(totalCount / pageSize);

  // ==== NEW: Sections management state (Admin) ====
  const [showSectionsModal, setShowSectionsModal] = useState(false);
  const [activeCourse, setActiveCourse] = useState(null);
  const [sections, setSections] = useState([]);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [sectionsError, setSectionsError] = useState('');
  const [termsOptions, setTermsOptions] = useState([]);
  const [newSection, setNewSection] = useState({
    termId: '',
    sectionNumber: 1,
    room: '',
    capacity: 30
  });
  // ================================================

  // ==== NEW: Load Terms and Sections for modal ====
  const loadTermsOptions = async () => {
    try {
      const res = await api.get('/terms', { params: { page: 1, pageSize: 1000 } });
      const terms = res.data?.terms || res.data || [];
      setTermsOptions(terms);
    } catch (err) {
      setSectionsError(err.response?.data || err.message || 'Failed to load terms');
    }
  };

  const loadSectionsForCourse = async (courseId) => {
    try {
      setSectionsLoading(true);
      setSectionsError('');
      const res = await api.get('/sections', { params: { courseId, page: 1, pageSize: 200, sortBy: 'termId' } });
      setSections(res.data || []);
    } catch (err) {
      setSectionsError(err.response?.data || err.message || 'Failed to load sections');
      setSections([]);
    } finally {
      setSectionsLoading(false);
    }
  };

  const openSectionsModal = async (course) => {
    setActiveCourse(course);
    setShowSectionsModal(true);
    setNewSection({ termId: '', sectionNumber: 1, room: '', capacity: 30 });
    await Promise.all([loadTermsOptions(), loadSectionsForCourse(course.id)]);
  };

  const closeSectionsModal = () => {
    setShowSectionsModal(false);
    setActiveCourse(null);
    setSections([]);
    setSectionsError('');
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    if (!activeCourse) return;
    if (!newSection.termId) {
      setSectionsError('Please select a term.');
      return;
    }
    try {
      setSectionsError('');
      await api.post('/sections', {
        courseId: activeCourse.id,
        termId: Number(newSection.termId),
        sectionNumber: Number(newSection.sectionNumber),
        room: newSection.room || null,
        capacity: Number(newSection.capacity),
      });
      await loadSectionsForCourse(activeCourse.id);
      setNewSection({ termId: '', sectionNumber: 1, room: '', capacity: 30 });
    } catch (err) {
      setSectionsError(err.response?.data || err.message || 'Failed to create section');
    }
  };

  const handleDeleteSection = async (id) => {
    if (!activeCourse) return;
    if (!window.confirm('Delete this section?')) return;
    try {
      setSectionsError('');
      await api.delete(`/sections/${id}`);
      await loadSectionsForCourse(activeCourse.id);
    } catch (err) {
      setSectionsError(err.response?.data || err.message || 'Failed to delete section');
    }
  };

  const termName = (id) => termsOptions.find(t => t.id === id)?.name || `Term ${id}`;
  // =================================================

  return (
    <Container className="mt-4">
      <Row>
        <Col>
          <Card>
            <Card.Header>
              <Row>
                <Col>
                  <h3>Courses</h3>
                </Col>
                <Col xs="auto">
                  {user?.role === 'Admin' && (
                    <Button variant="primary" onClick={handleAddCourse}>
                      Add Course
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
                      placeholder="Search by course code or title..."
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
                        <th>Course Code</th>
                        <th>Title</th>
                        <th>Credits</th>
                        <th>Description</th>
                        {user?.role === 'Admin' && <th>Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {courses.map((course) => (
                        <tr key={course.id}>
                          <td>{course.code}</td>
                          <td>{course.title}</td>
                          <td>{course.credits}</td>
                          <td>{course.description || 'No description'}</td>
                          {user?.role === 'Admin' && (
                            <td>
                              {/* NEW: Manage Sections button */}
                              <Button
                                variant="outline-secondary"
                                size="sm"
                                className="me-2"
                                onClick={() => openSectionsModal(course)}
                              >
                                Manage Sections
                              </Button>
                              {/* ...existing Edit/Delete... */}
                              <Button
                                variant="outline-primary"
                                size="sm"
                                className="me-2"
                                onClick={() => handleEditCourse(course)}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="outline-danger"
                                size="sm"
                                onClick={() => handleDeleteCourse(course.id)}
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
                        Showing {courses.length} of {totalCount} courses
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

      {/* Add/Edit Course Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>{editingCourse ? 'Edit Course' : 'Add Course'}</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSaveCourse}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Course Code</Form.Label>
              <Form.Control
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({...formData, code: e.target.value})}
                placeholder="e.g., CS101"
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Title</Form.Label>
              <Form.Control
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                placeholder="e.g., Introduction to Computer Science"
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Credits</Form.Label>
              <Form.Control
                type="number"
                min="1"
                max="30"
                value={formData.credits}
                onChange={(e) => setFormData({...formData, credits: parseInt(e.target.value)})}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Course description (optional)"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingCourse ? 'Update Course' : 'Add Course'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* NEW: Sections Management Modal */}
      <Modal show={showSectionsModal} onHide={closeSectionsModal} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {activeCourse ? `Manage Sections — ${activeCourse.code} • ${activeCourse.title}` : 'Manage Sections'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {sectionsError && <Alert variant="danger">{sectionsError}</Alert>}

          <Form onSubmit={handleCreateSection} className="mb-3">
            <Row className="g-2">
              <Col md={4}>
                <Form.Label className="mb-1">Term</Form.Label>
                <Form.Select
                  value={newSection.termId}
                  onChange={(e) => setNewSection(s => ({ ...s, termId: e.target.value }))}
                  required
                >
                  <option value="">Select a term</option>
                  {termsOptions.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={2}>
                <Form.Label className="mb-1">Section #</Form.Label>
                <Form.Control
                  type="number"
                  min={1}
                  value={newSection.sectionNumber}
                  onChange={(e) => setNewSection(s => ({ ...s, sectionNumber: e.target.value }))}
                  required
                />
              </Col>
              <Col md={3}>
                <Form.Label className="mb-1">Room</Form.Label>
                <Form.Control
                  type="text"
                  value={newSection.room}
                  onChange={(e) => setNewSection(s => ({ ...s, room: e.target.value }))}
                  placeholder="e.g., B201"
                />
              </Col>
              <Col md={2}>
                <Form.Label className="mb-1">Capacity</Form.Label>
                <Form.Control
                  type="number"
                  min={1}
                  max={1000}
                  value={newSection.capacity}
                  onChange={(e) => setNewSection(s => ({ ...s, capacity: e.target.value }))}
                  required
                />
              </Col>
              <Col md={1} className="d-flex align-items-end">
                <Button type="submit" variant="primary" className="w-100">Add</Button>
              </Col>
            </Row>
          </Form>

          {sectionsLoading ? (
            <div className="text-center"><Spinner animation="border" /></div>
          ) : (
            <Table striped bordered hover responsive>
              <thead>
                <tr>
                  <th>Term</th>
                  <th>Section</th>
                  <th>Room</th>
                  <th>Capacity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sections.length ? sections.map(s => (
                  <tr key={s.id}>
                    <td>{termName(s.termId)}</td>
                    <td>{s.sectionNumber}</td>
                    <td>{s.room || 'TBD'}</td>
                    <td>{s.capacity}</td>
                    <td>
                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={() => handleDeleteSection(s.id)}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={5} className="text-center">No sections</td></tr>
                )}
              </tbody>
            </Table>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={closeSectionsModal}>Close</Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default CoursesPage;