import React from 'react';
import {
    File,
    Image,
    Video,
    Music,
    FileText,
    Archive,
    Folder,
    MoreVertical,
    Download,
    Share2,
    Trash2,
    Edit,
    Copy,
} from 'lucide-react';
import { FileItem, Folder as FolderType, ViewMode } from '../../types';
import { formatFileSize, formatDate, truncateFilename, getCategoryColor, getFolderColor } from '../../utils/helpers';

interface FileGridProps {
    files: FileItem[];
    folders: FolderType[];
    viewMode: ViewMode;
    onFileClick: (file: FileItem) => void;
    onFolderClick: (folder: FolderType) => void;
    onFileAction: (action: string, file: FileItem) => void;
    onFolderAction: (action: string, folder: FolderType) => void;
    selectedItems?: string[];
    onSelectItem?: (id: string, type: 'file' | 'folder') => void;
}

const FileGrid: React.FC<FileGridProps> = ({
    files,
    folders,
    viewMode,
    onFileClick,
    onFolderClick,
    onFileAction,
    onFolderAction,
    selectedItems = [],
    onSelectItem,
}) => {
    const getFileIcon = (mimeType: string) => {
        if (mimeType.startsWith('image/')) return Image;
        if (mimeType.startsWith('video/')) return Video;
        if (mimeType.startsWith('audio/')) return Music;
        if (mimeType.includes('pdf') || mimeType.startsWith('text/') || mimeType.includes('document')) return FileText;
        if (mimeType.includes('zip') || mimeType.includes('tar') || mimeType.includes('rar')) return Archive;
        return File;
    };

    const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);

    const handleActionClick = (e: React.MouseEvent, action: string, item: FileItem | FolderType, type: 'file' | 'folder') => {
        e.stopPropagation();
        setOpenMenuId(null);
        if (type === 'file') {
            onFileAction(action, item as FileItem);
        } else {
            onFolderAction(action, item as FolderType);
        }
    };

    if (viewMode === 'grid') {
        return (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {/* Folders */}
                {folders.map((folder) => (
                    <div
                        key={folder.id}
                        onClick={() => onFolderClick(folder)}
                        className="card-hover p-4 cursor-pointer group relative"
                    >
                        <div className="flex flex-col items-center gap-3">
                            <Folder className={`w-12 h-12 ${getFolderColor(folder.name)} fill-current opacity-90`} />
                            <div className="text-center w-full">
                                <p className="font-medium text-gray-900 dark:text-white truncate text-sm" title={folder.name}>
                                    {truncateFilename(folder.name, 20)}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                    {folder.fileCount || 0} files
                                </p>
                            </div>
                        </div>

                        {/* Action Menu */}
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="relative">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenMenuId(openMenuId === folder.id ? null : folder.id);
                                    }}
                                    className="p-1 hover:bg-gray-100 dark:hover:bg-dark-600 rounded"
                                >
                                    <MoreVertical className="w-4 h-4 text-gray-500" />
                                </button>
                                {openMenuId === folder.id && (
                                    <div className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-dark-800 rounded-lg shadow-lg border dark:border-dark-700 py-1 z-10">
                                        <button
                                            onClick={(e) => handleActionClick(e, 'rename', folder, 'folder')}
                                            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-dark-700 flex items-center gap-2"
                                        >
                                            <Edit className="w-4 h-4" /> Rename
                                        </button>
                                        <button
                                            onClick={(e) => handleActionClick(e, 'delete', folder, 'folder')}
                                            className="w-full px-3 py-2 text-left text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center gap-2"
                                        >
                                            <Trash2 className="w-4 h-4" /> Delete
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}

                {/* Files */}
                {files.map((file) => {
                    const FileIcon = getFileIcon(file.mimeType);
                    const isImage = file.mimeType.startsWith('image/');

                    return (
                        <div
                            key={file.id}
                            onClick={() => onFileClick(file)}
                            className="card-hover overflow-hidden cursor-pointer group relative"
                        >
                            {/* Thumbnail / Icon */}
                            <div className={`h-28 flex items-center justify-center ${getCategoryColor(file.category)}`}>
                                {isImage ? (
                                    <div className="w-full h-full bg-gray-100 dark:bg-dark-700 flex items-center justify-center">
                                        <Image className="w-10 h-10 text-gray-400" />
                                    </div>
                                ) : (
                                    <FileIcon className="w-10 h-10" />
                                )}
                            </div>

                            {/* Info */}
                            <div className="p-3">
                                <p className="font-medium text-gray-900 dark:text-white truncate text-sm" title={file.filename}>
                                    {truncateFilename(file.filename, 18)}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                    {formatFileSize(file.size)}
                                </p>
                            </div>

                            {/* Action Menu */}
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="relative">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setOpenMenuId(openMenuId === file.id ? null : file.id);
                                        }}
                                        className="p-1 bg-white/80 dark:bg-dark-700/80 backdrop-blur-sm hover:bg-white dark:hover:bg-dark-600 rounded shadow"
                                    >
                                        <MoreVertical className="w-4 h-4 text-gray-700 dark:text-gray-300" />
                                    </button>
                                    {openMenuId === file.id && (
                                        <div className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-dark-800 rounded-lg shadow-lg border dark:border-dark-700 py-1 z-10">
                                            <button
                                                onClick={(e) => handleActionClick(e, 'download', file, 'file')}
                                                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-dark-700 flex items-center gap-2"
                                            >
                                                <Download className="w-4 h-4" /> Download
                                            </button>
                                            <button
                                                onClick={(e) => handleActionClick(e, 'share', file, 'file')}
                                                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-dark-700 flex items-center gap-2"
                                            >
                                                <Share2 className="w-4 h-4" /> Share
                                            </button>
                                            <button
                                                onClick={(e) => handleActionClick(e, 'rename', file, 'file')}
                                                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-dark-700 flex items-center gap-2"
                                            >
                                                <Edit className="w-4 h-4" /> Rename
                                            </button>
                                            <button
                                                onClick={(e) => handleActionClick(e, 'copy', file, 'file')}
                                                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-dark-700 flex items-center gap-2"
                                            >
                                                <Copy className="w-4 h-4" /> Copy
                                            </button>
                                            <hr className="my-1 dark:border-dark-700" />
                                            <button
                                                onClick={(e) => handleActionClick(e, 'delete', file, 'file')}
                                                className="w-full px-3 py-2 text-left text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center gap-2"
                                            >
                                                <Trash2 className="w-4 h-4" /> Delete
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    }

    // List View
    return (
        <div className="card overflow-hidden">
            <table className="w-full">
                <thead>
                    <tr className="bg-gray-50 dark:bg-dark-700/50 text-left text-sm text-gray-500 dark:text-gray-400">
                        <th className="px-4 py-3 font-medium">Name</th>
                        <th className="px-4 py-3 font-medium hidden sm:table-cell">Size</th>
                        <th className="px-4 py-3 font-medium hidden md:table-cell">Modified</th>
                        <th className="px-4 py-3 font-medium w-12"></th>
                    </tr>
                </thead>
                <tbody className="divide-y dark:divide-dark-700">
                    {/* Folders */}
                    {folders.map((folder) => (
                        <tr
                            key={folder.id}
                            onClick={() => onFolderClick(folder)}
                            className="hover:bg-gray-50 dark:hover:bg-dark-700/50 cursor-pointer group"
                        >
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                    <Folder className={`w-5 h-5 ${getFolderColor(folder.name)} fill-current`} />
                                    <span className="font-medium text-gray-900 dark:text-white">
                                        {folder.name}
                                    </span>
                                </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">
                                {folder.fileCount || 0} files
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden md:table-cell">
                                {formatDate(folder.createdAt)}
                            </td>
                            <td className="px-4 py-3">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenMenuId(openMenuId === folder.id ? null : folder.id);
                                    }}
                                    className="btn-icon opacity-0 group-hover:opacity-100"
                                >
                                    <MoreVertical className="w-4 h-4" />
                                </button>
                            </td>
                        </tr>
                    ))}

                    {/* Files */}
                    {files.map((file) => {
                        const FileIcon = getFileIcon(file.mimeType);

                        return (
                            <tr
                                key={file.id}
                                onClick={() => onFileClick(file)}
                                className="hover:bg-gray-50 dark:hover:bg-dark-700/50 cursor-pointer group"
                            >
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`p-1.5 rounded ${getCategoryColor(file.category)}`}>
                                            <FileIcon className="w-4 h-4" />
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
                                    {formatDate(file.createdAt)}
                                </td>
                                <td className="px-4 py-3 relative">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setOpenMenuId(openMenuId === file.id ? null : file.id);
                                        }}
                                        className="btn-icon opacity-0 group-hover:opacity-100"
                                    >
                                        <MoreVertical className="w-4 h-4" />
                                    </button>
                                    {openMenuId === file.id && (
                                        <div className="absolute right-4 top-full mt-1 w-40 bg-white dark:bg-dark-800 rounded-lg shadow-lg border dark:border-dark-700 py-1 z-10">
                                            <button
                                                onClick={(e) => handleActionClick(e, 'download', file, 'file')}
                                                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-dark-700 flex items-center gap-2"
                                            >
                                                <Download className="w-4 h-4" /> Download
                                            </button>
                                            <button
                                                onClick={(e) => handleActionClick(e, 'share', file, 'file')}
                                                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-dark-700 flex items-center gap-2"
                                            >
                                                <Share2 className="w-4 h-4" /> Share
                                            </button>
                                            <button
                                                onClick={(e) => handleActionClick(e, 'rename', file, 'file')}
                                                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-dark-700 flex items-center gap-2"
                                            >
                                                <Edit className="w-4 h-4" /> Rename
                                            </button>
                                            <hr className="my-1 dark:border-dark-700" />
                                            <button
                                                onClick={(e) => handleActionClick(e, 'delete', file, 'file')}
                                                className="w-full px-3 py-2 text-left text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center gap-2"
                                            >
                                                <Trash2 className="w-4 h-4" /> Delete
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            {files.length === 0 && folders.length === 0 && (
                <div className="p-12 text-center text-gray-500 dark:text-gray-400">
                    No files or folders
                </div>
            )}
        </div>
    );
};

export default FileGrid;
