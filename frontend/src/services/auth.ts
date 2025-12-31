import api from './api';
import { User, LoginCredentials, RegisterCredentials, ApiResponse } from '../types';

interface AuthResponse {
    user: User;
    accessToken: string;
    refreshToken: string;
}

export const authService = {
    async register(credentials: RegisterCredentials): Promise<AuthResponse> {
        const response = await api.post<ApiResponse<AuthResponse>>('/auth/register', credentials);
        return response.data.data!;
    },

    async login(credentials: LoginCredentials): Promise<AuthResponse> {
        const response = await api.post<ApiResponse<AuthResponse>>('/auth/login', credentials);
        return response.data.data!;
    },

    async logout(refreshToken?: string): Promise<void> {
        await api.post('/auth/logout', { refreshToken });
    },

    async getMe(): Promise<User> {
        const response = await api.get<ApiResponse<{ user: User }>>('/auth/me');
        return response.data.data!.user;
    },

    async changePassword(currentPassword: string, newPassword: string): Promise<void> {
        await api.post('/auth/change-password', { currentPassword, newPassword });
    },

    async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
        const response = await api.post<ApiResponse<{ accessToken: string }>>('/auth/refresh', {
            refreshToken,
        });
        return response.data.data!;
    },
};
