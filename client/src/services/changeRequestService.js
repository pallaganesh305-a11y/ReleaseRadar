import api from './api';

export const changeRequestService = {
  async list(params = {}) {
    const { data } = await api.get('/change-requests', { params });
    return { items: data.data.changeRequests, meta: data.meta };
  },
  async getById(id) {
    const { data } = await api.get(`/change-requests/${id}`);
    return data.data.changeRequest;
  },
  async create(payload) {
    const { data } = await api.post('/change-requests', payload);
    return data.data.changeRequest;
  },
  async review(id, payload) {
    const { data } = await api.patch(`/change-requests/${id}/review`, payload);
    return data.data.changeRequest;
  },
};
