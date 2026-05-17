export const saveToken = (token) => {
  localStorage.setItem('token', token);
};

export const getToken = () => {
  return localStorage.getItem('token');
};

export const removeToken = () => {
  localStorage.removeItem('token');
};

export const saveUser = (user) => {
  localStorage.setItem('user', JSON.stringify(user));
};

export const getUser = () => {
  const user = localStorage.getItem('user');

  if (!user) {
    return null;
  }

  try {
    return JSON.parse(user);
  } catch (error) {
    return null;
  }
};

export const getRole = () => {
  const user = getUser();
  return user?.role || null;
};

export const removeUser = () => {
  localStorage.removeItem('user');
};

export const clearAuthStorage = () => {
  removeToken();
  removeUser();
};