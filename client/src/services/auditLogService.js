import api from './api';

export const auditLogService = {
  async list(params = {}) {
    const { data } = await api.get('/audit-logs', { params });
    return { items: data.data.auditLogs, meta: data.meta };
  },
};
