import { FileCategory } from '../types';

/**
 * Format bytes to human readable size
 */
export const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Format date to relative time or full date
 */
export const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;

    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
};

/**
 * Format date to full date time
 */
export const formatDateTime = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

/**
 * Get file category from MIME type
 */
export const getFileCategory = (mimeType: string): FileCategory => {
    if (!mimeType) return 'other';

    if (mimeType.startsWith('image/')) return 'images';
    if (mimeType.startsWith('video/')) return 'videos';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (
        mimeType.startsWith('text/') ||
        mimeType === 'application/pdf' ||
        mimeType.includes('document') ||
        mimeType.includes('spreadsheet') ||
        mimeType.includes('presentation')
    ) return 'documents';
    if (
        mimeType.includes('zip') ||
        mimeType.includes('tar') ||
        mimeType.includes('rar') ||
        mimeType.includes('compressed')
    ) return 'archives';

    return 'other';
};

/**
 * Get file icon name based on MIME type
 */
export const getFileIconName = (mimeType: string): string => {
    const category = getFileCategory(mimeType);

    switch (category) {
        case 'images':
            return 'Image';
        case 'videos':
            return 'Video';
        case 'audio':
            return 'Music';
        case 'documents':
            if (mimeType === 'application/pdf') return 'FileText';
            if (mimeType.includes('spreadsheet')) return 'Table';
            if (mimeType.includes('presentation')) return 'Presentation';
            return 'FileText';
        case 'archives':
            return 'Archive';
        default:
            return 'File';
    }
};

/**
 * Get category color
 */
export const getCategoryColor = (category: FileCategory): string => {
    switch (category) {
        case 'images':
            return 'bg-pink-100 text-pink-600 dark:bg-pink-900/20 dark:text-pink-400';
        case 'videos':
            return 'bg-purple-100 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400';
        case 'audio':
            return 'bg-cyan-100 text-cyan-600 dark:bg-cyan-900/20 dark:text-cyan-400';
        case 'documents':
            return 'bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400';
        case 'archives':
            return 'bg-orange-100 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400';
        default:
            return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400';
    }
};

/**
 * Get category label
 */
export const getCategoryLabel = (category: FileCategory): string => {
    switch (category) {
        case 'images':
            return 'Images';
        case 'videos':
            return 'Videos';
        case 'audio':
            return 'Audio';
        case 'documents':
            return 'Documents';
        case 'archives':
            return 'Archives';
        default:
            return 'Other';
    }
};

/**
 * Check if file is previewable
 */
export const isPreviewable = (mimeType: string): boolean => {
    const previewableTypes = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/svg+xml',
        'video/mp4',
        'video/webm',
        'application/pdf',
        'text/plain',
        'text/markdown',
        'text/html',
        'text/css',
        'text/javascript',
        'application/json',
    ];

    return previewableTypes.some(type => mimeType.startsWith(type.split('/')[0] + '/') || mimeType === type);
};

/**
 * Truncate filename if too long
 */
export const truncateFilename = (filename: string, maxLength = 30): string => {
    if (filename.length <= maxLength) return filename;

    const ext = filename.lastIndexOf('.');
    if (ext === -1) {
        return filename.substring(0, maxLength - 3) + '...';
    }

    const name = filename.substring(0, ext);
    const extension = filename.substring(ext);
    const maxNameLength = maxLength - extension.length - 3;

    if (maxNameLength <= 0) {
        return filename.substring(0, maxLength - 3) + '...';
    }

    return name.substring(0, maxNameLength) + '...' + extension;
};

/**
 * Copy text to clipboard
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (error) {
        console.error('Failed to copy to clipboard:', error);
        return false;
    }
};

/**
 * Download file from URL
 */
export const downloadFile = (url: string, filename: string): void => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

/**
 * Generate a random color for folder icon
 */
export const getFolderColor = (name: string): string => {
    const colors = [
        'text-blue-500',
        'text-green-500',
        'text-yellow-500',
        'text-purple-500',
        'text-pink-500',
        'text-cyan-500',
        'text-orange-500',
    ];

    // Simple hash based on folder name
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }

    return colors[Math.abs(hash) % colors.length];
};
