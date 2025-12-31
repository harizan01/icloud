import api from './api';
import { StorageUsage, StorageBreakdown, FileItem, ApiResponse } from '../types';

interface DashboardStats {
    fileCount: number;
    folderCount: number;
    shareCount: number;
    trashCount: number;
    storage: StorageUsage;
}

export const storageService = {
    async getUsage(): Promise<StorageUsage> {
        const response = await api.get<ApiResponse<StorageUsage>>('/storage/usage');
        return response.data.data!;
    },

    async getBreakdown(): Promise<StorageBreakdown> {
        const response = await api.get<ApiResponse<StorageBreakdown>>('/storage/breakdown');
        return response.data.data!;
    },

    async getRecentFiles(limit = 10): Promise<FileItem[]> {
        const response = await api.get<ApiResponse<{ files: FileItem[] }>>('/storage/recent', {
            params: { limit },
        });
        return response.data.data!.files;
    },

    async getStats(): Promise<DashboardStats> {
        const response = await api.get<ApiResponse<DashboardStats>>('/storage/stats');
        return response.data.data!;
    },
};
