import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Header } from '../components/Header';

const titleMap: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/books': 'Book Catalog & Inventory',
  '/books/new': 'Add New Book',
  '/admissions': 'Student Admission Management',
  '/members': 'Member Directory',
  '/members/new': 'Register New Member',
  '/issue-book': 'Issue Book',
  '/return-book': 'Return Book',
  '/fines': 'Fine Management & Dues',
  '/cpp-lab': 'C++ Engineering Lab',
  '/reports': 'Library Reports',
  '/analytics': 'System Analytics',
  '/settings': 'System Settings',
  '/users': 'Staff & User Access',
  '/profile': 'Profile & Preferences',
  '/backup-restore': 'Database Backup & Restore',
};

export const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const currentTitle =
    titleMap[location.pathname] ||
    (location.pathname.startsWith('/books') ? 'Books' : location.pathname.startsWith('/members') ? 'Members' : 'Library Management System');

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Sidebar */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header onMenuClick={() => setSidebarOpen(true)} title={currentTitle} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
