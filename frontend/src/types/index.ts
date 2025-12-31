// User types
export interface User {
    id: string;
    email: string;
    name: string | null;
    storageUsed: number;
    storageLimit: number;
    createdAt: string;
}

// Auth types
export interface AuthState {
    user: User | null;
    accessToken: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterCredentials extends LoginCredentials {
    name?: string;
}

// File types
export interface FileItem {
    id: string;
    filename: string;
    size: number;
    mimeType: string;
    category: FileCategory;
    folderId: string | null;
    isDeleted?: boolean;
    deletedAt?: string;
    createdAt: string;
    updatedAt: string;
}

export type FileCategory = 'images' | 'videos' | 'audio' | 'documents' | 'archives' | 'other';

// Folder types
export interface Folder {
    id: string;
    name: string;
    parentFolderId: string | null;
    path: string;
    subfolderCount?: number;
    fileCount?: number;
    createdAt: string;
    updatedAt?: string;
}

export interface FolderTreeNode {
    id: string;
    name: string;
    path: string;
    children: FolderTreeNode[];
}

export interface Breadcrumb {
    id: string;
    name: string;
}

// Share types
export interface ShareLink {
    id: string;
    token: string;
    url: string;
    expiresAt: string | null;
    isExpired?: boolean;
    downloadCount: number;
    maxDownloads: number | null;
    hasPassword: boolean;
    createdAt: string;
    file: {
        id: string;
        filename: string;
        size: number;
        isDeleted?: boolean;
    };
}

export interface CreateShareOptions {
    fileId: string;
    expiresAt?: string;
    password?: string;
    maxDownloads?: number;
}

// Storage types
export interface StorageUsage {
    used: number;
    usedFormatted: string;
    limit: number;
    limitFormatted: string;
    remaining: number;
    remainingFormatted: string;
    percentage: number;
}

export interface StorageBreakdownItem {
    category: FileCategory;
    count: number;
    size: number;
    sizeFormatted: string;
    percentage: number;
}

export interface StorageBreakdown {
    breakdown: StorageBreakdownItem[];
    trash: {
        count: number;
        size: number;
        sizeFormatted: string;
    };
    totals: StorageUsage;
}

// Pagination
export interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: Pagination;
}

// API Response types
export interface ApiResponse<T = unknown> {
    success: boolean;
    message?: string;
    data?: T;
}

export interface ApiError {
    success: false;
    message: string;
    errors?: Array<{
        field: string;
        message: string;
    }>;
}

// Upload types
export interface UploadProgress {
    file: File;
    progress: number;
    status: 'pending' | 'uploading' | 'success' | 'error';
    error?: string;
}

// View types
export type ViewMode = 'grid' | 'list';
export type SortField = 'created_at' | 'original_filename' | 'file_size';
export type SortDirection = 'asc' | 'desc';

export interface SortOption {
    field: SortField;
    direction: SortDirection;
    label: string;
}
