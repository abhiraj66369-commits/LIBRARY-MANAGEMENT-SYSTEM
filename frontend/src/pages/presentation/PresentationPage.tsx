import React, { useState, useEffect } from 'react';
import {
  Presentation,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Code2,
  Play,
  Cpu,
  Layers,
  CheckCircle2,
  Sparkles,
  BookOpen,
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  HelpCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { cppService, type SourceCodeResponse } from '../../services/cpp.service';

interface Slide {
  id: number;
  title: string;
  category: string;
  targetFile?: string;
  highlightRange?: [number, number];
  executionKey?: string;
  bulletPoints: string[];
  keyConcept: string;
  teacherFaq: string;
}

const SLIDES: Slide[] = [
  {
    id: 1,
    title: 'Library Management System — Full-Stack & Native C++ Architecture',
    category: 'Project Introduction',
    keyConcept: 'Enterprise Hybrid Architecture',
    bulletPoints: [
      'Comprehensive production-grade system serving Academic Institutions.',
      'React 18 Single-Page Application paired with Tailwind CSS and TanStack Data Tables.',
      'Node.js & Express REST API managing JWT security, Role-Based Access Control, and process boundaries.',
      'Supabase PostgreSQL serving as the unified primary source of truth.',
      'Authentic Native C++ Core Engine (MinGW GCC) driving algorithmic and file processing tasks.',
    ],
    teacherFaq: 'Q: Why integrate C++ with a Node.js web application?\nA: Combines web accessibility with native performance, strict memory safety, and direct hardware file streaming.',
  },
  {
    id: 2,
    title: 'Hybrid System Architecture & Process Isolation',
    category: 'Architecture',
    keyConcept: 'Process Isolation & Zero-Injection Security',
    bulletPoints: [
      'Communication flow: React Client -> Express Middleware -> ChildProcess IPC -> Native C++ Binary.',
      'Zero arbitrary shell command execution: arguments are passed as discrete token arrays.',
      'Data integrity: Supabase PostgreSQL holds primary state; C++ synchronizes and generates archival CSV/reports.',
      'Full cross-platform compilation via CMake and native Windows MinGW GCC toolchains.',
    ],
    teacherFaq: 'Q: How do you prevent security vulnerabilities like command injection?\nA: Using child_process.execFile with whitelisted flags and strict parameter bounds instead of shell strings.',
  },
  {
    id: 3,
    title: 'Encapsulation & Controlled Data Access',
    category: 'Core OOP Concepts',
    targetFile: 'include/Book.h',
    highlightRange: [28, 62],
    executionKey: 'encapsulation',
    keyConcept: 'Private Members & Invariant Setters',
    bulletPoints: [
      'Encapsulation bundles state and behavior while restricting direct field tampering.',
      'Private members: m_bookId, m_title, m_author, m_isbn, m_price, m_totalCopies, m_availableCopies.',
      'Public getters: getBookId(), getTitle(), getAvailableCopies() provide read-only access.',
      'Public setters: setPrice(), setTotalCopies() enforce business invariants before mutating state.',
    ],
    teacherFaq: 'Q: Where is Encapsulation implemented?\nA: In include/Book.h (lines 28-62) and validated in src/Book.cpp.',
  },
  {
    id: 4,
    title: 'Data Hiding & Validation Invariants',
    category: 'Core OOP Concepts',
    targetFile: 'src/Book.cpp',
    highlightRange: [68, 105],
    executionKey: 'data-hiding',
    keyConcept: 'Defensive Invariant Enforcement',
    bulletPoints: [
      'Data hiding guarantees internal fields can never be assigned invalid or inconsistent values.',
      'Book::setPrice rejects negative monetary values, throwing std::invalid_argument.',
      'Book::setAvailableCopies ensures available stock never exceeds total cataloged copies.',
      'borrowCopy() decrements inventory atomically only when available copies > 0.',
    ],
    teacherFaq: 'Q: How does Data Hiding differ from Encapsulation in your project?\nA: Encapsulation bundles data and methods; Data Hiding restricts visibility and validates boundaries.',
  },
  {
    id: 5,
    title: 'Single & Hierarchical Inheritance',
    category: 'Inheritance',
    targetFile: 'include/Student.h',
    highlightRange: [21, 55],
    executionKey: 'inheritance',
    keyConcept: 'User -> Student & User -> Librarian',
    bulletPoints: [
      'Single Inheritance: Student inherits foundational identity fields from abstract User base class.',
      'Hierarchical Inheritance: Both Student and Librarian derive from common User ancestor.',
      'Specialized Student attributes: admissionNumber, rollNumber, fatherName, course, semester, academicYear.',
      'Specialized Librarian attributes: employeeId, deskLocation, shift schedule.',
    ],
    teacherFaq: 'Q: What classes form your inheritance hierarchy?\nA: Base abstract class User (include/User.h), derived by Student (include/Student.h) and Librarian (include/Librarian.h).',
  },
  {
    id: 6,
    title: 'Runtime Polymorphism & Virtual Functions',
    category: 'Polymorphism',
    targetFile: 'include/User.h',
    highlightRange: [54, 65],
    executionKey: 'polymorphism',
    keyConcept: 'Pure Virtual Functions & Dynamic Dispatch',
    bulletPoints: [
      'User declares pure virtual functions: virtual string getRole() const = 0, getMaxBorrowLimit() = 0.',
      'Student overrides getMaxBorrowLimit() to return 3 books (14-day loan).',
      'Librarian overrides getMaxBorrowLimit() to return 10 books (60-day loan).',
      'Student overrides calculateFine() with a 50% scholar concession; Librarian returns 0.0 (fine exempt).',
    ],
    teacherFaq: 'Q: How is runtime polymorphism demonstrated during circulation?\nA: Managing User* pointers where calling getRole() or calculateFine() dynamically dispatches via vtable.',
  },
  {
    id: 7,
    title: 'Virtual Destructors & Memory Safety',
    category: 'Advanced C++',
    targetFile: 'include/User.h',
    highlightRange: [45, 48],
    executionKey: 'virtual-functions',
    keyConcept: 'Safe Polymorphic Deletion',
    bulletPoints: [
      'User declares virtual ~User() in the base class header.',
      'Guarantees that deleting a Student or Librarian object through a User* pointer triggers derived cleanup.',
      'Combined with std::shared_ptr<User> in the Library catalog to eliminate dangling pointers and leaks.',
      'Prevents object slicing by managing objects exclusively via smart pointers and references.',
    ],
    teacherFaq: 'Q: Why is virtual ~User() mandatory here?\nA: Without it, deleting derived objects through a base pointer causes undefined behavior and resource leaks.',
  },
  {
    id: 8,
    title: 'Operator Overloading & Friend Functions',
    category: 'Core OOP Concepts',
    targetFile: 'src/Book.cpp',
    highlightRange: [155, 175],
    executionKey: 'operator-overloading',
    keyConcept: 'Custom Stream & Equality Operators',
    bulletPoints: [
      'operator== compares Book objects by unique ISBN / ID for catalog matching.',
      'operator<< streams formatted book information directly to std::ostream.',
      'Friend function auditBookDetails reads private book data for security audits without setters.',
      'Friend class FileManager enables persistence engine direct low-level stream access.',
    ],
    teacherFaq: 'Q: Where have you used friend functions?\nA: In include/Book.h and src/Book.cpp for auditBookDetails and the FileManager class.',
  },
  {
    id: 9,
    title: 'Real C++ File Handling (ifstream, ofstream, fstream)',
    category: 'File Streams',
    targetFile: 'src/FileManager.cpp',
    highlightRange: [82, 140],
    executionKey: 'file-handling',
    keyConcept: 'CSV Parsing & Atomic Backups',
    bulletPoints: [
      'std::ifstream parses CSV files line-by-line, handling quotation marks and commas properly.',
      'std::ofstream exports books.csv, students.csv, transactions.csv, and circulation audit reports.',
      'Automated backup creation copies source files to backups/ with YYYYMMDD_HHMMSS timestamp prefixes.',
      'Atomic file updates rewrite to temporary storage before replacing the master file.',
    ],
    teacherFaq: 'Q: Show me actual C++ file handling in your repository.\nA: In cpp-engine/src/FileManager.cpp using std::ifstream, std::ofstream, and file validation.',
  },
  {
    id: 10,
    title: 'STL Containers, Algorithms & Templates',
    category: 'Standard Template Library',
    targetFile: 'include/Library.h',
    highlightRange: [75, 110],
    executionKey: 'stl-containers',
    keyConcept: 'vector, unordered_map, queue, stack, std::sort',
    bulletPoints: [
      'std::vector<Book> maintains ordered collection of books.',
      'std::unordered_map<string, Book> provides O(1) instantaneous lookups by ID and ISBN.',
      'std::queue<string> implements a fair First-In First-Out reservation waitlist for high-demand titles.',
      'std::stack<string> tracks operational history for audit logging.',
      'std::sort with custom comparator structures sorts books alphabetically or by cost.',
    ],
    teacherFaq: 'Q: What STL containers did you use and why?\nA: Vector for dynamic storage, unordered_map for O(1) lookups, queue for waitlists, stack for audit logs.',
  },
  {
    id: 11,
    title: '33-Point C++ Automated Unit Test Suite',
    category: 'Verification & Quality',
    targetFile: 'tests/test_runner.cpp',
    highlightRange: [1, 50],
    keyConcept: '100% Assertion Success',
    bulletPoints: [
      '33 rigorous assertions verify all implemented OOP concepts in native Windows execution.',
      'Covers encapsulation, data hiding, default/parameterized/copy constructors, and destructor counters.',
      'Tests polymorphic role resolution, borrow limits, and fine discounts for students vs librarians.',
      'Validates file stream reading, writing, and timestamped backup generation.',
    ],
    teacherFaq: 'Q: How do you prove your C++ code actually works?\nA: Running test_runner.exe executes 33 automated assertions with 100% pass rate.',
  },
  {
    id: 12,
    title: 'Teacher Q&A Quick Jump Matrix',
    category: 'Screen Share Ready',
    keyConcept: 'Instant 1-Click Verification',
    bulletPoints: [
      'Where is Encapsulation? -> Slide 3 (Book.h / Book.cpp)',
      'Where is Data Hiding? -> Slide 4 (setPrice / borrowCopy validation)',
      'Where is Inheritance? -> Slide 5 (User.h -> Student.h / Librarian.h)',
      'Where is Polymorphism? -> Slide 6 (vtable, getMaxBorrowLimit, calculateFine)',
      'Where is File Handling? -> Slide 9 (FileManager.cpp streams & backups)',
      'Show me Live Execution -> Click the "Run Live Demo" button below!',
    ],
    teacherFaq: 'All 12 topics can be verified live on-screen during faculty viva or project presentations.',
  },
];

export const PresentationPage: React.FC = () => {
  const navigate = useNavigate();

  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('sm');
  const [isDarkTheme, setIsDarkTheme] = useState(true);

  // Live source & execution
  const [sourceData, setSourceData] = useState<SourceCodeResponse | null>(null);
  const [loadingSource, setLoadingSource] = useState(false);
  const [executionOutput, setExecutionOutput] = useState<string>('');
  const [executing, setExecuting] = useState(false);

  const slide = SLIDES[currentSlideIndex];

  // Load physical source file for current slide if specified
  useEffect(() => {
    if (slide.targetFile) {
      loadSource(slide.targetFile);
    } else {
      setSourceData(null);
    }
    setExecutionOutput('');
  }, [currentSlideIndex]);

  // Keyboard navigation listener (Left / Right arrow keys)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        goToNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        goToPrev();
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSlideIndex, isFullscreen]);

  const loadSource = async (file: string) => {
    setLoadingSource(true);
    try {
      const res = await cppService.getSourceCode(file);
      setSourceData(res);
    } catch {
      toast.error(`Could not read ${file}`);
    } finally {
      setLoadingSource(false);
    }
  };

  const goToNext = () => {
    if (currentSlideIndex < SLIDES.length - 1) {
      setCurrentSlideIndex(currentSlideIndex + 1);
    }
  };

  const goToPrev = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex(currentSlideIndex - 1);
    }
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleRunDemo = async () => {
    if (!slide.executionKey) {
      toast('Running general C++ status check...');
      try {
        const s = await cppService.getStatus();
        setExecutionOutput(JSON.stringify(s.meta, null, 2));
      } catch {}
      return;
    }

    setExecuting(true);
    try {
      const res = await cppService.executeConcept(slide.executionKey);
      setExecutionOutput(res.output || JSON.stringify(res, null, 2));
      toast.success(`Executed ${slide.executionKey} live on C++ runtime!`);
    } catch (err: any) {
      toast.error('Execution returned an error.');
    } finally {
      setExecuting(false);
    }
  };

  const fontClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${
        isDarkTheme ? 'bg-[#090d16] text-slate-100' : 'bg-slate-50 text-slate-900'
      } flex flex-col`}
    >
      {/* Presentation Top Control Bar */}
      <header
        className={`sticky top-0 z-50 flex items-center justify-between px-6 py-3 border-b ${
          isDarkTheme ? 'bg-[#0d1322]/90 border-slate-800' : 'bg-white/90 border-slate-200'
        } backdrop-blur-md`}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/cpp-lab')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
              isDarkTheme ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ArrowLeft className="h-4 w-4" /> Exit to Lab
          </button>
          <div className="h-4 w-px bg-slate-700/50" />
          <div className="flex items-center gap-2">
            <Presentation className="h-4 w-4 text-indigo-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
              Teacher Presentation Mode
            </span>
          </div>
        </div>

        {/* Slide Selector Dropdown */}
        <div className="flex items-center gap-3">
          <select
            value={currentSlideIndex}
            onChange={(e) => setCurrentSlideIndex(Number(e.target.value))}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none ${
              isDarkTheme
                ? 'border-slate-700 bg-slate-800 text-white'
                : 'border-slate-300 bg-white text-slate-900'
            }`}
          >
            {SLIDES.map((s, idx) => (
              <option key={s.id} value={idx}>
                Slide {idx + 1}: {s.title.slice(0, 45)}...
              </option>
            ))}
          </select>

          {/* Font Size Adjusters */}
          <div className="flex items-center rounded-xl border border-slate-700 overflow-hidden">
            <button
              onClick={() => setFontSize('sm')}
              title="Small font"
              className={`px-2 py-1 text-xs font-bold ${fontSize === 'sm' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              A-
            </button>
            <button
              onClick={() => setFontSize('md')}
              title="Medium font"
              className={`px-2 py-1 text-xs font-bold ${fontSize === 'md' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              A
            </button>
            <button
              onClick={() => setFontSize('lg')}
              title="Large font"
              className={`px-2 py-1 text-xs font-bold ${fontSize === 'lg' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              A+
            </button>
          </div>

          {/* Theme Switcher for Screen Share */}
          <button
            onClick={() => setIsDarkTheme(!isDarkTheme)}
            title="Toggle Light/Dark Presenter Theme"
            className="rounded-xl border border-slate-700 p-1.5 text-slate-400 hover:text-white"
          >
            {isDarkTheme ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
            className="rounded-xl border border-slate-700 p-1.5 text-slate-400 hover:text-white"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Slide Content Area */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Conceptual Breakdown (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div>
            <span className="rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-400 border border-indigo-500/30">
              {slide.category} — Slide {slide.id} of {SLIDES.length}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight leading-tight">
              {slide.title}
            </h2>
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> Concept: {slide.keyConcept}
            </div>
          </div>

          {/* Bullet Points */}
          <div
            className={`rounded-2xl p-5 border ${
              isDarkTheme ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'
            } space-y-3 shadow-sm`}
          >
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Technical Implementation Details
            </h4>
            <ul className="space-y-2.5">
              {slide.bulletPoints.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Teacher Viva Q&A Card */}
          <div
            className={`rounded-2xl p-4 border ${
              isDarkTheme
                ? 'bg-indigo-950/30 border-indigo-900/50 text-indigo-200'
                : 'bg-indigo-50 border-indigo-200 text-indigo-900'
            } text-xs space-y-1.5 shadow-sm`}
          >
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-indigo-400">
              <HelpCircle className="h-4 w-4" /> Faculty Viva Defense Focus
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed">
              {slide.teacherFaq}
            </pre>
          </div>

          {/* Live Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleRunDemo}
              disabled={executing}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-700 disabled:opacity-50 transition"
            >
              <Play className="h-4 w-4" /> {executing ? 'Executing C++ Engine...' : 'Run Live C++ Demo'}
            </button>
          </div>
        </div>

        {/* Right Column: Authentic Source Code & Output (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Live Execution Output Pane */}
          {executionOutput && (
            <div className="rounded-2xl border border-emerald-900/50 bg-[#07130f] p-4 text-xs font-mono text-emerald-400 shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-emerald-900/40 text-[10px] text-emerald-300">
                <span className="flex items-center gap-1.5 font-bold">
                  <Cpu className="h-3.5 w-3.5" /> Live Output Stream from MinGW C++ Process
                </span>
                <button onClick={() => setExecutionOutput('')} className="hover:text-white">
                  Dismiss
                </button>
              </div>
              <pre className="mt-2 whitespace-pre-wrap">{executionOutput}</pre>
            </div>
          )}

          {/* Source Code Viewer Box */}
          <div
            className={`rounded-2xl border ${
              isDarkTheme ? 'border-slate-800 bg-[#060a12]' : 'border-slate-200 bg-slate-900 text-white'
            } shadow-2xl overflow-hidden`}
          >
            <div className="flex items-center justify-between px-5 py-3 bg-slate-900/90 border-b border-slate-800 text-xs">
              <div className="flex items-center gap-2 font-mono">
                <Code2 className="h-4 w-4 text-indigo-400" />
                <span className="font-bold text-slate-200">{slide.targetFile || 'Physical Repository Code'}</span>
                {slide.highlightRange && (
                  <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] text-indigo-300 font-mono">
                    Lines {slide.highlightRange[0]} - {slide.highlightRange[1]}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-emerald-400 font-mono">● LIVE REPOSITORY FILE</span>
            </div>

            <div className={`max-h-[500px] overflow-y-auto p-4 font-mono ${fontClasses[fontSize]} leading-relaxed`}>
              {loadingSource ? (
                <div className="p-12 text-center text-slate-500">Streaming authentic source code from repository...</div>
              ) : !sourceData ? (
                <div className="p-12 text-center text-slate-400">
                  <p className="font-sans text-sm">System Overview Slide</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Click "Next Concept" or choose any OOP concept from the menu to inspect genuine C++ files.
                  </p>
                </div>
              ) : (
                sourceData.lines.map((line) => {
                  const isHighlighted =
                    slide.highlightRange &&
                    line.lineNumber >= slide.highlightRange[0] &&
                    line.lineNumber <= slide.highlightRange[1];

                  return (
                    <div
                      key={line.lineNumber}
                      className={`flex items-start transition ${
                        isHighlighted
                          ? 'bg-indigo-950/80 border-l-4 border-indigo-400 pl-2 text-indigo-100 font-semibold'
                          : 'hover:bg-slate-900/40 pl-3 text-slate-400'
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
      </main>

      {/* Presentation Footer Bar with Navigation */}
      <footer
        className={`sticky bottom-0 z-50 flex items-center justify-between px-6 py-4 border-t ${
          isDarkTheme ? 'bg-[#0d1322]/90 border-slate-800' : 'bg-white/90 border-slate-200'
        } backdrop-blur-md`}
      >
        <button
          onClick={goToPrev}
          disabled={currentSlideIndex === 0}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            currentSlideIndex === 0
              ? 'opacity-30 cursor-not-allowed'
              : isDarkTheme
              ? 'bg-slate-800 hover:bg-slate-700 text-white'
              : 'bg-slate-200 hover:bg-slate-300 text-slate-900'
          }`}
        >
          <ChevronLeft className="h-4 w-4" /> Previous Concept
        </button>

        <div className="flex items-center gap-2">
          {SLIDES.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlideIndex(idx)}
              title={`Slide ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all ${
                currentSlideIndex === idx ? 'w-8 bg-indigo-500' : 'w-2.5 bg-slate-700/60 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>

        <button
          onClick={goToNext}
          disabled={currentSlideIndex === SLIDES.length - 1}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            currentSlideIndex === SLIDES.length - 1
              ? 'opacity-30 cursor-not-allowed'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/30'
          }`}
        >
          Next Concept <ChevronRight className="h-4 w-4" />
        </button>
      </footer>
    </div>
  );
};

