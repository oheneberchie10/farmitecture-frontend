// src/services/api.js
import axios from "axios";

// Base API configuration
const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL || "http://localhost:3000/api";

// Request deduplication map
const ongoingRequests = new Map();

// Create axios instance with default configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds timeout for retry scenarios
  headers: {
    "Content-Type": "application/json",
  },
});

// Retry logic for rate limiting
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const retryRequest = async (requestConfig, retryCount = 0, maxRetries = 3) => {
  try {
    return await api.request(requestConfig);
  } catch (error) {
    if (error.response?.status === 429 && retryCount < maxRetries) {
      const delay = Math.pow(2, retryCount) * 1000 + Math.random() * 1000; // Exponential backoff with jitter
      console.log(`🔄 Rate limited, retrying in ${Math.round(delay)}ms (attempt ${retryCount + 1}/${maxRetries})`);
      await sleep(delay);
      return retryRequest(requestConfig, retryCount + 1, maxRetries);
    }
    throw error;
  }
};

// Request interceptor for debugging and auth token
api.interceptors.request.use(
  (config) => {
    console.log(
      `🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`
    );
    
    // Add auth token to requests if available
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log(`🔐 Added auth token to request: ${config.url}`);
    } else {
      console.log(`⚠️ No auth token found for request: ${config.url}`);
    }
    
    return config;
  },
  (error) => {
    console.error("❌ API Request Error:", error);
    return Promise.reject(error);
  }
);

// Response interceptor for debugging and error handling
api.interceptors.response.use(
  (response) => {
    console.log(`✅ API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error(
      "❌ API Response Error:",
      error.response?.status,
      error.response?.data || error.message
    );
    // Handle common errors
    if (error.response?.status === 401) {
      console.error("Unauthorized access");
    } else if (error.response?.status === 500) {
      console.error("Server error");
    } else if (error.code === "ECONNREFUSED") {
      console.error(
        "Cannot connect to server. Make sure backend is running on port 3000"
      );
    }
    return Promise.reject(error);
  }
);

// Generic API methods with retry logic and deduplication
export const apiService = {
  // GET request
  get: async (endpoint, params = {}) => {
    const requestKey = `GET:${endpoint}:${JSON.stringify(params)}`;

    // Check if the same request is already ongoing
    if (ongoingRequests.has(requestKey)) {
      console.log(`🔄 Deduplicating request: ${requestKey}`);
      return ongoingRequests.get(requestKey);
    }

    try {
      const requestPromise = retryRequest({
        method: 'get',
        url: endpoint,
        params
      });

      // Store the promise to deduplicate concurrent requests
      ongoingRequests.set(requestKey, requestPromise.then(response => response.data));

      const response = await requestPromise;
      return response.data;
    } catch (error) {
      throw error;
    } finally {
      // Clean up the ongoing request
      ongoingRequests.delete(requestKey);
    }
  },

  // POST request
  post: async (endpoint, data = {}) => {
    try {
      const response = await retryRequest({
        method: 'post',
        url: endpoint,
        data
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // PUT request
  put: async (endpoint, data = {}) => {
    try {
      const response = await retryRequest({
        method: 'put',
        url: endpoint,
        data
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // PATCH request
  patch: async (endpoint, data = {}) => {
    try {
      const response = await retryRequest({
        method: 'patch',
        url: endpoint,
        data
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // DELETE request
  delete: async (endpoint) => {
    try {
      const response = await retryRequest({
        method: 'delete',
        url: endpoint
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
