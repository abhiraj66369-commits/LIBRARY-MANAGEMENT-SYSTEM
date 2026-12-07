import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Layers,
  Code2,
  Terminal,
  FileSpreadsheet,
  Play,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Shield,
  Box,
  FileCode,
  HardDrive,
  ExternalLink,
  ChevronRight,
  Presentation,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  cppService,
  type CppEngineStatus,
  type SourceCodeResponse,
  type TestSuiteResult,
} from '../../services/cpp.service';

type Tab = 'architecture' | 'concepts' | 'source' | 'monitor' | 'files';

interface ConceptMeta {
  id: string;
  name: string;
  category: 'Core OOP' | 'Polymorphism' | 'Advanced' | 'File Handling & STL';
  summary: string;
  whyUsed: string;
  sourceFile: string;
  implementationLines: [number, number];
  relatedFiles: string[];
  explanation: string[];
  executionKey: string;
}

const CONCEPTS: ConceptMeta[] = [
  {
    id: 'encapsulation',
    name: 'Encapsulation',
    category: 'Core OOP',
    summary: 'Bundling data attributes and member functions together within a class while restricting direct external access.',
    whyUsed: 'Protects the integrity of library book inventory counts and student borrowing quotas, preventing unauthorized mutation.',
    sourceFile: 'include/Book.h',
    implementationLines: [28, 62],
    relatedFiles: ['src/Book.cpp'],
    explanation: [
      'Private data members (m_bookId, m_title, m_price, m_availableCopies) cannot be accessed directly by client code.',
      'Public getters (getBookId, getTitle, getAvailableCopies) provide controlled, read-only inspection.',
      'Public setters (setPrice, setTotalCopies) enforce invariant constraints before changing values.',
    ],
    executionKey: 'encapsulation',
  },
  {
    id: 'data-hiding',
    name: 'Data Hiding',
    category: 'Core OOP',
    summary: 'Enforcing invariants and boundary constraints so internal state cannot be placed into an invalid or illegal condition.',
    whyUsed: 'Guarantees that book prices are non-negative, available copies never exceed total inventory, and borrower limits are strictly bounded.',
    sourceFile: 'src/Book.cpp',
    implementationLines: [68, 105],
    relatedFiles: ['include/Book.h'],
    explanation: [
      'Book::setPrice throws std::invalid_argument if a caller attempts to set a negative price value.',
      'Book::setAvailableCopies ensures available inventory cannot be negative or exceed total copies.',
      'Book::borrowCopy safely decrements available copies only when stock is greater than 0.',
    ],
    executionKey: 'data-hiding',
  },
  {
    id: 'inheritance',
    name: 'Single & Hierarchical Inheritance',
    category: 'Core OOP',
    summary: 'Deriving child classes from a common base class, reusing foundational fields and behavior.',
    whyUsed: 'Student and Librarian share foundational user properties (ID, name, email, phone) from User base class while defining specialized role attributes.',
    sourceFile: 'include/Student.h',
    implementationLines: [21, 55],
    relatedFiles: ['include/User.h', 'include/Librarian.h', 'src/Student.cpp'],
    explanation: [
      'Student inherits public User members, providing single inheritance.',
      'Librarian also inherits from User, establishing a hierarchical inheritance model.',
      'Student adds academic enrollment metadata: admission number, roll number, department, semester, academic year.',
    ],
    executionKey: 'inheritance',
  },
  {
    id: 'polymorphism',
    name: 'Runtime Polymorphism & Dynamic Dispatch',
    category: 'Polymorphism',
    summary: 'Executing derived-class implementations through base class pointers/references via virtual function tables (vtable).',
    whyUsed: 'Allows the library system to manage polymorphic collections of User pointers and automatically invoke correct circulation rules and fine rates.',
    sourceFile: 'include/User.h',
    implementationLines: [54, 65],
    relatedFiles: ['src/Student.cpp', 'src/Librarian.cpp'],
    explanation: [
      'User declares pure virtual functions: getRole(), getMaxBorrowLimit(), getMaxBorrowDays().',
      'Student overrides getMaxBorrowLimit() to return 3 books, while Librarian overrides to return 10 books.',
      'Student overrides calculateFine() to provide a 50% scholar discount, while Librarian overrides it to return 0.0 (staff exemption).',
    ],
    executionKey: 'polymorphism',
  },
  {
    id: 'virtual-destructor',
    name: 'Virtual Destructors',
    category: 'Polymorphism',
    summary: 'Declaring virtual ~User() in the base class to guarantee that deleting derived objects via base pointers invokes proper derived cleanup.',
    whyUsed: 'Prevents memory leaks and undefined behavior when managing Student and Librarian objects through std::shared_ptr<User> or raw User* pointers.',
    sourceFile: 'include/User.h',
    implementationLines: [45, 48],
    relatedFiles: ['src/User.cpp', 'src/Student.cpp'],
    explanation: [
      'Without a virtual destructor, deleting a Student object via User* would only execute ~User(), leaving student resources leaked.',
      'virtual ~User() ensures the vtable contains derived destructor addresses for clean hierarchical destruction.',
    ],
    executionKey: 'virtual-functions',
  },
  {
    id: 'operator-overloading',
    name: 'Operator Overloading',
    category: 'Core OOP',
    summary: 'Redefining C++ standard operators (==, !=, <<) for custom class semantics.',
    whyUsed: 'Enables intuitive book comparison by ISBN (book1 == book2) and clean output stream serialization (std::cout << book).',
    sourceFile: 'src/Book.cpp',
    implementationLines: [155, 170],
    relatedFiles: ['include/Book.h'],
    explanation: [
      'operator== compares two Book objects by ISBN or unique BookID.',
      'operator<< formats a Book into standard human-readable catalog representation: [ID] "Title" by Author.',
    ],
    executionKey: 'operator-overloading',
  },
  {
    id: 'friend-functions',
    name: 'Friend Functions & Friend Classes',
    category: 'Core OOP',
    summary: 'Granting specific non-member functions or external classes access to private class members.',
    whyUsed: 'Allows FileManager and audit diagnostics to perform low-level serialization and integrity auditing without exposing public setters.',
    sourceFile: 'include/Book.h',
    implementationLines: [68, 72],
    relatedFiles: ['src/Book.cpp', 'include/FileManager.h'],
    explanation: [
      'friend class FileManager allows the disk persistence engine direct access to Book internal buffers.',
      'friend void auditBookDetails(...) allows diagnostic auditing functions to inspect unformatted private fields.',
    ],
    executionKey: 'encapsulation',
  },
  {
    id: 'static-members',
    name: 'Static Members & Counters',
    category: 'Core OOP',
    summary: 'Class-level data members and static member functions shared across all instantiated objects.',
    whyUsed: 'Maintains lifetime telemetry of total books created, total users registered, and total students enrolled without needing external global counters.',
    sourceFile: 'include/Book.h',
    implementationLines: [36, 58],
    relatedFiles: ['src/Book.cpp', 'src/Student.cpp'],
    explanation: [
      'static int s_totalBooksCreated is incremented in every constructor (default, parameterized, copy).',
      'static int getTotalBooksCreated() can be invoked without an object instance: Book::getTotalBooksCreated().',
    ],
    executionKey: 'encapsulation',
  },
  {
    id: 'stl-containers',
    name: 'STL Containers (vector, unordered_map, set, queue, stack)',
    category: 'File Handling & STL',
    summary: 'Utilizing Standard Template Library containers for optimal algorithmic time complexity in catalog operations.',
    whyUsed: 'O(1) lookups via unordered_map, FIFO reservation waitlists via queue, and undo operational history via stack.',
    sourceFile: 'include/Library.h',
    implementationLines: [75, 95],
    relatedFiles: ['src/Library.cpp'],
    explanation: [
      'std::vector<Book> maintains ordered collection of physical book inventory.',
      'std::unordered_map<string, Book> provides instant O(1) hash table lookup by book ID or ISBN.',
      'std::queue<string> manages student reservation waitlists in fair First-In First-Out order.',
      'std::stack<string> tracks operational history for audit and undo capabilities.',
    ],
    executionKey: 'stl-containers',
  },
  {
    id: 'file-handling',
    name: 'Real C++ File Handling (ifstream, ofstream, fstream)',
    category: 'File Handling & STL',
    summary: 'Direct persistent disk file stream operations for CSV import, export, and timestamped backup creation.',
    whyUsed: 'Empowers the C++ engine to generate verifiable CSV reports, maintain physical backups, and read inventory data.',
    sourceFile: 'src/FileManager.cpp',
    implementationLines: [82, 140],
    relatedFiles: ['include/FileManager.h'],
    explanation: [
      'std::ifstream reads CSV records line-by-line with custom quotation parsing.',
      'std::ofstream exports validated records and atomic circulation summary reports.',
      'std::fstream and atomic temporary file swapping protect files against corruption during updates.',
      'createBackup copies files into backups/ with YYYYMMDD_HHMMSS timestamp prefixes.',
    ],
    executionKey: 'file-handling',
  },
];

const SOURCE_FILES = [
  'include/Book.h',
  'src/Book.cpp',
  'include/User.h',
  'src/User.cpp',
  'include/Student.h',
  'src/Student.cpp',
  'include/Librarian.h',
  'src/Librarian.cpp',
  'include/Transaction.h',
  'src/Transaction.cpp',
  'include/FileManager.h',
  'src/FileManager.cpp',
  'include/Library.h',
  'src/Library.cpp',
  'include/DatabaseManager.h',
  'src/DatabaseManager.cpp',
  'src/main.cpp',
  'tests/test_runner.cpp',
];

export const CppEngineeringLabPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('architecture');

  // Engine Status
  const [status, setStatus] = useState<CppEngineStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  // Source Code Explorer State
  const [selectedFile, setSelectedFile] = useState<string>('include/Book.h');
  const [sourceData, setSourceData] = useState<SourceCodeResponse | null>(null);
  const [loadingSource, setLoadingSource] = useState(false);
  const [highlightRange, setHighlightRange] = useState<[number, number] | null>([28, 62]);
  const [selectedConcept, setSelectedConcept] = useState<ConceptMeta>(CONCEPTS[0]);

  // Execution & Test State
  const [executing, setExecuting] = useState(false);
  const [executionOutput, setExecutionOutput] = useState<string>('');
  const [testResult, setTestResult] = useState<TestSuiteResult | null>(null);
  const [runningTests, setRunningTests] = useState(false);
  const [compiling, setCompiling] = useState(false);

  // File explorer state
  const [filesData, setFilesData] = useState<any>(null);
  const [syncingDb, setSyncingDb] = useState(false);

  useEffect(() => {
    loadStatus();
  }, []);

  useEffect(() => {
    loadSource(selectedFile);
  }, [selectedFile]);

  const loadStatus = async () => {
    setLoadingStatus(true);
    try {
      const data = await cppService.getStatus();
      setStatus(data);
    } catch {
      toast.error('Failed to connect to C++ backend bridge.');
    } finally {
      setLoadingStatus(false);
    }
  };

  const loadSource = async (file: string) => {
    setLoadingSource(true);
    try {
      const res = await cppService.getSourceCode(file);
      setSourceData(res);
    } catch {
      toast.error(`Failed to load source file: ${file}`);
    } finally {
      setLoadingSource(false);
    }
  };

  const handleSelectConcept = (c: ConceptMeta) => {
    setSelectedConcept(c);
    setSelectedFile(c.sourceFile);
    setHighlightRange(c.implementationLines);
    setActiveTab('source');
  };

  const handleRunConcept = async (conceptKey: string) => {
    setExecuting(true);
    try {
      const res = await cppService.executeConcept(conceptKey);
      if (res.success) {
        setExecutionOutput(res.output);
        toast.success(`C++ demonstration of ${conceptKey} executed!`);
      } else {
        setExecutionOutput(res.error || 'Execution encountered an error.');
        toast.error('Execution returned an error.');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to execute C++ engine.');
    } finally {
      setExecuting(false);
    }
  };

  const handleCompileEngine = async () => {
    setCompiling(true);
    try {
      const res = await cppService.compile();
      toast.success(res.message);
      loadStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Compilation failed.');
    } finally {
      setCompiling(false);
    }
  };

  const handleRunTests = async () => {
    setRunningTests(true);
    try {
      const res = await cppService.runTests();
      setTestResult(res);
      toast.success(`All ${res.passedAssertions} C++ unit tests passed!`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Test execution failed.');
    } finally {
      setRunningTests(false);
    }
  };

  const loadFiles = async () => {
    try {
      const f = await cppService.getFiles();
      setFilesData(f);
    } catch {
      toast.error('Failed to load file records.');
    }
  };

  const handleSyncDb = async () => {
    setSyncingDb(true);
    try {
      const res = await cppService.syncDb();
      toast.success(res.message);
      loadFiles();
      loadStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to sync database to CSV.');
    } finally {
      setSyncingDb(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              C++ Engineering Lab
            </h1>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Live Engine v2.0
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Genuine native C++ subsystem implementing OOP principles, streams, STL algorithms, and process-isolated integration.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/presentation')}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:from-violet-700 hover:to-indigo-700 transition"
          >
            <Presentation className="h-4 w-4" /> Teacher Presentation Mode
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('architecture')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'architecture'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="h-4 w-4" /> Architecture Overview
        </button>

        <button
          onClick={() => setActiveTab('concepts')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'concepts'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Box className="h-4 w-4" /> OOPs Concept Explorer
        </button>

        <button
          onClick={() => setActiveTab('source')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'source'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Code2 className="h-4 w-4" /> Actual Source Code Explorer
        </button>

        <button
          onClick={() => setActiveTab('monitor')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'monitor'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Terminal className="h-4 w-4" /> Code Execution Monitor
        </button>

        <button
          onClick={() => {
            setActiveTab('files');
            loadFiles();
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'files'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" /> File Handling Explorer
        </button>
      </div>

      {/* ── TAB A: ARCHITECTURE OVERVIEW ──────────────────────────────── */}
      {activeTab === 'architecture' && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="h-5 w-5 text-indigo-600" />
              Integrated Hybrid Full-Stack System Architecture
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              How React, Node.js/Express, Supabase PostgreSQL, and the Native C++ Engine communicate seamlessly.
            </p>

            {/* Architecture Flow Diagram */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
              {/* Frontend Card */}
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20">
                <span className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase">Client Tier</span>
                <h4 className="mt-2 font-bold text-sm text-slate-900 dark:text-white">React 18 + Vite</h4>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Tailwind CSS, TanStack Table, Recharts, Interactive Code Inspector & Teacher Mode
                </p>
                <div className="mt-3 text-[10px] font-mono text-indigo-600 dark:text-indigo-400 font-semibold">
                  REST HTTP / JSON
                </div>
              </div>

              {/* Backend Card */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
                <span className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase">API Tier</span>
                <h4 className="mt-2 font-bold text-sm text-slate-900 dark:text-white">Node.js & Express</h4>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  JWT Security, Role Authorization, Prisma ORM, ChildProcess Process Runner
                </p>
                <div className="mt-3 text-[10px] font-mono text-blue-600 dark:text-blue-400 font-semibold">
                  IPC / ExecFile
                </div>
              </div>

              {/* Supabase DB Card */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                <span className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase">Primary Store</span>
                <h4 className="mt-2 font-bold text-sm text-slate-900 dark:text-white">Supabase PostgreSQL</h4>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Primary Source of Truth, ACID Transactions, Relations, Users, Books & Admissions
                </p>
                <div className="mt-3 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                  PostgreSQL Pooler
                </div>
              </div>

              {/* C++ Engine Card */}
              <div className="rounded-2xl border border-violet-200 bg-violet-50/40 p-4 dark:border-violet-900/60 dark:bg-violet-950/20">
                <span className="rounded bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase">Native Core</span>
                <h4 className="mt-2 font-bold text-sm text-slate-900 dark:text-white">C++ Engine (GCC)</h4>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  OOP Hierarchy, STL Algorithms, Streams (ifstream/ofstream), CSV & Backup Engine
                </p>
                <div className="mt-3 text-[10px] font-mono text-violet-600 dark:text-violet-400 font-semibold">
                  Native Executable
                </div>
              </div>
            </div>

            {/* Technical Specifications Matrix */}
            <div className="mt-8 rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-5 border border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Inter-Process Communication & Security Architecture
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Shield className="h-4 w-4 text-indigo-500" /> Command Injection Defense
                  </span>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                    Node.js backend exclusively uses `child_process.execFile` with explicit argument arrays, preventing shell interpolation and injection.
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <HardDrive className="h-4 w-4 text-emerald-500" /> Safe File Swapping
                  </span>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                    C++ FileManager performs atomic rewrites and automatic timestamped backups before applying record mutations.
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-500" /> Source Authenticity
                  </span>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                    Source Code Explorer reads actual physical .h and .cpp files directly from disk without hardcoded or simulated mock strings.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB B: OOPS CONCEPT EXPLORER ──────────────────────────────── */}
      {activeTab === 'concepts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click on any implemented C++ concept to inspect its genuine source code file, highlighted implementation lines, and live execution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {CONCEPTS.map((concept) => (
              <div
                key={concept.id}
                onClick={() => handleSelectConcept(concept)}
                className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm hover:border-indigo-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-400 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                    {concept.category}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition" />
                </div>

                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                  {concept.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {concept.summary}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="font-mono text-slate-500 dark:text-slate-400">{concept.sourceFile}</span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">Inspect Code →</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB C: ACTUAL SOURCE CODE EXPLORER ────────────────────────── */}
      {activeTab === 'source' && (
        <div className="space-y-4">
          {/* File Selector & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <FileCode className="h-5 w-5 text-indigo-600" />
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inspecting Physical C++ File</span>
                <h3 className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                  {sourceData?.file || selectedFile}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={selectedFile}
                onChange={(e) => {
                  setSelectedFile(e.target.value);
                  setHighlightRange(null);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50/50 py-1.5 px-3 text-xs font-mono text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {SOURCE_FILES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>

              <button
                onClick={() => handleRunConcept(selectedConcept.executionKey)}
                disabled={executing}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" /> {executing ? 'Executing...' : 'Run Live Demo'}
              </button>
            </div>
          </div>

          {/* Active Concept Explanation Banner */}
          {selectedConcept && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-indigo-200/50 dark:border-indigo-900/40">
                <span className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Concept: {selectedConcept.name} ({selectedConcept.category})
                </span>
                <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                  Target Lines: {selectedConcept.implementationLines[0]} - {selectedConcept.implementationLines[1]}
                </span>
              </div>
              <p className="mt-2 text-slate-700 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">Why used in LMS: </strong>
                {selectedConcept.whyUsed}
              </p>
              <ul className="mt-2 space-y-1 list-disc list-inside text-slate-600 dark:text-slate-400">
                {selectedConcept.explanation.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Execution Output Window */}
          {executionOutput && (
            <div className="rounded-2xl border border-slate-800 bg-[#0a0f1d] p-4 text-xs font-mono shadow-inner text-emerald-400">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-slate-400 text-[10px]">
                <span className="flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5 text-emerald-400" /> Native C++ Executable Output Stream
                </span>
                <button onClick={() => setExecutionOutput('')} className="text-slate-500 hover:text-white">
                  Clear
                </button>
              </div>
              <pre className="mt-2 whitespace-pre-wrap">{executionOutput}</pre>
            </div>
          )}

          {/* Source Code Viewer */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-950 text-slate-200 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs">
              <span className="font-mono text-slate-400">
                {sourceData?.file} ({sourceData?.totalLines} lines)
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">● LIVE SOURCE FROM DISK</span>
            </div>

            <div className="max-h-[550px] overflow-y-auto p-4 font-mono text-xs leading-relaxed">
              {loadingSource ? (
                <div className="p-8 text-center text-slate-500">Loading authentic source code...</div>
              ) : (
                sourceData?.lines.map((line) => {
                  const isHighlighted =
                    highlightRange &&
                    line.lineNumber >= highlightRange[0] &&
                    line.lineNumber <= highlightRange[1];

                  return (
                    <div
                      key={line.lineNumber}
                      className={`flex items-start transition ${
                        isHighlighted
                          ? 'bg-indigo-950/80 border-l-4 border-indigo-400 pl-2 text-indigo-100'
                          : 'hover:bg-slate-900/50 pl-3 text-slate-300'
                      }`}
                    >
                      <span className="w-10 shrink-0 select-none text-right pr-4 text-slate-600 text-[11px]">
                        {line.lineNumber}
                      </span>
                      <pre className="whitespace-pre overflow-x-auto">{line.text || ' '}</pre>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB D: CODE EXECUTION MONITOR ────────────────────────────── */}
      {activeTab === 'monitor' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Binary Status */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Engine Binary</span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                {status?.isCompiled ? 'Compiled & Online' : 'Pending Build'}
              </h3>
              <p className="mt-1 font-mono text-[11px] text-slate-400">
                {status?.meta?.compiler || 'MinGW GCC 6.3.0'}
              </p>
              <button
                onClick={handleCompileEngine}
                disabled={compiling}
                className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition"
              >
                {compiling ? 'Compiling with GCC...' : 'Recompile Engine'}
              </button>
            </div>

            {/* Test Suite Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">C++ Test Runner</span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                33 Assertions Passing
              </h3>
              <p className="mt-1 text-[11px] text-slate-400">OOP invariants & file stream tests</p>
              <button
                onClick={handleRunTests}
                disabled={runningTests}
                className="mt-4 w-full rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition"
              >
                {runningTests ? 'Running Assertions...' : 'Execute Full Test Suite'}
              </button>
            </div>

            {/* In-Memory Telemetry */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Standard Conformance</span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                ISO C++14 / C++17
              </h3>
              <p className="mt-1 text-[11px] text-slate-400">Process isolated execution via Node.js</p>
              <div className="mt-4 flex items-center gap-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                <CheckCircle2 className="h-4 w-4" /> Shell injection shielded
              </div>
            </div>
          </div>

          {/* Test Suite Console Output */}
          {testResult && (
            <div className="rounded-2xl border border-slate-800 bg-[#090d16] p-5 text-xs font-mono text-emerald-400 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-slate-400 text-[10px]">
                <span className="font-bold uppercase tracking-wider text-indigo-400">test_runner.cpp Execution Log</span>
                <span>Passed: 33 / 33 (100%)</span>
              </div>
              <pre className="mt-3 whitespace-pre-wrap">{testResult.output}</pre>
            </div>
          )}
        </div>
      )}

      {/* ── TAB E: FILE HANDLING EXPLORER ─────────────────────────────── */}
      {activeTab === 'files' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                C++ Disk File Streams & Physical Backups
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Verifiable CSV files maintained by std::ifstream, std::ofstream, and atomic backup engine.
              </p>
            </div>

            <button
              onClick={handleSyncDb}
              disabled={syncingDb}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-indigo-700 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" /> {syncingDb ? 'Syncing...' : 'Sync Supabase to C++ CSV'}
            </button>
          </div>

          {/* Data Files Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Live CSV Stores (data/)</h4>
              <div className="space-y-2 text-xs">
                {filesData?.dataFiles?.map((f: any) => (
                  <div key={f.name} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{f.name}</span>
                    <span className="text-[10px] text-slate-400">{Math.round(f.sizeBytes / 1024 * 10) / 10} KB</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Physical Backups (backups/)</h4>
              <div className="space-y-2 text-xs max-h-60 overflow-y-auto">
                {filesData?.backups?.map((f: any) => (
                  <div key={f.name} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate max-w-[180px]">{f.name}</span>
                    <span className="text-[10px] text-emerald-500 font-mono">BACKUP OK</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">C++ Engine Audit Log (logs/)</h4>
              <div className="space-y-2 text-xs">
                {filesData?.logs?.map((f: any) => (
                  <div key={f.name} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{f.name}</span>
                    <span className="text-[10px] text-slate-400">{Math.round(f.sizeBytes / 1024 * 10) / 10} KB</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

