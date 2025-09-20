import api from './api';

export const studentService = {
    // Get all students with pagination and search
  async getStudents(params = {}) {
    try {
      const response = await api.get('/students', { params });

      // Read exposed header (axios normalizes header keys to lowercase)
      const header = response.headers?.['x-total-count'];
      const totalCount = header !== undefined && header !== null && header !== ''
        ? Number(header)
        : response.data.length;

      return {
        students: response.data,
        totalCount,
      };
    } catch (error) {
      console.error('Students API Error:', error);
      throw new Error('Failed to fetch students');
    }
  },

  // Get student by ID
  async getStudent(id) {
    try {
      const response = await api.get(`/students/${id}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch student');
    }
  },

  // Create new student
  async createStudent(studentData) {
    try {
      const response = await api.post('/students', studentData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to create student');
    }
  },

  // Update student
  async updateStudent(id, studentData) {
    try {
      await api.put(`/students/${id}`, studentData);
      return true;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to update student');
    }
  },

  // Delete student
  async deleteStudent(id) {
    try {
      await api.delete(`/students/${id}`);
      return true;
    } catch (error) {
      throw new Error('Failed to delete student');
    }
  },
};

export default studentService;