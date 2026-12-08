import apiClient from './client.js';

export async function fetchResumeMetadata() {
  const { data } = await apiClient.get('/resume');
  return data;
}

export async function uploadResume(file) {
  const formData = new FormData();
  formData.append('resume', file);
  const { data } = await apiClient.post('/resume/upload', formData, {
    timeout: 60000,
  });
  return data;
}

export async function deleteResume() {
  const { data } = await apiClient.delete('/resume');
  return data;
}
