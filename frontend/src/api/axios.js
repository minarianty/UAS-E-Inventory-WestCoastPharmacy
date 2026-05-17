import axios from 'axios';

const api = axios.create({
  // Kosongkan baseURL agar menggunakan domain yang sama dengan frontend
  // Ini cara paling stabil untuk koneksi satu hosting (Shared Hosting)
  baseURL: import.meta.env.VITE_API_URL || '',
  withCredentials: true,
  headers: {
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  },
});

export default api;