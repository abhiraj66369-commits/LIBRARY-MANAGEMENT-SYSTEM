import api from './api';

export interface GlobalSearchResult {
  books: Array<{
    id: string;
    bookId: string;
    title: string;
    author: string;
    coverUrl?: string | null;
    availableCopies: number;
  }>;
  members: Array<{
    id: string;
    memberId: string;
    fullName: string;
    email: string;
    photoUrl?: string | null;
    status: string;
  }>;
  transactions: Array<{
    id: string;
    transactionId: string;
    status: string;
    issueDate: string;
  }>;
}

export const searchService = {
  async globalSearch(query: string): Promise<GlobalSearchResult> {
    if (!query || query.trim().length < 2) {
      return { books: [], members: [], transactions: [] };
    }
    const res = await api.get('/search', { params: { q: query } });
    return res.data;
  },
};
