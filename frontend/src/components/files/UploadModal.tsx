import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Upload, File, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { fileService } from '../../services/files';
import { formatFileSize } from '../../utils/helpers';
import toast from 'react-hot-toast';

interface UploadFile {
    file: File;
    id: string;
    progress: number;
    status: 'pending' | 'uploading' | 'success' | 'error';
    error?: string;
}

interface UploadModalProps {
    isOpen: boolean;
    onClose: () => void;
    onUploadComplete?: () => void;
    folderId?: string | null;
}

const UploadModal: React.FC<UploadModalProps> = ({
    isOpen,
    onClose,
    onUploadComplete,
    folderId = null,
}) => {
    const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);
    const [isUploading, setIsUploading] = useState(false);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const newFiles: UploadFile[] = acceptedFiles.map((file) => ({
            file,
            id: Math.random().toString(36).substring(7),
            progress: 0,
            status: 'pending',
        }));
        setUploadFiles((prev) => [...prev, ...newFiles]);
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        multiple: true,
    });

    const removeFile = (id: string) => {
        setUploadFiles((prev) => prev.filter((f) => f.id !== id));
    };

    const handleUpload = async () => {
        if (uploadFiles.length === 0) return;

        setIsUploading(true);
        const filesToUpload = uploadFiles.filter((f) => f.status === 'pending');

        // Update all pending to uploading
        setUploadFiles((prev) =>
            prev.map((f) =>
                f.status === 'pending' ? { ...f, status: 'uploading' as const, progress: 0 } : f
            )
        );

        try {
            await fileService.upload(
                filesToUpload.map((f) => f.file),
                folderId
            );

            // Update all to success
            setUploadFiles((prev) =>
                prev.map((f) =>
                    f.status === 'uploading' ? { ...f, status: 'success' as const, progress: 100 } : f
                )
            );

            toast.success(`${filesToUpload.length} file(s) uploaded successfully!`);

            setTimeout(() => {
                onClose();
                setUploadFiles([]);
                onUploadComplete?.();
            }, 1000);
        } catch (error: any) {
            const message = error?.response?.data?.message || 'Upload failed';
            toast.error(message);

            setUploadFiles((prev) =>
                prev.map((f) =>
                    f.status === 'uploading' ? { ...f, status: 'error' as const, error: message } : f
                )
            );
        } finally {
            setIsUploading(false);
        }
    };

    const handleClose = () => {
        if (!isUploading) {
            setUploadFiles([]);
            onClose();
        }
    };

    if (!isOpen) return null;

    const pendingCount = uploadFiles.filter((f) => f.status === 'pending').length;
    const successCount = uploadFiles.filter((f) => f.status === 'success').length;
    const errorCount = uploadFiles.filter((f) => f.status === 'error').length;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={handleClose}
            />

            {/* Modal */}
            <div className="relative w-full max-w-lg bg-white dark:bg-dark-800 rounded-2xl shadow-2xl animate-scale-in">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b dark:border-dark-700">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                        Upload Files
                    </h2>
                    <button
                        onClick={handleClose}
                        disabled={isUploading}
                        className="btn-icon"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-4">
                    {/* Dropzone */}
                    <div
                        {...getRootProps()}
                        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all
              ${isDragActive
                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                                : 'border-gray-300 dark:border-dark-600 hover:border-primary-400 hover:bg-gray-50 dark:hover:bg-dark-700'
                            }`}
                    >
                        <input {...getInputProps()} />
                        <div className="flex flex-col items-center gap-3">
                            <div className="p-3 bg-primary-100 dark:bg-primary-900/30 rounded-full">
                                <Upload className="w-8 h-8 text-primary-600 dark:text-primary-400" />
                            </div>
                            <div>
                                <p className="font-medium text-gray-900 dark:text-white">
                                    {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
                                </p>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    or click to browse
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* File List */}
                    {uploadFiles.length > 0 && (
                        <div className="max-h-60 overflow-y-auto space-y-2 scrollbar-thin">
                            {uploadFiles.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-dark-700 rounded-lg"
                                >
                                    <div className="p-2 bg-white dark:bg-dark-600 rounded-lg">
                                        <File className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-gray-900 dark:text-white truncate text-sm">
                                            {item.file.name}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {formatFileSize(item.file.size)}
                                        </p>
                                        {item.status === 'uploading' && (
                                            <div className="mt-1 h-1 bg-gray-200 dark:bg-dark-600 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-primary-500 transition-all animate-pulse"
                                                    style={{ width: '100%' }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-shrink-0">
                                        {item.status === 'pending' && (
                                            <button
                                                onClick={() => removeFile(item.id)}
                                                className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        )}
                                        {item.status === 'uploading' && (
                                            <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                                        )}
                                        {item.status === 'success' && (
                                            <CheckCircle className="w-5 h-5 text-green-500" />
                                        )}
                                        {item.status === 'error' && (
                                            <AlertCircle className="w-5 h-5 text-red-500" />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Stats */}
                    {uploadFiles.length > 0 && (
                        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                            <span>
                                {uploadFiles.length} file{uploadFiles.length !== 1 ? 's' : ''} selected
                            </span>
                            <span>
                                {formatFileSize(uploadFiles.reduce((acc, f) => acc + f.file.size, 0))}
                            </span>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 p-6 border-t dark:border-dark-700">
                    <button
                        onClick={handleClose}
                        disabled={isUploading}
                        className="btn-secondary"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleUpload}
                        disabled={pendingCount === 0 || isUploading}
                        className="btn-primary"
                    >
                        {isUploading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                Uploading...
                            </>
                        ) : (
                            <>
                                <Upload className="w-4 h-4 mr-2" />
                                Upload {pendingCount > 0 ? `(${pendingCount})` : ''}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default UploadModal;
