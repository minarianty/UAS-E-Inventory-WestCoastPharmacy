import axiosInstance from './axios';
import { getToken } from '../utils/authStorage';

export const getDistributorsApi = async () => {
  const token = getToken();

  const response = await axiosInstance.get('/api/distributors', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};