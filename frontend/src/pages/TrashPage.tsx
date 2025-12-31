import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Trash2,
    RotateCcw,
    AlertTriangle,
    File,
    Image,
    Video,
    Music,
    FileText,
    Archive,
    Loader2,
} from 'lucide-react';
import { fileService } from '../services/files';
import { formatFileSize, formatDate, getCategoryColor } from '../utils/helpers';
import { FileCategory } from '../types';
import toast from 'react-hot-toast';

const TrashPage: React.FC = () => {
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['trashFiles'],
        queryFn: () => fileService.getTrash(),
    });

    const restoreMutation = useMutation({
        mutationFn: (id: string) => fileService.restore(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['trashFiles'] });
            queryClient.invalidateQueries({ queryKey: ['files'] });
            toast.success('File restored successfully');
        },
        onError: (error: any) => {
            toast.error(error?.response?.data?.message || 'Failed to restore file');
        },
    });

    const permanentDeleteMutation = useMutation({
        mutationFn: (id: string) => fileService.permanentDelete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['trashFiles'] });
            toast.success('File permanently deleted');
        },
        onError: (error: any) => {
            toast.error(error?.response?.data?.message || 'Failed to delete file');
        },
    });

    const emptyTrashMutation = useMutation({
        mutationFn: () => fileService.emptyTrash(),
        onSuccess: (result) => {
            queryClient.invalidateQueries({ queryKey: ['trashFiles'] });
            toast.success(`${result.deletedCount} file(s) permanently deleted`);
        },
        onError: (error: any) => {
            toast.error(error?.response?.data?.message || 'Failed to empty trash');
        },
    });

    const getCategoryIcon = (category: FileCategory) => {
        switch (category) {
            case 'images':
                return Image;
            case 'videos':
                return Video;
            case 'audio':
                return Music;
            case 'documents':
                return FileText;
            case 'archives':
                return Archive;
            default:
                return File;
        }
    };

    const files = data?.data || [];

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Trash2 className="w-6 h-6 text-red-500" />
                        Trash
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Files in trash will be permanently deleted after 30 days
                    </p>
                </div>

                {files.length > 0 && (
                    <button
                        onClick={() => {
                            if (confirm('Are you sure you want to permanently delete all files in trash? This action cannot be undone.')) {
                                emptyTrashMutation.mutate();
                            }
                        }}
                        disabled={emptyTrashMutation.isPending}
                        className="btn-danger gap-2"
                    >
                        {emptyTrashMutation.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Trash2 className="w-4 h-4" />
                        )}
                        Empty Trash
                    </button>
                )}
            </div>

            {/* Content */}
            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
                </div>
            ) : files.length === 0 ? (
                <div className="card p-12 text-center">
                    <div className="w-20 h-20 mx-auto mb-4 bg-gray-100 dark:bg-dark-700 rounded-full flex items-center justify-center">
                        <Trash2 className="w-10 h-10 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        Trash is empty
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400">
                        Files you delete will appear here
                    </p>
                </div>
            ) : (
                <div className="card overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-dark-700/50 text-left text-sm text-gray-500 dark:text-gray-400">
                                <th className="px-4 py-3 font-medium">Name</th>
                                <th className="px-4 py-3 font-medium hidden sm:table-cell">Size</th>
                                <th className="px-4 py-3 font-medium hidden md:table-cell">Deleted</th>
                                <th className="px-4 py-3 font-medium text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y dark:divide-dark-700">
                            {files.map((file) => {
                                const Icon = getCategoryIcon(file.category);
                                return (
                                    <tr key={file.id} className="hover:bg-gray-50 dark:hover:bg-dark-700/50">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-1.5 rounded ${getCategoryColor(file.category)}`}>
                                                    <Icon className="w-4 h-4" />
                                                </div>
                                                <span className="font-medium text-gray-900 dark:text-white truncate max-w-xs">
                                                    {file.filename}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">
                                            {formatFileSize(file.size)}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden md:table-cell">
                                            {file.deletedAt ? formatDate(file.deletedAt) : '-'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => restoreMutation.mutate(file.id)}
                                                    disabled={restoreMutation.isPending}
                                                    className="btn-secondary text-sm py-1.5 px-3"
                                                >
                                                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                                                    Restore
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        if (confirm(`Permanently delete "${file.filename}"? This cannot be undone.`)) {
                                                            permanentDeleteMutation.mutate(file.id);
                                                        }
                                                    }}
                                                    disabled={permanentDeleteMutation.isPending}
                                                    className="btn-danger text-sm py-1.5 px-3"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Warning */}
            {files.length > 0 && (
                <div className="flex items-start gap-3 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800">
                    <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="font-medium text-yellow-800 dark:text-yellow-300">
                            Files in trash will be permanently deleted
                        </p>
                        <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-0.5">
                            After 30 days, files in trash will be automatically and permanently deleted. You can restore files before that time.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TrashPage;
