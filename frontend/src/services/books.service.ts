import api from './api';
import type { ApiResponse, Book, Category, PaginationResponse } from '../types';

export interface BookFilters {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const booksService = {
  async getAll(params?: BookFilters): Promise<PaginationResponse<Book>> {
    const res = await api.get<PaginationResponse<Book>>('/books', { params });
    return res.data;
  },

  async getById(id: string): Promise<Book> {
    const res = await api.get<Book>(`/books/${id}`);
    return res.data;
  },

  async getCategories(): Promise<Category[]> {
    const res = await api.get<Category[]>('/books/categories');
    return res.data;
  },

  async create(formData: FormData): Promise<Book> {
    const res = await api.post<Book>('/books', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async update(id: string, formData: FormData): Promise<Book> {
    const res = await api.put<Book>(`/books/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/books/${id}`);
  },

  async exportCsv(): Promise<Blob> {
    const res = await api.get('/books/export/csv', { responseType: 'blob' });
    return res.data;
  },
};
