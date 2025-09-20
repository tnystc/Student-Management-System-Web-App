import api from './api';

export const authService = {
  // Login user
  async login(email, password) {
    try {
      const response = await api.post('/auth/login', {
        email,
        password,
      });
      
      const { token, role, email: userEmail } = response.data;
      
      // Store token and user info
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify({ email: userEmail, role }));
      
      return { token, role, email: userEmail };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  },

  // Register user
  async register(email, password, role = 'Student', studentId = null) {
    try {
      const payload = { email, password, role };
      if (studentId != null) payload.studentId = studentId;

      const response = await api.post('/auth/register', payload);

      const { token, role: userRole, email: userEmail } = response.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify({ email: userEmail, role: userRole }));
      return { token, role: userRole, email: userEmail };
    } catch (error) {
      throw new Error(error.response?.data || error.response?.data?.message || 'Registration failed');
    }
  },

  // Get current user info
  async getCurrentUser() {
    try {
      const response = await api.get('/auth/whoami');
      return response.data;
    } catch (error) {
      throw new Error('Failed to get user info');
    }
  },

  // Logout user
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  // Check if user is authenticated
  isAuthenticated() {
    return !!localStorage.getItem('token');
  },

  // Get stored user info
  getStoredUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  // Check if user has specific role
  hasRole(role) {
    const user = this.getStoredUser();
    return user?.role === role;
  },
};

export default authService;