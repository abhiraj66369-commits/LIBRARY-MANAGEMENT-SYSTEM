import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit2, BookOpen, MapPin, Hash, CheckCircle2, BookmarkCheck } from 'lucide-react';
import { booksService } from '../../services/books.service';
import type { Book } from '../../types';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export const BookDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { isLibrarianOrAdmin } = useAuth();
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBook() {
      if (!id) return;
      try {
        const data = await booksService.getById(id);
        setBook(data);
      } catch {
        toast.error('Failed to load book record');
      } finally {
        setLoading(false);
      }
    }
    loadBook();
  }, [id]);

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading book data...</div>;
  }

  if (!book) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-slate-500">Book not found.</p>
        <button
          onClick={() => navigate('/books')}
          className="mt-3 text-xs font-semibold text-indigo-600"
        >
          Back to Books Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/books')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Books
        </button>
        {isLibrarianOrAdmin && (
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/issue-book?bookId=${book.id}`)}
              disabled={book.availableCopies <= 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-40"
            >
              <BookmarkCheck className="h-4 w-4" /> Issue This Book
            </button>
            <button
              onClick={() => navigate(`/books/${book.id}/edit`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Edit2 className="h-4 w-4" /> Edit
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Cover & Quick Stats */}
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 flex flex-col items-center">
          <div className="relative flex h-64 w-44 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800 shadow-md">
            {book.coverUrl ? (
              <img src={book.coverUrl} alt={book.title} className="h-full w-full object-cover" />
            ) : (
              <BookOpen className="h-12 w-12 text-slate-300" />
            )}
          </div>
          <div className="mt-4 text-center">
            <span className="font-mono text-xs font-bold text-indigo-600">{book.bookId}</span>
            <div className="mt-2">
              <StatusBadge status={book.availableCopies > 0 ? 'AVAILABLE' : 'ISSUED'} />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              <span className="font-bold text-slate-900 dark:text-white">{book.availableCopies}</span> of{' '}
              <span className="font-bold text-slate-900 dark:text-white">{book.totalCopies}</span> copies available
            </p>
          </div>
        </div>

        {/* Full Details */}
        <div className="md:col-span-2 rounded-2xl bg-white p-6 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-5">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded">
              {book.category?.name || 'General'}
            </span>
            <h1 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">{book.title}</h1>
            <p className="text-xs text-slate-500">by {book.author}</p>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {book.description || 'No description provided for this volume.'}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <p className="text-slate-400">ISBN</p>
              <p className="font-mono font-semibold text-slate-800 dark:text-slate-200">{book.isbn}</p>
            </div>
            <div>
              <p className="text-slate-400">Publisher</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200">{book.publisher || 'N/A'}</p>
            </div>
            <div>
              <p className="text-slate-400">Year</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200">{book.publicationYear || 'N/A'}</p>
            </div>
            <div>
              <p className="text-slate-400">Language</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200">{book.language}</p>
            </div>
            <div>
              <p className="text-slate-400">Rack / Location</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200">{book.rackNumber || 'Unassigned'}</p>
            </div>
            <div>
              <p className="text-slate-400">Price</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {book.price ? `₹${book.price}` : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
