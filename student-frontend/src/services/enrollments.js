import api from './api';

export const enrollmentsService = {
  async getAdminEnrollments(params = {}) {
    const res = await api.get('/enrollments/admin-list', { params });
    const totalCountHeader = res.headers?.['x-total-count'];
    const totalCount = totalCountHeader ? Number(totalCountHeader) : res.data.length;
    return { items: res.data, totalCount };
  },

  // Used by StudentsPage (Student role)
  async getByStudent(studentId) {
    const res = await api.get(`/enrollments/by-student/${studentId}`);
    return res.data; // array of EnrollmentReadDto
  },

  async enroll(studentId, sectionId) {
    const res = await api.post('/enrollments', { studentId, sectionId });
    return res.data; // EnrollmentReadDto
  },

  async unenroll(enrollmentId) {
    await api.delete(`/enrollments/${enrollmentId}`);
  },
};

export default enrollmentsService;