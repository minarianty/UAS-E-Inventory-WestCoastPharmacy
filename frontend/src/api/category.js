import axiosInstance from './axios';
import { getToken } from '../utils/authStorage';

export const getCategoriesApi = async () => {
  const token = getToken();

  const response = await axiosInstance.get('/api/categories', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};