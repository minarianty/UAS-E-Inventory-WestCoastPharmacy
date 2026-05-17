import axiosInstance from './axios';
import { getToken } from '../utils/authStorage';

export const getSalesApi = async () => {
  const token = getToken();

  const response = await axiosInstance.get('/api/sales', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};