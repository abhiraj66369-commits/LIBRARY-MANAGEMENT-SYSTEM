import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  BookOpen,
  User as UserIcon,
  RotateCcw,
  Check,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { searchService, type GlobalSearchResult } from '../services/search.service';
import { notificationsService } from '../services/notifications.service';
import type { NotificationItem } from '../types';
import { useDebounce } from '../hooks/useDebounce';

interface HeaderProps {
  onMenuClick: () => void;
  title?: string;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick, title = 'Dashboard' }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GlobalSearchResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(searchQuery, 300);

  // Notifications state
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // User dropdown state
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Handle outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch search results
  useEffect(() => {
    async function performSearch() {
      if (debouncedQuery.trim().length >= 2) {
        setIsSearching(true);
        try {
          const results = await searchService.globalSearch(debouncedQuery);
          setSearchResults(results);
          setShowSearchDropdown(true);
        } catch {
          setSearchResults(null);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults(null);
        setShowSearchDropdown(false);
      }
    }
    performSearch();
  }, [debouncedQuery]);

  // Fetch notifications
  useEffect(() => {
    async function loadNotifications() {
      try {
        const notifs = await notificationsService.getAll();
        setNotifications(notifs);
      } catch {
        // Fallback demo notifications if offline
        setNotifications([
          { id: '1', title: 'Welcome', message: 'System initialized successfully', type: 'info', isRead: false, createdAt: new Date().toISOString() },
        ]);
      }
    }
    loadNotifications();
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAllRead = async () => {
    try {
      await notificationsService.markAllAsRead();
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
    } catch {
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-4 sm:px-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white capitalize">{title}</h1>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Global Search */}
        <div ref={searchRef} className="relative hidden md:block w-72 lg:w-96">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search books, members, IDs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                if (debouncedQuery.trim().length >= 2) setShowSearchDropdown(true);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-4 text-xs text-slate-900 transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-400"
            />
          </div>

          {/* Search Dropdown */}
          {showSearchDropdown && searchResults && (
            <div className="absolute left-0 mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50">
              {isSearching ? (
                <p className="p-3 text-xs text-slate-400 text-center">Searching database...</p>
              ) : (
                <div className="max-h-80 overflow-y-auto space-y-3">
                  {/* Books */}
                  {searchResults.books?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400 px-2 mb-1">Books</p>
                      {searchResults.books.map((b) => (
                        <div
                          key={b.id}
                          onClick={() => {
                            setShowSearchDropdown(false);
                            navigate(`/books/${b.id}`);
                          }}
                          className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <BookOpen className="h-4 w-4 text-indigo-500" />
                            <div>
                              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{b.title}</p>
                              <p className="text-[10px] text-slate-400">{b.bookId} • {b.author}</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded">
                            {b.availableCopies} avail
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Members */}
                  {searchResults.members?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400 px-2 mb-1">Members</p>
                      {searchResults.members.map((m) => (
                        <div
                          key={m.id}
                          onClick={() => {
                            setShowSearchDropdown(false);
                            navigate(`/members/${m.id}`);
                          }}
                          className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <UserIcon className="h-4 w-4 text-violet-500" />
                            <div>
                              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{m.fullName}</p>
                              <p className="text-[10px] text-slate-400">{m.memberId} • {m.email}</p>
                            </div>
                          </div>
                          <span className="text-[10px] uppercase font-semibold text-slate-500">
                            {m.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Transactions */}
                  {searchResults.transactions?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400 px-2 mb-1">Transactions</p>
                      {searchResults.transactions.map((t) => (
                        <div
                          key={t.id}
                          onClick={() => {
                            setShowSearchDropdown(false);
                            navigate(`/return-book?id=${t.transactionId}`);
                          }}
                          className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <RotateCcw className="h-4 w-4 text-amber-500" />
                            <div>
                              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{t.transactionId}</p>
                              <p className="text-[10px] text-slate-400">{new Date(t.issueDate).toLocaleDateString()}</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold text-indigo-500">
                            {t.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {searchResults.books?.length === 0 &&
                    searchResults.members?.length === 0 &&
                    searchResults.transactions?.length === 0 && (
                      <p className="p-3 text-xs text-slate-400 text-center">No results found for "{searchQuery}"</p>
                    )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle (Dark / Light) */}
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
          className="relative rounded-xl border border-slate-200 bg-slate-50/60 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700 transition"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4 text-slate-700" />}
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative rounded-xl border border-slate-200 bg-slate-50/60 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-900 dark:text-white">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                  >
                    <Check className="h-3 w-3" /> Mark all read
                  </button>
                )}
              </div>
              <div className="mt-2 max-h-60 overflow-y-auto space-y-2">
                {notifications.length === 0 ? (
                  <p className="p-3 text-xs text-slate-400 text-center">No notifications</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-2.5 rounded-xl text-xs transition ${
                        n.isRead ? 'bg-slate-50/50 dark:bg-slate-800/30' : 'bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50'
                      }`}
                    >
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{n.title}</p>
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5 text-[11px]">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User profile avatar / menu */}
        <div ref={userMenuRef} className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-1.5 pr-3 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 transition"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white shadow-sm">
              {user?.fullName?.charAt(0) || user?.username?.charAt(0) || 'U'}
            </div>
            <span className="hidden sm:inline text-xs font-semibold">{user?.fullName || user?.username}</span>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50">
              <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{user?.fullName || user?.username}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
              </div>
              <button
                onClick={() => {
                  setShowUserMenu(false);
                  navigate('/profile');
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Profile & Security
              </button>
              <button
                onClick={() => {
                  setShowUserMenu(false);
                  logout();
                  navigate('/login');
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
