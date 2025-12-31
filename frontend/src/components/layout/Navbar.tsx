import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Cloud,
    Search,
    Upload,
    ChevronDown,
    Settings,
    LogOut,
    User,
    Menu,
    X,
    Sun,
    Moon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatFileSize } from '../../utils/helpers';

interface NavbarProps {
    onUploadClick: () => void;
    onSearch: (query: string) => void;
    searchQuery?: string;
}

const Navbar: React.FC<NavbarProps> = ({ onUploadClick, onSearch, searchQuery = '' }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery);
    const userMenuRef = useRef<HTMLDivElement>(null);
    const location = useLocation();

    // Initialize dark mode from localStorage
    useEffect(() => {
        const savedMode = localStorage.getItem('darkMode');
        if (savedMode === 'true') {
            setIsDarkMode(true);
            document.documentElement.classList.add('dark');
        }
    }, []);

    // Handle outside click for user menu
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
                setIsUserMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Sync search query from props
    useEffect(() => {
        setLocalSearchQuery(searchQuery);
    }, [searchQuery]);

    const toggleDarkMode = () => {
        const newMode = !isDarkMode;
        setIsDarkMode(newMode);
        localStorage.setItem('darkMode', String(newMode));
        if (newMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setLocalSearchQuery(value);
        onSearch(value);
    };

    const storagePercentage = user ? Math.round((user.storageUsed / user.storageLimit) * 100) : 0;

    return (
        <nav className="sticky top-0 z-40 glass border-b dark:border-dark-700">
            <div className="px-4 sm:px-6 lg:px-8">
                <div className="flex h-16 items-center justify-between gap-4">
                    {/* Logo */}
                    <div className="flex items-center gap-3">
                        <button
                            className="lg:hidden btn-icon"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        >
                            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </button>
                        <Link to="/" className="flex items-center gap-2">
                            <div className="p-1.5 bg-primary-100 rounded-lg dark:bg-primary-900/30">
                                <Cloud className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                            </div>
                            <span className="hidden sm:block text-xl font-bold text-gray-900 dark:text-white">
                                CloudStore
                            </span>
                        </Link>
                    </div>

                    {/* Search */}
                    <div className="flex-1 max-w-xl hidden md:block">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search files and folders..."
                                value={localSearchQuery}
                                onChange={handleSearchChange}
                                className="w-full pl-10 pr-4 py-2 rounded-xl border bg-gray-50 border-gray-200 transition-all
                  focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20
                  dark:bg-dark-800 dark:border-dark-600 dark:text-white dark:placeholder-gray-500
                  dark:focus:bg-dark-700"
                            />
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        {/* Upload Button */}
                        <button onClick={onUploadClick} className="btn-primary gap-2 hidden sm:flex">
                            <Upload className="w-4 h-4" />
                            Upload
                        </button>
                        <button onClick={onUploadClick} className="btn-primary p-2 sm:hidden">
                            <Upload className="w-5 h-5" />
                        </button>

                        {/* Dark Mode Toggle */}
                        <button onClick={toggleDarkMode} className="btn-icon">
                            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>

                        {/* User Menu */}
                        <div className="relative" ref={userMenuRef}>
                            <button
                                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors"
                            >
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-medium">
                                    {user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                                </div>
                                <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {/* Dropdown Menu */}
                            {isUserMenuOpen && (
                                <div className="dropdown-menu">
                                    <div className="px-4 py-3 border-b dark:border-dark-700">
                                        <p className="font-medium text-gray-900 dark:text-white truncate">
                                            {user?.name || 'User'}
                                        </p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                            {user?.email}
                                        </p>
                                    </div>

                                    {/* Storage Usage */}
                                    <div className="px-4 py-3 border-b dark:border-dark-700">
                                        <div className="flex justify-between text-sm mb-1.5">
                                            <span className="text-gray-600 dark:text-gray-400">Storage</span>
                                            <span className="text-gray-900 dark:text-white font-medium">
                                                {storagePercentage}%
                                            </span>
                                        </div>
                                        <div className="h-2 bg-gray-200 dark:bg-dark-600 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-gradient-to-r from-primary-500 to-primary-600 transition-all"
                                                style={{ width: `${storagePercentage}%` }}
                                            />
                                        </div>
                                        <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                                            {formatFileSize(user?.storageUsed || 0)} of {formatFileSize(user?.storageLimit || 0)}
                                        </p>
                                    </div>

                                    <div className="py-1">
                                        <Link to="/settings" className="dropdown-item" onClick={() => setIsUserMenuOpen(false)}>
                                            <Settings className="w-4 h-4" />
                                            Settings
                                        </Link>
                                        <button onClick={handleLogout} className="dropdown-item-danger w-full text-left">
                                            <LogOut className="w-4 h-4" />
                                            Sign out
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Search */}
            <div className="md:hidden px-4 pb-4">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search..."
                        value={localSearchQuery}
                        onChange={handleSearchChange}
                        className="w-full pl-10 pr-4 py-2 rounded-xl border bg-gray-50 border-gray-200
              dark:bg-dark-800 dark:border-dark-600 dark:text-white"
                    />
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
