import api from './api';
import { Folder, FolderTreeNode, FileItem, Breadcrumb, ApiResponse } from '../types';

interface FolderContentsResponse {
    folder: Folder;
    breadcrumb: Breadcrumb[];
    subfolders: Folder[];
    files: FileItem[];
}

export const folderService = {
    async create(name: string, parentFolderId?: string | null): Promise<Folder> {
        const response = await api.post<ApiResponse<{ folder: Folder }>>('/folders', {
            name,
            parentFolderId,
        });
        return response.data.data!.folder;
    },

    async list(parentFolderId?: string | null): Promise<Folder[]> {
        const response = await api.get<ApiResponse<{ folders: Folder[] }>>('/folders', {
            params: { parentFolderId },
        });
        return response.data.data!.folders;
    },

    async getContents(id: string): Promise<FolderContentsResponse> {
        const response = await api.get<ApiResponse<FolderContentsResponse>>(`/folders/${id}`);
        return response.data.data!;
    },

    async update(id: string, data: { name?: string; parentFolderId?: string | null }): Promise<Folder> {
        const response = await api.put<ApiResponse<{ folder: Folder }>>(`/folders/${id}`, data);
        return response.data.data!.folder;
    },

    async delete(id: string): Promise<void> {
        await api.delete(`/folders/${id}`);
    },

    async getTree(): Promise<FolderTreeNode[]> {
        const response = await api.get<ApiResponse<{ tree: FolderTreeNode[] }>>('/folders/tree');
        return response.data.data!.tree;
    },
};
