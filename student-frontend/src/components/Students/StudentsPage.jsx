import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Form, Alert, Spinner, Modal } from 'react-bootstrap';
import { useAuth } from '../../contexts/AuthContext';
import studentService from '../../services/students';
import enrollmentsService from '../../services/enrollments';
import api from '../../services/api';

const StudentsPage = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const { user } = useAuth();

  // Modal/editing state for Admin
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    birthDate: ''
  });

  // Student enrollment state
  const [myEnrollments, setMyEnrollments] = useState([]);
  const [myEnrollmentsLoading, setMyEnrollmentsLoading] = useState(false);
  const [enrollError, setEnrollError] = useState('');

  // Enroll modal state
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [coursesOptions, setCoursesOptions] = useState([]);
  const [termsOptions, setTermsOptions] = useState([]);
  const [sectionsOptions, setSectionsOptions] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedTermId, setSelectedTermId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');

  // Cache for section/course/term details
  const [sectionsCache, setSectionsCache] = useState(new Map());
  const [coursesCache, setCoursesCache] = useState(new Map());
  const [termsCache, setTermsCache] = useState(new Map());

  const pageSize = 10;

  // Get current student's ID from user context or token
  const getMyStudentId = () => {
    // Try from user context first
    if (user?.studentId) return user.studentId;
    
    // Try to extract from token
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const studentId = payload.studentId || payload.sid;
        if (studentId) return parseInt(studentId);
      }
    } catch (e) {
      console.warn('Could not extract studentId from token:', e);
    }
    
    return null;
  };

  const fetchStudents = async (page = 1, searchTerm = '') => {
    try {
      setLoading(true);
      setError('');

      const params = {
        page,
        pageSize,
        search: searchTerm || undefined
      };

      const response = await studentService.getStudents(params);
      setStudents(response.students || []);
      setTotalCount(response.totalCount || 0);
    } catch (err) {
      setError(err.message);
      setStudents([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  // Load my enrollments for Student role
  const loadMyEnrollments = async () => {
    if (user?.role !== 'Student') return;
    
    try {
      setMyEnrollmentsLoading(true);
      setEnrollError('');

      const myStudentId = getMyStudentId();
      if (!myStudentId) {
        setEnrollError('Your account is not linked to a student record.');
        return;
      }

      const enrollments = await enrollmentsService.getByStudent(myStudentId);
      setMyEnrollments(enrollments);

      // Load section details for display
      for (const enrollment of enrollments) {
        if (!sectionsCache.has(enrollment.sectionId)) {
          try {
            const section = await api.get(`/sections/${enrollment.sectionId}`);
            setSectionsCache(prev => new Map(prev).set(enrollment.sectionId, section.data));

            // Load course and term details
            if (!coursesCache.has(section.data.courseId)) {
              const courseRes = await api.get(`/courses/${section.data.courseId}`);
              setCoursesCache(prev => new Map(prev).set(section.data.courseId, courseRes.data));
            }
            if (!termsCache.has(section.data.termId)) {
              const termRes = await api.get(`/terms/${section.data.termId}`);
              setTermsCache(prev => new Map(prev).set(section.data.termId, termRes.data));
            }
          } catch (err) {
            console.warn('Failed to load section details:', err);
          }
        }
      }
    } catch (err) {
      setEnrollError(err.message || 'Failed to load your enrollments');
    } finally {
      setMyEnrollmentsLoading(false);
    }
  };

  // Open enroll modal
  const openEnrollModal = async () => {
    try {
      setEnrollError('');
      setShowEnrollModal(true);

      // Load courses and terms for selection
      const [coursesRes, termsRes] = await Promise.all([
        api.get('/courses', { params: { page: 1, pageSize: 1000 } }),
        api.get('/terms', { params: { page: 1, pageSize: 1000 } })
      ]);
      
      setCoursesOptions(coursesRes.data);
      setTermsOptions(termsRes.data);
      setSelectedCourseId('');
      setSelectedTermId('');
      setSelectedSectionId('');
      setSectionsOptions([]);
    } catch (err) {
      setEnrollError(err.message || 'Failed to load enrollment options');
    }
  };

  // Load sections when course and term are selected
  useEffect(() => {
    const loadSections = async () => {
      if (selectedCourseId && selectedTermId) {
        try {
          const response = await api.get('/sections', {
            params: {
              courseId: Number(selectedCourseId),
              termId: Number(selectedTermId),
              page: 1,
              pageSize: 100
            }
          });
          setSectionsOptions(response.data);
        } catch (err) {
          setEnrollError(err.message || 'Failed to load sections');
        }
      } else {
        setSectionsOptions([]);
      }
    };

    loadSections();
  }, [selectedCourseId, selectedTermId]);

  // Handle enrollment
  const handleEnroll = async (e) => {
    e.preventDefault();
    try {
      setEnrollError('');

      const myStudentId = getMyStudentId();
      if (!myStudentId) {
        setEnrollError('Your account is not linked to a student record.');
        return;
      }

      if (!selectedSectionId) {
        setEnrollError('Please select a section.');
        return;
      }

      await enrollmentsService.enroll(myStudentId, parseInt(selectedSectionId));
      setShowEnrollModal(false);
      await loadMyEnrollments();
    } catch (err) {
      setEnrollError(err.response?.data || err.message || 'Failed to enroll');
    }
  };

  // Handle unenrollment
  const handleUnenroll = async (enrollmentId) => {
    if (!window.confirm('Are you sure you want to unenroll from this section?')) return;
    
    try {
      setEnrollError('');
      await enrollmentsService.unenroll(enrollmentId);
      await loadMyEnrollments();
    } catch (err) {
      setEnrollError(err.response?.data || err.message || 'Failed to unenroll');
    }
  };

  // Get display text for enrollment
  const getEnrollmentDisplayText = (enrollment) => {
    const section = sectionsCache.get(enrollment.sectionId);
    if (!section) return `Section #${enrollment.sectionId}`;
    
    const course = coursesCache.get(section.courseId);
    const term = termsCache.get(section.termId);
    
    const courseText = course ? `${course.code} - ${course.title}` : `Course ${section.courseId}`;
    const termText = term ? term.name : `Term ${section.termId}`;
    
    return `${courseText} | ${termText} | Section ${section.sectionNumber}`;
  };

  useEffect(() => {
    fetchStudents(currentPage, search);
  }, [currentPage]);

  useEffect(() => {
    if (user?.role === 'Student') {
      loadMyEnrollments();
    }
  }, [user?.role]);

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchStudents(1, search);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    const totalPages = Math.ceil(totalCount / pageSize);
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  // Admin student management functions
  const handleAddStudent = () => {
    setEditingStudent(null);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      birthDate: ''
    });
    setShowModal(true);
  };

  const handleEditStudent = (student) => {
    setEditingStudent(student);
    setFormData({
      firstName: student.firstName || '',
      lastName: student.lastName || '',
      email: student.email || '',
      birthDate: student.birthDate ? student.birthDate.split('T')[0] : ''
    });
    setShowModal(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    try {
      setError('');
      if (editingStudent) {
        await studentService.updateStudent(editingStudent.id, formData);
      } else {
        await studentService.createStudent(formData);
      }
      setShowModal(false);
      fetchStudents(currentPage, search);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      setError('');
      await studentService.deleteStudent(studentId);

      const remainingOnPage = students.length - 1;
      const totalAfterDelete = totalCount - 1;
      const maxPageAfter = Math.max(1, Math.ceil(totalAfterDelete / pageSize));
      if (remainingOnPage === 0 && currentPage > maxPageAfter) {
        setCurrentPage(maxPageAfter);
      } else {
        fetchStudents(currentPage, search);
      }
    } catch (err) {
      setError(err.message);
    }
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
                  <h3>Students</h3>
                </Col>
                <Col xs="auto">
                  {user?.role === 'Admin' && (
                    <Button variant="primary" onClick={handleAddStudent}>
                      Add Student
                    </Button>
                  )}
                  {user?.role === 'Student' && (
                    <Button variant="primary" onClick={openEnrollModal}>
                      Enroll in Section
                    </Button>
                  )}
                </Col>
              </Row>
            </Card.Header>
            <Card.Body>
              {error && <Alert variant="danger">{error}</Alert>}
              {enrollError && <Alert variant="danger">{enrollError}</Alert>}

              <Form onSubmit={handleSearch} className="mb-3">
                <Row>
                  <Col md={8}>
                    <Form.Control
                      type="text"
                      placeholder="Search by name or email..."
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
                        <th>ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Birth Date</th>
                        {user?.role === 'Admin' && <th>Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {students.length > 0 ? (
                        students.map((student) => (
                          <tr key={student.id}>
                            <td>{student.id}</td>
                            <td>{student.firstName} {student.lastName}</td>
                            <td>{student.email}</td>
                            <td>{new Date(student.birthDate).toLocaleDateString()}</td>
                            {user?.role === 'Admin' && (
                              <td>
                                <Button
                                  variant="outline-primary"
                                  size="sm"
                                  className="me-2"
                                  onClick={() => handleEditStudent(student)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  variant="outline-danger"
                                  size="sm"
                                  onClick={() => handleDeleteStudent(student.id)}
                                >
                                  Delete
                                </Button>
                              </td>
                            )}
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={user?.role === 'Admin' ? 5 : 4} className="text-center">
                            No students found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </Table>

                  <Row className="mt-3">
                    <Col>
                      <p>
                        Showing {students.length} of {totalCount} students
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

      {/* My Enrollments (Student) */}
      {user?.role === 'Student' && (
        <Row className="mt-4">
          <Col>
            <Card>
              <Card.Header>
                <h5>My Enrollments</h5>
              </Card.Header>
              <Card.Body>
                {myEnrollmentsLoading ? (
                  <div className="text-center">
                    <Spinner animation="border" />
                  </div>
                ) : (
                  <Table striped bordered hover responsive>
                    <thead>
                      <tr>
                        <th>Course & Section</th>
                        <th>Grade</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myEnrollments.length > 0 ? (
                        myEnrollments.map((enrollment) => (
                          <tr key={enrollment.id}>
                            <td>{getEnrollmentDisplayText(enrollment)}</td>
                            <td>{enrollment.grade || 'Not assigned'}</td>
                            <td>
                              <Button
                                variant="outline-danger"
                                size="sm"
                                onClick={() => handleUnenroll(enrollment.id)}
                              >
                                Unenroll
                              </Button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="text-center">
                            No enrollments found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Admin Student Modal */}
      {user?.role === 'Admin' && (
        <Modal show={showModal} onHide={() => setShowModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>{editingStudent ? 'Edit Student' : 'Add Student'}</Modal.Title>
          </Modal.Header>
          <Form onSubmit={handleSaveStudent}>
            <Modal.Body>
              <Form.Group className="mb-3">
                <Form.Label>First Name</Form.Label>
                <Form.Control
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  required
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Last Name</Form.Label>
                <Form.Control
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  required
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Email</Form.Label>
                <Form.Control
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Birth Date</Form.Label>
                <Form.Control
                  type="date"
                  value={formData.birthDate}
                  onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                  required
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                {editingStudent ? 'Update Student' : 'Add Student'}
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>
      )}

      {/* Student Enrollment Modal */}
      {user?.role === 'Student' && (
        <Modal show={showEnrollModal} onHide={() => setShowEnrollModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Enroll in a Section</Modal.Title>
          </Modal.Header>
          <Form onSubmit={handleEnroll}>
            <Modal.Body>
              <Form.Group className="mb-3">
                <Form.Label>Course</Form.Label>
                <Form.Select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  required
                >
                  <option value="">Select a course</option>
                  {coursesOptions.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.code} - {course.title}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Term</Form.Label>
                <Form.Select
                  value={selectedTermId}
                  onChange={(e) => setSelectedTermId(e.target.value)}
                  required
                >
                  <option value="">Select a term</option>
                  {termsOptions.map(term => (
                    <option key={term.id} value={term.id}>
                      {term.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Section</Form.Label>
                <Form.Select
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  required
                  disabled={!selectedCourseId || !selectedTermId}
                >
                  <option value="">Select a section</option>
                  {sectionsOptions.map(section => (
                    <option key={section.id} value={section.id}>
                      Section {section.sectionNumber} 
                      {section.room && ` - Room: ${section.room}`}
                      {` (Capacity: ${section.capacity})`}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setShowEnrollModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Enroll
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>
      )}
    </Container>
  );
};

export default StudentsPage;