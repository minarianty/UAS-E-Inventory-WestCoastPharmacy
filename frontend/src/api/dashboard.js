import axiosInstance from './axios';
import { getToken } from '../utils/authStorage';

export const getDashboardApi = async () => {
  const token = getToken();

  const response = await axiosInstance.get('/api/dashboard', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};