import api from './api';

export const environmentService = {
  async list(params = {}) {
    const { data } = await api.get('/environments', { params });
    return { items: data.data.environments, meta: data.meta };
  },
  async updateNotes(id, notes) {
    const { data } = await api.patch(`/environments/${id}`, { notes });
    return data.data.environment;
  },
};
