import api from './api';

export const incidentService = {
  async list(params = {}) {
    const { data } = await api.get('/incidents', { params });
    return { items: data.data.incidents, meta: data.meta };
  },
  async getById(id) {
    const { data } = await api.get(`/incidents/${id}`);
    return data.data.incident;
  },
  async create(payload) {
    const { data } = await api.post('/incidents', payload);
    return data.data.incident;
  },
  async update(id, payload) {
    const { data } = await api.patch(`/incidents/${id}`, payload);
    return data.data.incident;
  },
  async addNote(id, note) {
    const { data } = await api.post(`/incidents/${id}/notes`, { note });
    return data.data.incident;
  },
};
