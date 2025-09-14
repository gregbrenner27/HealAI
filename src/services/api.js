import axios from 'axios';

// Get API configuration from environment variables
const API_KEY = process.env.REACT_APP_API_KEY;
const BASE_URL = process.env.REACT_APP_API_BASE_URL || 'https://api.example.com';

// Create axios instance with default configuration
const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add API key to requests
apiClient.interceptors.request.use(
  (config) => {
    if (API_KEY) {
      // OpenAI uses Authorization header with Bearer token
      config.headers['Authorization'] = `Bearer ${API_KEY}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

// API service functions
export const apiService = {
  // Generic GET request
  get: async (endpoint, params = {}) => {
    try {
      const response = await apiClient.get(endpoint, { params });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || error.message || 'API request failed');
    }
  },

  // Generic POST request
  post: async (endpoint, data = {}) => {
    try {
      const response = await apiClient.post(endpoint, data);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || error.message || 'API request failed');
    }
  },

  // Generic PUT request
  put: async (endpoint, data = {}) => {
    try {
      const response = await apiClient.put(endpoint, data);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || error.message || 'API request failed');
    }
  },

  // Generic DELETE request
  delete: async (endpoint) => {
    try {
      const response = await apiClient.delete(endpoint);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.data?.message || error.message || 'API request failed');
    }
  },

  // Test API connection
  testConnection: async () => {
    try {
      const response = await apiClient.get('/health');
      return response.data;
    } catch (error) {
      // If /health doesn't exist, try a simple GET to root
      try {
        const response = await apiClient.get('/');
        return { status: 'connected', data: response.data };
      } catch (fallbackError) {
        throw new Error('Unable to connect to API');
      }
    }
  },
};

// Export the configured client for custom requests
export default apiClient;
