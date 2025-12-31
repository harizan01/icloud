import React, { useState, useCallback } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import UploadModal from '../files/UploadModal';

const Layout: React.FC = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const navigate = useNavigate();
    const location = useLocation();

    const handleSearch = useCallback((query: string) => {
        setSearchQuery(query);
        // Navigate to files page with search query if not already there
        if (query && !location.pathname.startsWith('/files') && location.pathname !== '/') {
            navigate(`/files?search=${encodeURIComponent(query)}`);
        }
    }, [navigate, location.pathname]);

    const handleUploadComplete = () => {
        // Refresh file list after upload
        window.location.reload();
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-dark-900">
            <Navbar
                onUploadClick={() => setIsUploadModalOpen(true)}
                onSearch={handleSearch}
                searchQuery={searchQuery}
            />

            <div className="flex">
                <Sidebar
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                />

                <main className="flex-1 min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8">
                    <Outlet context={{ searchQuery }} />
                </main>
            </div>

            {/* Upload Modal */}
            <UploadModal
                isOpen={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
                onUploadComplete={handleUploadComplete}
            />
        </div>
    );
};

export default Layout;
