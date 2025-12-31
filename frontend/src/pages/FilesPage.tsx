import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    Grid,
    List,
    ChevronRight,
    Home,
    Plus,
    FolderPlus,
    Upload,
    Filter,
    SortAsc,
    Loader2,
} from 'lucide-react';
import { fileService } from '../services/files';
import { folderService } from '../services/folders';
import FileGrid from '../components/files/FileGrid';
import UploadModal from '../components/files/UploadModal';
import { FileItem, Folder, ViewMode, Breadcrumb } from '../types';
import { downloadFile } from '../utils/helpers';
import toast from 'react-hot-toast';

const FilesPage: React.FC = () => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [searchParams, setSearchParams] = useSearchParams();

    const folderId = searchParams.get('folder') || null;
    const fileType = searchParams.get('type') || undefined;
    const search = searchParams.get('search') || undefined;

    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [isCreateFolderModalOpen, setIsCreateFolderModalOpen] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');
    const [currentBreadcrumb, setCurrentBreadcrumb] = useState<Breadcrumb[]>([]);

    // Fetch files
    const { data: filesData, isLoading: isFilesLoading } = useQuery({
        queryKey: ['files', folderId, fileType, search],
        queryFn: () =>
            fileService.list({
                folderId: folderId || 'root',
                fileType,
                search,
            }),
    });

    // Fetch folders
    const { data: foldersData, isLoading: isFoldersLoading } = useQuery({
        queryKey: ['folders', folderId],
        queryFn: () => folderService.list(folderId || 'root'),
    });

    // Fetch folder contents if we're in a folder
    const { data: folderContents } = useQuery({
        queryKey: ['folderContents', folderId],
        queryFn: () => folderService.getContents(folderId!),
        enabled: !!folderId,
    });

    // Update breadcrumb when folder changes
    useEffect(() => {
        if (folderContents) {
            setCurrentBreadcrumb(folderContents.breadcrumb);
        } else if (!folderId) {
            setCurrentBreadcrumb([]);
        }
    }, [folderContents, folderId]);

    // Create folder mutation
    const createFolderMutation = useMutation({
        mutationFn: (name: string) => folderService.create(name, folderId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['folders'] });
            setIsCreateFolderModalOpen(false);
            setNewFolderName('');
            toast.success('Folder created successfully!');
        },
        onError: (error: any) => {
            toast.error(error?.response?.data?.message || 'Failed to create folder');
        },
    });

    // Delete file mutation
    const deleteFileMutation = useMutation({
        mutationFn: (id: string) => fileService.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['files'] });
            toast.success('File moved to trash');
        },
        onError: (error: any) => {
            toast.error(error?.response?.data?.message || 'Failed to delete file');
        },
    });

    // Delete folder mutation
    const deleteFolderMutation = useMutation({
        mutationFn: (id: string) => folderService.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['folders'] });
            toast.success('Folder deleted');
        },
        onError: (error: any) => {
            toast.error(error?.response?.data?.message || 'Failed to delete folder');
        },
    });

    const handleFileClick = (file: FileItem) => {
        // For now, just download the file
        handleFileAction('download', file);
    };

    const handleFolderClick = (folder: Folder) => {
        setSearchParams({ folder: folder.id });
    };

    const handleFileAction = async (action: string, file: FileItem) => {
        switch (action) {
            case 'download':
                try {
                    const { downloadUrl, filename } = await fileService.download(file.id);
                    downloadFile(downloadUrl, filename);
                    toast.success('Download started');
                } catch (error: any) {
                    toast.error('Failed to download file');
                }
                break;
            case 'delete':
                if (confirm(`Are you sure you want to delete "${file.filename}"?`)) {
                    deleteFileMutation.mutate(file.id);
                }
                break;
            case 'share':
                // TODO: Open share modal
                toast.success('Share feature coming soon!');
                break;
            case 'rename':
                // TODO: Open rename modal
                toast.success('Rename feature coming soon!');
                break;
            case 'copy':
                // TODO: Copy file
                toast.success('Copy feature coming soon!');
                break;
        }
    };

    const handleFolderAction = async (action: string, folder: Folder) => {
        switch (action) {
            case 'delete':
                if (confirm(`Are you sure you want to delete "${folder.name}" and all its contents?`)) {
                    deleteFolderMutation.mutate(folder.id);
                }
                break;
            case 'rename':
                // TODO: Open rename modal
                toast.success('Rename feature coming soon!');
                break;
        }
    };

    const handleCreateFolder = () => {
        if (newFolderName.trim()) {
            createFolderMutation.mutate(newFolderName.trim());
        }
    };

    const navigateToBreadcrumb = (crumb: Breadcrumb | null) => {
        if (crumb) {
            setSearchParams({ folder: crumb.id });
        } else {
            searchParams.delete('folder');
            setSearchParams(searchParams);
        }
    };

    const isLoading = isFilesLoading || isFoldersLoading;
    const files = filesData?.data || [];
    const folders = foldersData || [];

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        {folderId ? folderContents?.folder.name || 'Loading...' : 'All Files'}
                    </h1>

                    {/* Breadcrumb */}
                    <nav className="flex items-center gap-1 text-sm mt-2 flex-wrap">
                        <button
                            onClick={() => navigateToBreadcrumb(null)}
                            className="flex items-center gap-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                        >
                            <Home className="w-4 h-4" />
                            <span>Home</span>
                        </button>
                        {currentBreadcrumb.map((crumb, index) => (
                            <React.Fragment key={crumb.id}>
                                <ChevronRight className="w-4 h-4 text-gray-400" />
                                <button
                                    onClick={() => navigateToBreadcrumb(crumb)}
                                    className={`hover:text-gray-700 dark:hover:text-gray-200 ${index === currentBreadcrumb.length - 1
                                            ? 'text-gray-900 dark:text-white font-medium'
                                            : 'text-gray-500 dark:text-gray-400'
                                        }`}
                                >
                                    {crumb.name}
                                </button>
                            </React.Fragment>
                        ))}
                    </nav>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsCreateFolderModalOpen(true)}
                        className="btn-secondary gap-2"
                    >
                        <FolderPlus className="w-4 h-4" />
                        <span className="hidden sm:inline">New Folder</span>
                    </button>
                    <button
                        onClick={() => setIsUploadModalOpen(true)}
                        className="btn-primary gap-2"
                    >
                        <Upload className="w-4 h-4" />
                        <span className="hidden sm:inline">Upload</span>
                    </button>

                    {/* View Toggle */}
                    <div className="flex border rounded-lg overflow-hidden dark:border-dark-600">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`p-2 ${viewMode === 'grid'
                                    ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400'
                                    : 'bg-white text-gray-500 hover:bg-gray-50 dark:bg-dark-700 dark:hover:bg-dark-600'
                                }`}
                        >
                            <Grid className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`p-2 ${viewMode === 'list'
                                    ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400'
                                    : 'bg-white text-gray-500 hover:bg-gray-50 dark:bg-dark-700 dark:hover:bg-dark-600'
                                }`}
                        >
                            <List className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Content */}
            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
                </div>
            ) : files.length === 0 && folders.length === 0 ? (
                <div className="card p-12 text-center">
                    <div className="w-20 h-20 mx-auto mb-4 bg-gray-100 dark:bg-dark-700 rounded-full flex items-center justify-center">
                        <Upload className="w-10 h-10 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        No files here yet
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400 mb-6">
                        Upload your first file or create a folder to get started
                    </p>
                    <div className="flex justify-center gap-3">
                        <button
                            onClick={() => setIsCreateFolderModalOpen(true)}
                            className="btn-secondary"
                        >
                            <FolderPlus className="w-4 h-4 mr-2" />
                            New Folder
                        </button>
                        <button
                            onClick={() => setIsUploadModalOpen(true)}
                            className="btn-primary"
                        >
                            <Upload className="w-4 h-4 mr-2" />
                            Upload Files
                        </button>
                    </div>
                </div>
            ) : (
                <FileGrid
                    files={files}
                    folders={folders}
                    viewMode={viewMode}
                    onFileClick={handleFileClick}
                    onFolderClick={handleFolderClick}
                    onFileAction={handleFileAction}
                    onFolderAction={handleFolderAction}
                />
            )}

            {/* Upload Modal */}
            <UploadModal
                isOpen={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
                onUploadComplete={() => queryClient.invalidateQueries({ queryKey: ['files'] })}
                folderId={folderId}
            />

            {/* Create Folder Modal */}
            {isCreateFolderModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={() => setIsCreateFolderModalOpen(false)}
                    />
                    <div className="relative w-full max-w-md bg-white dark:bg-dark-800 rounded-2xl shadow-2xl animate-scale-in p-6">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                            Create New Folder
                        </h2>
                        <input
                            type="text"
                            value={newFolderName}
                            onChange={(e) => setNewFolderName(e.target.value)}
                            placeholder="Folder name"
                            className="input mb-4"
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleCreateFolder();
                            }}
                        />
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setIsCreateFolderModalOpen(false)}
                                className="btn-secondary"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateFolder}
                                disabled={!newFolderName.trim() || createFolderMutation.isPending}
                                className="btn-primary"
                            >
                                {createFolderMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                ) : (
                                    <FolderPlus className="w-4 h-4 mr-2" />
                                )}
                                Create
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FilesPage;
