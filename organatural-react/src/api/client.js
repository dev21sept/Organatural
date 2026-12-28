import axios from 'axios';

// The backend domain comes from ONE setting: VITE_API_URL in organatural-react/.env
// Every API call (`<domain>/api/...`) and every uploaded image (`<domain>/uploads/...`) is built from it,
// for both the website and the /admin panel.
// Accepts "api.organatural.in", "https://api.organatural.in/", or "https://api.organatural.in/api".
function normaliseBackendUrl(raw) {
  let url = String(raw || '').trim();
  if (!url) return 'http://localhost:5000';
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  return url.replace(/\/+$/, '').replace(/\/api$/i, '');
}

export const API_BASE_URL =
  import.meta.env.DEV && import.meta.env.VITE_USE_DEV_PROXY === 'true'
    ? ''
    : normaliseBackendUrl(import.meta.env.VITE_API_URL);

const api = axios.create({ baseURL: `${API_BASE_URL}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('customer_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const assetUrl = (path) => {
  if (!path) return '';
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return `${API_BASE_URL}${path}`;
};

export default api;
