
import api from '../api-client';
import type {
  ApiResponse,
  LoginInput,
  LoginResult,
} from '../../types/api';

export interface RegisterInput {
  full_name: string;
  username: string;
  email: string;
  password: string;
}

export interface RegisterResult {
  id: number;
  full_name: string;
  username: string;
  email: string;
}

export const authApi = {

  /**
   * POST /auth/login
   * Authenticates user and returns session tokens.
   */
  async login(payload: LoginInput): Promise<LoginResult | null> {
    const response = await api.post<ApiResponse<LoginResult>>(
      '/auth/login',
      payload
    );

    return response.data.data;
  },

  /**
   * POST /auth/register
   * Creates a new user account.
   */
  async register(payload: RegisterInput): Promise<RegisterResult | null> {
    const response = await api.post<ApiResponse<RegisterResult>>(
      '/auth/register',
      payload
    );

    return response.data.data;
  },

  /**
   * POST /auth/refresh-token
   * Exchanges refresh token for a new token pair.
   */
  async refresh(refreshToken: string): Promise<LoginResult | null> {
    const response = await api.post<ApiResponse<LoginResult>>(
      '/auth/refresh-token',
      {
        refresh_token: refreshToken,
      }
    );

    return response.data.data;
  },
};
