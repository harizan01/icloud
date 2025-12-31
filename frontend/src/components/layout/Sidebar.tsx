import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    Files,
    Clock,
    Share2,
    Trash2,
    Settings,
    HardDrive,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatFileSize } from '../../utils/helpers';

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
    const { user } = useAuth();
    const location = useLocation();

    const navItems = [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
        { path: '/files', icon: Files, label: 'All Files' },
        { path: '/recent', icon: Clock, label: 'Recent' },
        { path: '/shared', icon: Share2, label: 'Shared by me' },
        { path: '/trash', icon: Trash2, label: 'Trash' },
    ];

    const storagePercentage = user ? Math.round((user.storageUsed / user.storageLimit) * 100) : 0;

    const getNavItemClass = (path: string) => {
        const isActive = location.pathname === path ||
            (path === '/files' && location.pathname.startsWith('/folder'));
        return isActive ? 'sidebar-item-active' : 'sidebar-item';
    };

    return (
        <>
            {/* Mobile overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={onClose}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-dark-800 border-r dark:border-dark-700 
          transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:z-auto
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
            >
                <div className="flex flex-col h-full">
                    {/* Navigation */}
                    <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto scrollbar-thin">
                        {navItems.map((item) => (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                onClick={onClose}
                                className={getNavItemClass(item.path)}
                            >
                                <item.icon className="w-5 h-5" />
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>

                    {/* Storage Usage */}
                    <div className="p-4 border-t dark:border-dark-700">
                        <div className="p-4 rounded-xl bg-gradient-to-br from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="p-2 bg-white dark:bg-dark-700 rounded-lg shadow-sm">
                                    <HardDrive className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-900 dark:text-white">Storage</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {formatFileSize(user?.storageUsed || 0)} used
                                    </p>
                                </div>
                            </div>

                            <div className="h-2 bg-white dark:bg-dark-600 rounded-full overflow-hidden shadow-inner">
                                <div
                                    className={`h-full transition-all rounded-full ${storagePercentage > 90
                                            ? 'bg-red-500'
                                            : storagePercentage > 70
                                                ? 'bg-yellow-500'
                                                : 'bg-gradient-to-r from-primary-500 to-primary-600'
                                        }`}
                                    style={{ width: `${storagePercentage}%` }}
                                />
                            </div>

                            <div className="mt-2 flex justify-between text-xs text-gray-600 dark:text-gray-400">
                                <span>{storagePercentage}% used</span>
                                <span>{formatFileSize(user?.storageLimit || 0)} total</span>
                            </div>
                        </div>

                        <NavLink
                            to="/settings"
                            onClick={onClose}
                            className={`mt-3 ${getNavItemClass('/settings')}`}
                        >
                            <Settings className="w-5 h-5" />
                            Settings
                        </NavLink>
                    </div>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
