/**
 * Leadnator mobile — WhatsApp API (ports web frontend/src/api/whatsapp.js).
 */

import { api, getToken } from './client';
import { API_BASE_URL } from '../config';

async function uploadForm(path: string, file: any, extra?: Record<string, string>) {
  const token = await getToken();
  const fd = new FormData();
  fd.append('file', file);
  if (extra) Object.entries(extra).forEach(([k, v]) => fd.append(k, v));
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: fd as any,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Upload failed (${res.status})`);
  return data;
}

export const waApi = {
  status: () => api.get('/wa/status'),
  accountInfo: () => api.get('/wa/account-info'),
  accountDiag: () => api.get('/wa/diag'),
  connect: (body: any) => api.post('/wa/connect', body),
  disconnect: () => api.post('/wa/disconnect'),

  // Phone numbers
  numbers: () => api.get('/wa/numbers'),
  setActiveNumber: (phoneNumberId: string) =>
    api.put('/wa/active-number', { phoneNumberId }),
  addPhoneNumber: (body: any) => api.post('/wa/phone-numbers', body),
  deletePhoneNumber: (id: string) => api.del(`/wa/phone-numbers/${id}`),
  phoneProfile: (id: string) => api.get(`/wa/phone-numbers/${id}/profile`),
  updatePhoneProfile: (id: string, body: any) =>
    api.post(`/wa/phone-numbers/${id}/profile`, body),
  updatePhoneDisplayName: (id: string, name: string) =>
    api.post(`/wa/phone-numbers/${id}/display-name`, { name }),

  // Templates
  templates: () => api.get('/wa/templates'),
  createTemplate: (body: any) => api.post('/wa/templates', body),
  deleteTemplate: (name: string, id?: string) =>
    api.del('/wa/templates', id ? { name, hsm_id: id } : { name }),

  // Contacts
  contacts: (q?: string) => api.get('/wa/contacts', q ? { q } : undefined),
  createContact: (body: any) => api.post('/wa/contacts', body),
  updateContact: (id: string, body: any) => api.put(`/wa/contacts/${id}`, body),
  deleteContact: (id: string) => api.del(`/wa/contacts/${id}`),
  bulkContacts: (contacts: any[]) => api.post('/wa/contacts/bulk', { contacts }),

  // Campaigns / broadcasts
  campaigns: () => api.get('/wa/campaigns'),
  createCampaign: (body: any) => api.post('/wa/campaigns', body),
  bulkMessages: (body: any) => api.post('/wa/bulk-messages', body),

  // Sending
  sendTemplate: (body: any) => api.post('/wa/send-template', body),
  sendText: (body: any) => api.post('/wa/send-text', body),

  // Conversations / inbox
  conversations: () => api.get('/wa/conversations'),
  conversation: (phone: string) =>
    api.get(`/wa/conversations/${encodeURIComponent(phone)}`),
  reply: (phone: string, body: string) =>
    api.post(`/wa/conversations/${encodeURIComponent(phone)}/reply`, { body }),
  deleteConversation: (phone: string) =>
    api.del(`/wa/conversations/${encodeURIComponent(phone)}`),
  markConversationRead: (phone: string) =>
    api.post(`/wa/conversations/${encodeURIComponent(phone)}/read`),

  // Analytics / reports
  stats: () => api.get('/wa/stats'),
  analytics: (days?: number) =>
    api.get('/wa/analytics', days ? { days } : undefined),
  reports: (q?: any) => api.get('/wa/reports', q),

  // Labels
  labels: () => api.get('/wa/labels'),
  createLabel: (body: any) => api.post('/wa/labels', body),
  updateLabel: (id: string, body: any) => api.put(`/wa/labels/${id}`, body),
  deleteLabel: (id: string) => api.del(`/wa/labels/${id}`),

  // Automation flows
  flows: () => api.get('/wa/flows'),
  flow: (id: string) => api.get(`/wa/flows/${id}`),
  createFlow: (body: any) => api.post('/wa/flows', body),
  updateFlow: (id: string, body: any) => api.put(`/wa/flows/${id}`, body),
  deleteFlow: (id: string) => api.del(`/wa/flows/${id}`),

  // Chatbots
  chatbots: () => api.get('/wa/chatbots'),
  chatbot: (id: string) => api.get(`/wa/chatbots/${id}`),
  createChatbot: (body: any) => api.post('/wa/chatbots', body),
  updateChatbot: (id: string, body: any) => api.put(`/wa/chatbots/${id}`, body),
  deleteChatbot: (id: string) => api.del(`/wa/chatbots/${id}`),
  simulateChatbot: (id: string, body: any) =>
    api.post(`/wa/chatbots/${id}/simulate`, body || {}),

  // Forms (Meta flows)
  metaFlows: () => api.get('/wa/meta-flows'),
  metaFlow: (id: string) => api.get(`/wa/meta-flows/${id}`),
  createMetaFlow: (body: any) => api.post('/wa/meta-flows', body),
  publishMetaFlow: (id: string) => api.post(`/wa/meta-flows/${id}/publish`),
  deleteMetaFlow: (id: string) => api.del(`/wa/meta-flows/${id}`),

  // Ice breakers
  iceBreakers: (phoneNumberId?: string) =>
    api.get('/wa/ice-breakers', phoneNumberId ? { phoneNumberId } : undefined),
  saveIceBreakers: (body: any) => api.post('/wa/ice-breakers', body),

  // Webhook
  webhook: () => api.get('/wa/webhook'),
  rotateVerifyToken: () => api.post('/wa/webhook/rotate-token'),
  setVerifyToken: (token: string) =>
    api.put('/wa/webhook/verify-token', { token }),

  // Media
  uploadMedia: (file: any) => uploadForm('/wa/media/upload', file),
  replyMedia: (phone: string, file: any, caption?: string) =>
    uploadForm(
      `/wa/conversations/${encodeURIComponent(phone)}/reply-media`,
      file,
      caption ? { caption } : undefined,
    ),
};

export default waApi;
