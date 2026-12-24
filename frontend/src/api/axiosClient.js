import axios from 'axios';

const rawBaseURL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:8080' : '');

const baseURL = rawBaseURL.replace(/\/+$/, '');

if (!baseURL && import.meta.env.PROD) {
  console.warn(
    'VITE_API_BASE_URL is not set. Configure it in your Railway frontend service variables before building.'
  );
}

const axiosClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  withCredentials: true,
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('agrisense_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear stale token; future login flow can redirect here
      localStorage.removeItem('agrisense_token');
    }

    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected network error occurred.';

    return Promise.reject(Object.assign(error, { userMessage: message }));
  }
);

export const checkBackendHealth = async () => {
  const response = await axiosClient.get('/actuator/health');
  return response.data;
};

export default axiosClient;
