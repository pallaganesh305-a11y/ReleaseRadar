import api from './api';

export const deploymentService = {
  async list(params = {}) {
    const { data } = await api.get('/deployments', { params });
    return { items: data.data.deployments, meta: data.meta };
  },
  async getById(id) {
    const { data } = await api.get(`/deployments/${id}`);
    return data.data.deployment;
  },
  async create(payload) {
    const { data } = await api.post('/deployments', payload);
    return data.data.deployment;
  },
  async updateStatus(id, payload) {
    const { data } = await api.patch(`/deployments/${id}/status`, payload);
    return data.data.deployment;
  },
};
