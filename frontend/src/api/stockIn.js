import axiosInstance from './axios';
import { getToken } from '../utils/authStorage';

export const getStockInsApi = async () => {
  const token = getToken();

  const response = await axiosInstance.get('/api/stock-in', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};