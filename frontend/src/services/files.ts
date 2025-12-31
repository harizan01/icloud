import api from './api';
import { FileItem, PaginatedResponse, ApiResponse } from '../types';

interface UploadResponse {
    files: FileItem[];
}

interface FileListParams {
    page?: number;
    limit?: number;
    folderId?: string | null;
    showDeleted?: boolean;
    fileType?: string;
    search?: string;
    sort?: string;
}

export const fileService = {
    async upload(files: File[], folderId?: string | null): Promise<FileItem[]> {
        const formData = new FormData();
        files.forEach((file) => {
            formData.append('files', file);
        });
        if (folderId) {
            formData.append('folderId', folderId);
        }

        const response = await api.post<ApiResponse<UploadResponse>>('/files/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data.data!.files;
    },

    async list(params: FileListParams = {}): Promise<PaginatedResponse<FileItem>> {
        const response = await api.get<ApiResponse & PaginatedResponse<FileItem>>('/files', {
            params,
        });
        return {
            data: response.data.data as FileItem[],
            pagination: response.data.pagination,
        };
    },

    async get(id: string): Promise<FileItem> {
        const response = await api.get<ApiResponse<{ file: FileItem }>>(`/files/${id}`);
        return response.data.data!.file;
    },

    async download(id: string): Promise<{ downloadUrl: string; filename: string }> {
        const response = await api.get<ApiResponse<{ downloadUrl: string; filename: string }>>(
            `/files/${id}/download`
        );
        return response.data.data!;
    },

    async delete(id: string): Promise<void> {
        await api.delete(`/files/${id}`);
    },

    async permanentDelete(id: string): Promise<void> {
        await api.delete(`/files/${id}/permanent`);
    },

    async update(id: string, data: { name?: string; folderId?: string | null }): Promise<FileItem> {
        const response = await api.put<ApiResponse<{ file: FileItem }>>(`/files/${id}`, data);
        return response.data.data!.file;
    },

    async copy(id: string, folderId?: string | null): Promise<FileItem> {
        const response = await api.post<ApiResponse<{ file: FileItem }>>(`/files/${id}/copy`, {
            folderId,
        });
        return response.data.data!.file;
    },

    async restore(id: string): Promise<void> {
        await api.post(`/files/restore/${id}`);
    },

    async getTrash(page = 1, limit = 50): Promise<PaginatedResponse<FileItem>> {
        const response = await api.get<ApiResponse & PaginatedResponse<FileItem>>('/files/trash', {
            params: { page, limit },
        });
        return {
            data: response.data.data as FileItem[],
            pagination: response.data.pagination,
        };
    },

    async emptyTrash(): Promise<{ deletedCount: number; reclaimedSpace: number }> {
        const response = await api.delete<ApiResponse<{ deletedCount: number; reclaimedSpace: number }>>(
            '/files/trash'
        );
        return response.data.data!;
    },
};
