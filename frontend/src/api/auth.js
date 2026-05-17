import axiosInstance from './axios';

export const loginApi = async (data) => {
  const response = await axiosInstance.post('/api/login', data);
  return response.data;
};

export const meApi = async (token) => {
  const response = await axiosInstance.get('/api/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};

export const logoutApi = async (token) => {
  const response = await axiosInstance.post(
    '/api/logout',
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};