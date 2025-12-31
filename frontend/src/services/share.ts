import api from './api';
import { ShareLink, CreateShareOptions, PaginatedResponse, ApiResponse } from '../types';

interface SharedFileInfo {
    requiresPassword: boolean;
    file: {
        filename: string;
        size: number;
        mimeType: string;
    };
    expiresAt?: string;
    downloadsRemaining?: number;
}

interface SharedFileAccess {
    file: {
        filename: string;
        size: number;
        mimeType: string;
    };
    downloadUrl: string;
    downloadsRemaining?: number;
}

export const shareService = {
    async create(options: CreateShareOptions): Promise<ShareLink> {
        const response = await api.post<ApiResponse<{ shareLink: ShareLink; file: { id: string; filename: string } }>>(
            '/share/create',
            options
        );
        return response.data.data!.shareLink;
    },

    async list(page = 1, limit = 50): Promise<PaginatedResponse<ShareLink>> {
        const response = await api.get<ApiResponse & PaginatedResponse<ShareLink>>('/share', {
            params: { page, limit },
        });
        return {
            data: response.data.data as ShareLink[],
            pagination: response.data.pagination,
        };
    },

    async revoke(id: string): Promise<void> {
        await api.delete(`/share/${id}`);
    },

    async update(
        id: string,
        options: { expiresAt?: string | null; password?: string | null; maxDownloads?: number | null }
    ): Promise<ShareLink> {
        const response = await api.put<ApiResponse<{ shareLink: ShareLink }>>(`/share/${id}`, options);
        return response.data.data!.shareLink;
    },

    // Public endpoints (no auth required)
    async getInfo(token: string): Promise<SharedFileInfo> {
        const response = await api.get<ApiResponse<SharedFileInfo>>(`/share/${token}/info`);
        return response.data.data!;
    },

    async access(token: string, password?: string): Promise<SharedFileAccess> {
        const response = await api.get<ApiResponse<SharedFileAccess>>(`/share/${token}`, {
            params: { password },
        });
        return response.data.data!;
    },
};
