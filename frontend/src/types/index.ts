export type Role = 'ADMIN' | 'LIBRARIAN' | 'MEMBER';

export type BookCondition = 'GOOD' | 'AVERAGE' | 'POOR' | 'DAMAGED';

export type MemberType = 'STUDENT' | 'STAFF' | 'FACULTY' | 'PUBLIC';

export type MembershipType = 'ANNUAL' | 'SEMESTER' | 'MONTHLY' | 'LIFETIME';

export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'BLOCKED' | 'EXPIRED';

export type IssueStatus = 'ACTIVE' | 'RETURNED' | 'OVERDUE' | 'LOST';

export type FineStatus = 'PENDING' | 'PAID' | 'WAIVED' | 'PARTIAL';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';

export type Language = 'ENGLISH' | 'HINDI' | 'TAMIL' | 'TELUGU' | 'KANNADA' | 'MARATHI' | 'BENGALI' | 'OTHER';

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  phone?: string | null;
  avatarUrl?: string | null;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string | null;
  color?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    books: number;
  };
}

export interface Book {
  id: string;
  bookId: string;
  title: string;
  author: string;
  categoryId: string;
  isbn: string;
  publisher?: string | null;
  edition?: string | null;
  publicationYear?: number | null;
  language: Language;
  totalCopies: number;
  availableCopies: number;
  rackNumber?: string | null;
  price?: number | null;
  description?: string | null;
  coverUrl?: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  category?: Category;
}

export interface Member {
  id: string;
  memberId: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth?: string | null;
  gender?: Gender | null;
  address?: string | null;
  memberType: MemberType;
  membershipType: MembershipType;
  membershipDate: string;
  membershipEnd?: string | null;
  idProofType?: string | null;
  idProofNumber?: string | null;
  photoUrl?: string | null;
  status: MemberStatus;
  maxBooks: number;
  createdAt: string;
  updatedAt: string;
  _count?: {
    issueTransactions: number;
  };
}

export interface IssueTransaction {
  id: string;
  transactionId: string;
  memberId: string;
  bookId: string;
  issuedById: string;
  returnedById?: string | null;
  issueDate: string;
  dueDate: string;
  returnDate?: string | null;
  renewalCount: number;
  renewalAllowed: boolean;
  status: IssueStatus;
  bookCondition?: BookCondition | null;
  notes?: string | null;
  returnRemarks?: string | null;
  createdAt: string;
  updatedAt: string;
  member?: Member;
  book?: Book;
  fine?: Fine | null;
}

export interface Fine {
  id: string;
  fineId: string;
  transactionId: string;
  amount: number | string;
  paidAmount: number | string;
  finePerDay: number | string;
  daysLate: number;
  status: FineStatus;
  waivedBy?: string | null;
  waivedReason?: string | null;
  createdAt: string;
  updatedAt: string;
  transaction?: {
    id: string;
    transactionId: string;
    issueDate: string;
    dueDate: string;
    member: {
      fullName: string;
      memberId: string;
      email?: string;
      phone?: string;
    };
    book: {
      title: string;
      bookId: string;
      isbn?: string;
    };
  };
  payments?: FinePayment[];
}

export interface FinePayment {
  id: string;
  fineId: string;
  amount: number | string;
  paymentDate: string;
  receivedBy: string;
  receiptNo: string;
  notes?: string | null;
  createdAt: string;
}

export interface LibrarySettings {
  id: string;
  libraryName: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  openingTime: string;
  closingTime: string;
  workingDays: string;
  defaultLoanDays: number;
  maxBooksPerMember: number;
  finePerDay: number;
  maxRenewalCount: number;
  renewalDays: number;
  gracePeriodDays: number;
  theme: string;
  logoUrl?: string | null;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}

export interface DashboardStats {
  metrics: {
    totalBooks: number;
    availableBooks: number;
    issuedBooks: number;
    totalMembers: number;
    activeMembers: number;
    overdueIssues: number;
    totalFinesCollected: number;
    pendingFinesAmount: number;
  };
  charts: {
    monthlyCirculation: Array<{
      month: string;
      issues: number;
      returns: number;
    }>;
    categoryDistribution: Array<{
      name: string;
      value: number;
      color?: string;
    }>;
  };
  recentTransactions: IssueTransaction[];
  overdueList: IssueTransaction[];
  topBooks: Array<{
    id: string;
    title: string;
    author: string;
    coverUrl?: string | null;
    issueCount: number;
  }>;
}

export interface PaginationResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T = any> {
  success?: boolean;
  data?: T;
  [key: string]: any;
}
