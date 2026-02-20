// src/services/api.js
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    console.log(`Making ${config.method?.toUpperCase()} request to ${config.url}`);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // give a clearer message for common cases
    const isTimeout = error.code === 'ECONNABORTED';
    const status = error.response?.status;
    console.error(
      'API Error:',
      isTimeout ? `timeout (${error.message})` : (error.response?.data || error.message),
      'status:',
      status
    );
    return Promise.reject(error);
  }
);

export const apiService = {
  // Health check
  healthCheck: () => apiClient.get('/'),

  // Upload dataset
  uploadDataset: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  // Get categories
  getCategories: () => apiClient.get('/categories'),

  // Get analytics
  getAnalytics: () => apiClient.get('/analytics'),

  // Get dataset information
  getDatasetInfo: () => apiClient.get('/dataset-info'),

  // Get available datasets
  getAvailableDatasets: () => apiClient.get('/datasets'),

  // Switch dataset
  switchDataset: (datasetName) => apiClient.post(`/switch-dataset/${datasetName}`),

  // Train models (long timeout)
  trainModels: () => apiClient.post('/train', null, { timeout: 600000 }),

  // Generate forecasts
  generateForecast: (params) => apiClient.post('/forecast', params),

  // Get model metrics
  getModelMetrics: () => apiClient.get('/models/metrics'),
  getAllModelMetrics: () => apiClient.get('/models/metrics/all'),
};

export default apiService;
