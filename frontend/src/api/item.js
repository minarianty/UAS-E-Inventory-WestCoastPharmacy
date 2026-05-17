import axiosInstance from './axios';
import { getToken } from '../utils/authStorage';

export const getItemsApi = async () => {
  const token = getToken();

  const response = await axiosInstance.get('/api/items', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};