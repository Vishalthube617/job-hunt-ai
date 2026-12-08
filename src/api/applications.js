import apiClient from './client.js';

export const APPLICATION_STATUSES = [
  'Wishlist',
  'Applied',
  'Interview',
  'Offer',
  'Rejected',
];

export async function fetchApplications({ status, search, sort = '-createdAt' } = {}) {
  const params = {};
  if (status && status !== 'All') {
    params.status = status;
  }
  if (search && search.trim()) {
    params.search = search.trim();
  }
  if (sort) {
    params.sort = sort;
  }
  const { data } = await apiClient.get('/applications', { params });
  return data;
}

export async function fetchApplicationById(id) {
  const { data } = await apiClient.get(`/applications/${id}`);
  return data;
}

export async function createApplication(payload) {
  const { data } = await apiClient.post('/applications', payload);
  return data;
}

export async function updateApplication(id, payload) {
  const { data } = await apiClient.put(`/applications/${id}`, payload);
  return data;
}

export async function updateApplicationStatus(id, status) {
  const { data } = await apiClient.patch(`/applications/${id}/status`, { status });
  return data;
}

export async function deleteApplication(id) {
  const { data } = await apiClient.delete(`/applications/${id}`);
  return data;
}

export async function generateCoverLetter(id) {
  const { data } = await apiClient.post(`/applications/${id}/cover-letter`, null, {
    timeout: 60000,
  });
  return data;
}

export async function generateInterviewQuestions(id) {
  const { data } = await apiClient.post(`/applications/${id}/interview-questions`, null, {
    timeout: 60000,
  });
  return data;
}
