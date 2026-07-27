/**
 * Leadnator mobile — Leads API (ports web frontend api.leads + leadFlowApi).
 */

import { api } from './client';

export const leadsApi = {
  list: (query?: any) => api.get('/leads', query),
  get: (id: string) => api.get(`/leads/${id}`),
  chat: (id: string) => api.get(`/leads/${id}/chat`),
  create: (body: any) => api.post('/leads', body),
  update: (id: string, body: any) => api.put(`/leads/${id}`, body),
  remove: (id: string) => api.del(`/leads/${id}`),

  settings: () => api.get('/lead-settings'),
  saveSettings: (body: any) => api.put('/lead-settings', body),

  import: (rows: any[]) => api.post('/leads/import', { rows }),

  assignees: () => api.get('/leads/assignees'),
  assign: (id: string, memberId: string) =>
    api.put(`/leads/${id}/assign`, { memberId }),
  assignBulk: (ids: string[], memberId: string) =>
    api.post('/leads/assign-bulk', { ids, memberId }),
  removeBulk: (ids: string[]) => api.post('/leads/delete-bulk', { ids }),
  reorder: (status: string, orderedIds: string[], movedId: string) =>
    api.post('/leads/reorder', { status, orderedIds, movedId }),

  addTask: (id: string, body: any) => api.post(`/leads/${id}/tasks`, body),
  updateTask: (id: string, taskId: string, body: any) =>
    api.put(`/leads/${id}/tasks/${taskId}`, body),
  removeTask: (id: string, taskId: string) =>
    api.del(`/leads/${id}/tasks/${taskId}`),

  // Lead automation flows (leadFlowApi)
  flows: () => api.get('/lead-flows'),
  flow: (id: string) => api.get(`/lead-flows/${id}`),
  createFlow: (body: any) => api.post('/lead-flows', body),
  updateFlow: (id: string, body: any) => api.put(`/lead-flows/${id}`, body),
  removeFlow: (id: string) => api.del(`/lead-flows/${id}`),
  testFlow: (id: string, body?: any) =>
    api.post(`/lead-flows/${id}/test`, body || {}),
  flowLogs: (id: string) => api.get(`/lead-flows/${id}/logs`),
};

export { api };
export default leadsApi;
