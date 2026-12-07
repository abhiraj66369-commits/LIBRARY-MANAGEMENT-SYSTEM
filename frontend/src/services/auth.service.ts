import api from './api';
import type { ApiResponse, User } from '../types';

export interface LoginCredentials {
  identifier: string; // username or email
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const res = await api.post('/auth/login', {
      username: credentials.identifier,
      password: credentials.password,
    });
    return {
      token: res.data.accessToken || res.data.token,
      user: res.data.user,
    };
  },

  async getProfile(): Promise<User> {
    const res = await api.get('/auth/profile');
    return res.data;
  },

  async updateProfile(data: { fullName?: string; email?: string; currentPassword?: string; newPassword?: string }): Promise<User> {
    const res = await api.put('/auth/profile', data);
    return res.data;
  },
};
