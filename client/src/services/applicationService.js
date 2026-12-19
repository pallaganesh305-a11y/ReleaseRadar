import api from './api';

export const applicationService = {
  async list(params = {}) {
    const { data } = await api.get('/applications', { params });
    return { items: data.data.applications, meta: data.meta };
  },
  async getById(id) {
    const { data } = await api.get(`/applications/${id}`);
    return data.data.application;
  },
  async create(payload) {
    const { data } = await api.post('/applications', payload);
    return data.data.application;
  },
  async update(id, payload) {
    const { data } = await api.patch(`/applications/${id}`, payload);
    return data.data.application;
  },
  async remove(id) {
    const { data } = await api.delete(`/applications/${id}`);
    return data.data;
  },
};
