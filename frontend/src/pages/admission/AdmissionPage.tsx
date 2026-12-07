import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  UserCheck,
  UserX,
  Clock,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Power,
  IdCard,
  X,
  Upload,
  BookOpen,
  CheckCircle,
  AlertCircle,
  Building2,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { admissionService, type AdmittedStudent, type AdmissionStats } from '../../services/admission.service';
import { useAuth } from '../../context/AuthContext';
import { FormField } from '../../components/ui/FormField';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

const COURSES = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Business Administration (MBA)',
  'Data Science & AI',
];

const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

export const AdmissionPage: React.FC = () => {
  const { isAdmin, isLibrarianOrAdmin } = useAuth();

  const [stats, setStats] = useState<AdmissionStats>({
    totalStudents: 0,
    activeStudents: 0,
    inactiveStudents: 0,
    recentAdmissions: 0,
  });

  const [students, setStudents] = useState<AdmittedStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<AdmittedStudent | null>(null);
  const [viewingStudent, setViewingStudent] = useState<AdmittedStudent | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    admissionNumber: '',
    rollNumber: '',
    email: '',
    phone: '',
    fatherName: '',
    course: COURSES[0],
    semester: SEMESTERS[0],
    academicYear: '2026-2027',
    address: '',
    admissionDate: new Date().toISOString().split('T')[0],
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Fetch stats and student directory
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, studentsRes] = await Promise.all([
        admissionService.getStats(),
        admissionService.getStudents({
          page,
          limit: 10,
          search,
          course: courseFilter,
          semester: semesterFilter,
          status: statusFilter,
        }),
      ]);
      setStats(statsData);
      setStudents(studentsRes.data);
      setTotalPages(studentsRes.pagination.totalPages || 1);
    } catch {
      toast.error('Failed to load student admission records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [page, courseFilter, semesterFilter, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadData();
  };

  const openNewAdmissionModal = () => {
    setEditingStudent(null);
    setFormData({
      fullName: '',
      admissionNumber: `ADM${new Date().getFullYear()}${Math.floor(1000 + Math.random() * 9000)}`,
      rollNumber: `CS-${Math.floor(1000 + Math.random() * 9000)}`,
      email: '',
      phone: '',
      fatherName: '',
      course: COURSES[0],
      semester: SEMESTERS[0],
      academicYear: '2026-2027',
      address: '',
      admissionDate: new Date().toISOString().split('T')[0],
    });
    setPhotoFile(null);
    setPhotoPreview(null);
    setShowFormModal(true);
  };

  const openEditModal = (student: AdmittedStudent) => {
    setEditingStudent(student);
    setFormData({
      fullName: student.fullName,
      admissionNumber: student.admissionNumber || '',
      rollNumber: student.rollNumber || '',
      email: student.email,
      phone: student.phone,
      fatherName: student.fatherName || '',
      course: student.course || COURSES[0],
      semester: student.semester || SEMESTERS[0],
      academicYear: student.academicYear || '2026-2027',
      address: student.address || '',
      admissionDate: student.admissionDate ? student.admissionDate.split('T')[0] : new Date().toISOString().split('T')[0],
    });
    setPhotoPreview(student.photoUrl || null);
    setShowFormModal(true);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.admissionNumber || !formData.email || !formData.phone || !formData.fatherName) {
      toast.error('Please complete all mandatory admission fields.');
      return;
    }

    setSubmitting(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([k, v]) => data.append(k, v));
      if (photoFile) data.append('photo', photoFile);

      if (editingStudent) {
        await admissionService.updateStudent(editingStudent.id, data);
        toast.success(`Student record for ${formData.fullName} successfully updated.`);
      } else {
        const res = await admissionService.admitStudent(data);
        toast.success(`Student admitted! Member ID: ${res.student.memberId}`);
        setViewingStudent(res.student);
      }

      setShowFormModal(false);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to process student admission.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (student: AdmittedStudent) => {
    try {
      const res = await admissionService.toggleStatus(student.id);
      toast.success(res.message);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update student status.');
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await admissionService.deleteStudent(deletingId);
      toast.success('Student record removed from directory.');
      setDeletingId(null);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete student.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Student Admission Management
            </h1>
            <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              Academic Portal
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Enroll new students, issue library credentials, track departments, and maintain academic records.
          </p>
        </div>

        {isLibrarianOrAdmin && (
          <button
            onClick={openNewAdmissionModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 transition"
          >
            <Plus className="h-4 w-4" /> Add Student Admission
          </button>
        )}
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Admitted</p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
              {stats.totalStudents}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Enrolled scholars</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
            <GraduationCap className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Active Students</p>
            <h3 className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.activeStudents}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Library privileges active</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
            <UserCheck className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Inactive / On Hold</p>
            <h3 className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
              {stats.inactiveStudents}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Deactivated scholars</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
            <UserX className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Recent Admissions</p>
            <h3 className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
              {stats.recentAdmissions}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Enrolled past 30 days</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
            <Clock className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student name, admission #, roll #, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">All Departments</option>
            {COURSES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={semesterFilter}
            onChange={(e) => {
              setSemesterFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">All Semesters</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="BLOCKED">Blocked</option>
          </select>
        </form>
      </div>

      {/* Students Directory Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/75 dark:border-slate-800 dark:bg-slate-800/40">
              <tr>
                <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-400">Student Info</th>
                <th className="px-4 py-3.5 font-bold uppercase tracking-wider text-slate-400">Department & Semester</th>
                <th className="px-4 py-3.5 font-bold uppercase tracking-wider text-slate-400">Father's Name</th>
                <th className="px-4 py-3.5 font-bold uppercase tracking-wider text-slate-400">Contact</th>
                <th className="px-4 py-3.5 font-bold uppercase tracking-wider text-slate-400">Admission Date</th>
                <th className="px-4 py-3.5 font-bold uppercase tracking-wider text-slate-400">Status</th>
                <th className="px-5 py-3.5 text-right font-bold uppercase tracking-wider text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    Loading student admission records...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No admitted students found matching criteria.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600/10 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 font-bold overflow-hidden border border-indigo-500/20">
                          {student.photoUrl ? (
                            <img src={student.photoUrl} alt={student.fullName} className="h-full w-full object-cover" />
                          ) : (
                            student.fullName.charAt(0)
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{student.fullName}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.2 rounded border border-indigo-200 dark:border-indigo-900">
                              {student.admissionNumber || student.memberId}
                            </span>
                            {student.rollNumber && (
                              <span className="text-[10px] text-slate-400">Roll: {student.rollNumber}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        {student.course || 'General'}
                      </p>
                      <p className="text-[11px] text-slate-400">{student.semester || 'Semester 1'}</p>
                    </td>

                    <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                      {student.fatherName || 'N/A'}
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="text-slate-800 dark:text-slate-200">{student.email}</p>
                      <p className="text-[11px] text-slate-400">{student.phone}</p>
                    </td>

                    <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">
                      {student.admissionDate ? new Date(student.admissionDate).toLocaleDateString() : '—'}
                    </td>

                    <td className="px-4 py-3.5">
                      <StatusBadge status={student.status} />
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewingStudent(student)}
                          title="View Student ID Card"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400 transition"
                        >
                          <IdCard className="h-4 w-4" />
                        </button>

                        {isLibrarianOrAdmin && (
                          <button
                            onClick={() => openEditModal(student)}
                            title="Edit Student Information"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                        )}

                        {isLibrarianOrAdmin && (
                          <button
                            onClick={() => handleToggleStatus(student)}
                            title={student.status === 'ACTIVE' ? 'Deactivate Student' : 'Activate Student'}
                            className={`rounded-lg p-1.5 transition ${
                              student.status === 'ACTIVE'
                                ? 'text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40'
                                : 'text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/40'
                            }`}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                        )}

                        {isAdmin && (
                          <button
                            onClick={() => setDeletingId(student.id)}
                            title="Delete Student Record"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 transition"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 p-4 dark:border-slate-800">
            <span className="text-xs text-slate-400">Page {page} of {totalPages}</span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Admission Form Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-100 dark:border-slate-800 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {editingStudent ? 'Edit Student Admission Record' : 'New Student Academic Admission'}
                  </h3>
                  <p className="text-[11px] text-slate-400">Enter scholar details to register in database and circulation catalog</p>
                </div>
              </div>
              <button onClick={() => setShowFormModal(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Full Name" required>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </FormField>

                <FormField label="Admission Number" required hint="Unique College Enrollment ID">
                  <input
                    type="text"
                    required
                    placeholder="e.g. ADM2026042"
                    value={formData.admissionNumber}
                    onChange={(e) => setFormData({ ...formData, admissionNumber: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white font-mono"
                  />
                </FormField>

                <FormField label="Roll Number" required>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS-2601"
                    value={formData.rollNumber}
                    onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white font-mono"
                  />
                </FormField>

                <FormField label="Father's / Guardian's Name" required>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rajesh Sharma"
                    value={formData.fatherName}
                    onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </FormField>

                <FormField label="Email Address" required hint="Used for library book notifications">
                  <input
                    type="email"
                    required
                    placeholder="student@college.edu"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </FormField>

                <FormField label="Mobile Contact" required>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </FormField>

                <FormField label="Course / Department" required>
                  <select
                    value={formData.course}
                    onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {COURSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Semester / Class" required>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Academic Year" required>
                  <input
                    type="text"
                    required
                    value={formData.academicYear}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                    placeholder="2026-2027"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </FormField>

                <FormField label="Admission Date" required>
                  <input
                    type="date"
                    required
                    value={formData.admissionDate}
                    onChange={(e) => setFormData({ ...formData, admissionDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </FormField>
              </div>

              <FormField label="Permanent Address">
                <textarea
                  rows={2}
                  placeholder="Street, City, State, Postal Code"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </FormField>

              {/* Photo Upload */}
              <div className="flex items-center gap-4 pt-2">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800 overflow-hidden">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <GraduationCap className="h-6 w-6 text-slate-300" />
                  )}
                </div>
                <div>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <Upload className="h-3.5 w-3.5" /> Upload Student Photo
                    <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                  </label>
                  <p className="mt-1 text-[10px] text-slate-400">JPG, PNG, or WebP up to 5MB</p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submitting ? 'Enrolling...' : editingStudent ? 'Save Changes' : 'Confirm Admission'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Identity Card Modal */}
      {viewingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-950 p-6 text-white shadow-2xl border border-indigo-500/30">
            <button
              onClick={() => setViewingStudent(null)}
              className="absolute right-4 top-4 rounded-full bg-white/10 p-1 text-slate-300 hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {/* University / Library Branding */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 font-bold shadow-md">
                  LMS
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">Library Student Identity</h4>
                  <p className="text-[10px] text-slate-400">Academic Year {viewingStudent.academicYear || '2026-2027'}</p>
                </div>
              </div>
              <StatusBadge status={viewingStudent.status} />
            </div>

            {/* Student Photo and Core Info */}
            <div className="mt-5 flex gap-4 items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-indigo-950/80 border border-indigo-400/40 text-xl font-bold overflow-hidden shadow-inner">
                {viewingStudent.photoUrl ? (
                  <img src={viewingStudent.photoUrl} alt={viewingStudent.fullName} className="h-full w-full object-cover" />
                ) : (
                  viewingStudent.fullName.charAt(0)
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-white truncate">{viewingStudent.fullName}</h3>
                <p className="text-xs text-indigo-300 font-medium">{viewingStudent.course || 'General'}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] font-mono text-indigo-200 border border-indigo-400/30">
                    {viewingStudent.admissionNumber || viewingStudent.memberId}
                  </span>
                  {viewingStudent.rollNumber && (
                    <span className="text-[10px] text-slate-400 font-mono">Roll: {viewingStudent.rollNumber}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Specs Grid */}
            <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-white/5 p-3.5 border border-white/5 text-xs">
              <div>
                <span className="text-[10px] uppercase text-slate-400">Library Member ID</span>
                <p className="font-mono font-bold text-indigo-300">{viewingStudent.memberId}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400">Class / Semester</span>
                <p className="font-semibold text-slate-200">{viewingStudent.semester || 'Semester 1'}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400">Father's Name</span>
                <p className="font-medium text-slate-300">{viewingStudent.fatherName || 'N/A'}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400">Borrow Limit</span>
                <p className="font-bold text-emerald-400">3 Books (14 Days)</p>
              </div>
            </div>

            {/* Footer Bar */}
            <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
              <span>Card Valid: 4 Years</span>
              <span className="font-mono text-indigo-400">VERIFIED OFFICIAL</span>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Student Record"
        message="Are you sure you want to permanently delete this student record? This action cannot be undone. Active loan records will prevent deletion."
        confirmText="Delete Student"
        confirmVariant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};

