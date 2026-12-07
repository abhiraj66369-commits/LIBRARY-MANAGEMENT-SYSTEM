import { api } from './api';

export interface AdmittedStudent {
  id: string;
  memberId: string;
  admissionNumber?: string | null;
  rollNumber?: string | null;
  fullName: string;
  email: string;
  phone: string;
  fatherName?: string | null;
  course?: string | null;
  semester?: string | null;
  academicYear?: string | null;
  address?: string | null;
  photoUrl?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
  admissionDate: string;
  createdAt: string;
  _count?: {
    issueTransactions: number;
  };
}

export interface AdmissionStats {
  totalStudents: number;
  activeStudents: number;
  inactiveStudents: number;
  recentAdmissions: number;
}

export const admissionService = {
  async getStats(): Promise<AdmissionStats> {
    const res = await api.get('/admissions/stats');
    return res.data;
  },

  async getStudents(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    course?: string;
    semester?: string;
  }): Promise<{ data: AdmittedStudent[]; pagination: { page: number; limit: number; total: number; totalPages: number } }> {
    const res = await api.get('/admissions', { params });
    return res.data;
  },

  async getStudent(id: string): Promise<AdmittedStudent> {
    const res = await api.get(`/admissions/${id}`);
    return res.data;
  },

  async admitStudent(formData: FormData): Promise<{ success: boolean; message: string; student: AdmittedStudent }> {
    const res = await api.post('/admissions', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async updateStudent(id: string, formData: FormData): Promise<{ success: boolean; message: string; student: AdmittedStudent }> {
    const res = await api.put(`/admissions/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async toggleStatus(id: string): Promise<{ success: boolean; message: string; status: 'ACTIVE' | 'INACTIVE' }> {
    const res = await api.patch(`/admissions/${id}/toggle-status`);
    return res.data;
  },

  async deleteStudent(id: string): Promise<{ success: boolean; message: string }> {
    const res = await api.delete(`/admissions/${id}`);
    return res.data;
  },
};

