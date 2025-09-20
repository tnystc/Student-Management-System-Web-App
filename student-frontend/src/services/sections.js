import api from './api';

export const sectionsService = {
  async getSections(params = {}) {
    const res = await api.get('/sections', { params });
    const total = Number(res.headers?.['x-total-count'] ?? res.data.length);
    return { items: res.data, total };
  },

  async getSection(id) {
    const res = await api.get(`/sections/${id}`);
    return res.data;
  },
};

export default sectionsService;