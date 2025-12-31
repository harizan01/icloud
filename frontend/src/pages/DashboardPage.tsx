import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
    Files,
    Folder,
    Share2,
    Trash2,
    HardDrive,
    Clock,
    Image,
    Video,
    Music,
    FileText,
    Archive,
    File,
    Plus,
    ArrowUpRight,
} from 'lucide-react';
import { storageService } from '../services/storage';
import { formatFileSize, getCategoryColor, getCategoryLabel, formatDate } from '../utils/helpers';
import { FileCategory } from '../types';

const DashboardPage: React.FC = () => {
    const navigate = useNavigate();

    const { data: stats, isLoading: isStatsLoading } = useQuery({
        queryKey: ['dashboardStats'],
        queryFn: () => storageService.getStats(),
    });

    const { data: breakdown } = useQuery({
        queryKey: ['storageBreakdown'],
        queryFn: () => storageService.getBreakdown(),
    });

    const { data: recentFiles } = useQuery({
        queryKey: ['recentFiles'],
        queryFn: () => storageService.getRecentFiles(8),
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

    const quickActions = [
        { icon: Files, label: 'All Files', path: '/files', color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400' },
        { icon: Folder, label: 'Folders', path: '/files?view=folders', color: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400' },
        { icon: Share2, label: 'Shared', path: '/shared', color: 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400' },
        { icon: Trash2, label: 'Trash', path: '/trash', color: 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400' },
    ];

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header */}
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                    Dashboard
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                    Welcome back! Here's an overview of your cloud storage.
                </p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="card p-4 sm:p-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-xl">
                            <Files className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {isStatsLoading ? '...' : stats?.fileCount || 0}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Files</p>
                        </div>
                    </div>
                </div>

                <div className="card p-4 sm:p-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-yellow-100 dark:bg-yellow-900/20 rounded-xl">
                            <Folder className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {isStatsLoading ? '...' : stats?.folderCount || 0}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Folders</p>
                        </div>
                    </div>
                </div>

                <div className="card p-4 sm:p-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-xl">
                            <Share2 className="w-6 h-6 text-green-600 dark:text-green-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {isStatsLoading ? '...' : stats?.shareCount || 0}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Shared</p>
                        </div>
                    </div>
                </div>

                <div className="card p-4 sm:p-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-red-100 dark:bg-red-900/20 rounded-xl">
                            <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {isStatsLoading ? '...' : stats?.trashCount || 0}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">In Trash</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-3 gap-6">
                {/* Storage Overview */}
                <div className="lg:col-span-2 card p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                            Storage Overview
                        </h2>
                        <div className="flex items-center gap-2">
                            <HardDrive className="w-5 h-5 text-gray-400" />
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                                {stats?.storage.usedFormatted || '0 Bytes'} / {stats?.storage.limitFormatted || '10 GB'}
                            </span>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-4 bg-gray-100 dark:bg-dark-700 rounded-full overflow-hidden mb-6">
                        <div
                            className="h-full bg-gradient-to-r from-primary-500 to-primary-600 transition-all rounded-full"
                            style={{ width: `${stats?.storage.percentage || 0}%` }}
                        />
                    </div>

                    {/* Breakdown */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {breakdown?.breakdown.map((item) => {
                            const Icon = getCategoryIcon(item.category);
                            return (
                                <div
                                    key={item.category}
                                    className="p-4 rounded-xl bg-gray-50 dark:bg-dark-700/50 hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors cursor-pointer"
                                    onClick={() => navigate(`/files?type=${item.category}`)}
                                >
                                    <div className={`p-2 rounded-lg ${getCategoryColor(item.category)} w-fit mb-3`}>
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <p className="font-medium text-gray-900 dark:text-white">
                                        {getCategoryLabel(item.category)}
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        {item.count} files • {item.sizeFormatted}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="card p-6">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                        Quick Actions
                    </h2>
                    <div className="space-y-3">
                        {quickActions.map((action) => (
                            <button
                                key={action.path}
                                onClick={() => navigate(action.path)}
                                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-dark-700 transition-colors group"
                            >
                                <div className={`p-2 rounded-lg ${action.color}`}>
                                    <action.icon className="w-5 h-5" />
                                </div>
                                <span className="font-medium text-gray-700 dark:text-gray-300">{action.label}</span>
                                <ArrowUpRight className="w-4 h-4 text-gray-400 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Recent Files */}
            <div className="card">
                <div className="flex items-center justify-between p-6 border-b dark:border-dark-700">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <Clock className="w-5 h-5 text-gray-400" />
                        Recent Files
                    </h2>
                    <button
                        onClick={() => navigate('/recent')}
                        className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        View all
                    </button>
                </div>

                {recentFiles && recentFiles.length > 0 ? (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4">
                        {recentFiles.map((file) => {
                            const Icon = getCategoryIcon(file.category);
                            return (
                                <div
                                    key={file.id}
                                    onClick={() => navigate(`/files?highlight=${file.id}`)}
                                    className="p-4 rounded-xl bg-gray-50 dark:bg-dark-700/50 hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors cursor-pointer"
                                >
                                    <div className={`p-2 rounded-lg ${getCategoryColor(file.category)} w-fit mb-3`}>
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <p className="font-medium text-gray-900 dark:text-white truncate" title={file.filename}>
                                        {file.filename}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                        {formatDate(file.createdAt)} • {formatFileSize(file.size)}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="p-12 text-center text-gray-500 dark:text-gray-400">
                        <Files className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No recent files</p>
                        <p className="text-sm mt-1">Upload some files to get started!</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DashboardPage;
