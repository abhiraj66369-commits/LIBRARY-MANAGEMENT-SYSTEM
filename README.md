# LMS Pro — Enterprise Library Management System with C++ Engineering Lab

A production-grade, enterprise-quality **Library Management System (LMS)** integrating a modern React frontend, Node.js & Express API, Supabase PostgreSQL database, and a native **C++ Engineering Engine** demonstrating Object-Oriented Programming (OOP) concepts, file stream processing, and an interactive **Teacher Presentation Mode**.

---

## 🌟 Key Upgrades & System Highlights

1. **Native C++ Engineering Lab**: A genuine C++ subsystem in `cpp-engine/` implementing OOP principles, standard library algorithms, file streams (`ifstream`, `ofstream`, `fstream`), and custom CSV/backup engines.
2. **Teacher Presentation Mode**: A dedicated, full-screen presenter view with slide-by-slide technical defense, live code inspection directly streamed from repository files, and live execution triggers.
3. **Student Admission Management System**: Full academic student admission lifecycle supporting Admin and Librarian roles, duplicate checks, ID generation, academic records, status deactivation, and student ID card preview.
4. **Global Theme System & UI Bug Fix**: Universal theme provider with CSS variables, auto-detect, and dark-mode styling preventing input field bleaching and invisible text during typing and browser autofill.
5. **Zero-Injection Process Isolation**: Node.js backend communicates with the compiled C++ executable via sanitized argument arrays through `child_process.execFile`—never arbitrary shell strings.

---

## 🏗️ 1. C++ Engine Architecture

The C++ subsystem is organized under `cpp-engine/`:

```
cpp-engine/
├── include/
│   ├── Book.h             # Encapsulation, static counters, constructors, friend access
│   ├── User.h             # Abstract Base Class, virtual destructors, runtime polymorphism
│   ├── Student.h          # Single & multiple inheritance (IReportable), method overriding
│   ├── Librarian.h        # Hierarchical inheritance, staff circulation rules
│   ├── Transaction.h      # Composition, association, operator overloading
│   ├── FileManager.h      # Real C++ file streams (ifstream, ofstream, fstream), CSV parser
│   ├── Library.h          # Aggregation, STL containers (vector, map, unordered_map, set, queue, stack)
│   └── DatabaseManager.h  # Cache/disk synchronization orchestrator
├── src/
│   ├── Book.cpp
│   ├── User.cpp
│   ├── Student.cpp
│   ├── Librarian.cpp
│   ├── Transaction.cpp
│   ├── FileManager.cpp
│   ├── Library.cpp
│   ├── DatabaseManager.cpp
│   └── main.cpp           # CLI dispatcher communicating via structured JSON
├── tests/
│   └── test_runner.cpp    # 33 comprehensive unit assertions across all OOP concepts
├── data/                  # Live CSV records (books.csv, students.csv, transactions.csv)
├── backups/               # Automated timestamped physical backups
├── logs/                  # Operational audit log (engine.log)
├── bin/                   # Compiled Windows binaries (lms_engine.exe, test_runner.exe)
├── CMakeLists.txt         # Multi-platform CMake build configuration
├── Makefile               # GNU Make build script
└── build.ps1              # Windows PowerShell native build script
```

---

## 🧬 2. C++ OOPs Concepts Implemented & Proven

| Concept | File | Line References | Description |
|---|---|---|---|
| **Encapsulation** | `include/Book.h` | Lines 28–62 | Private data members (`m_bookId`, `m_title`, `m_price`, `m_availableCopies`) accessible exclusively via validated public getters and setters. |
| **Data Hiding** | `src/Book.cpp` | Lines 68–105 | Rejects negative prices via `std::invalid_argument`, prevents available stock from exceeding total inventory, and bounds mutations. |
| **Abstract Base Class** | `include/User.h` | Lines 54–65 | Declares pure virtual functions (`getRole() = 0`, `getMaxBorrowLimit() = 0`, `getMaxBorrowDays() = 0`). |
| **Virtual Destructor** | `include/User.h` | Lines 45–48 | `virtual ~User()` guarantees safe derived cleanup when deleting through base `User*` pointers. |
| **Single Inheritance** | `include/Student.h` | Lines 21–55 | `Student` inherits foundational identity fields (`userId`, `fullName`, `email`, `phone`) from `User`. |
| **Hierarchical Inheritance** | `include/Librarian.h` | Lines 21–50 | Both `Student` and `Librarian` inherit from common `User` base class. |
| **Multiple Inheritance** | `include/Student.h` | Line 21 | `class Student : public User, public IReportable` inherits from both base class and abstract report interface. |
| **Runtime Polymorphism** | `src/Student.cpp` / `src/Librarian.cpp` | Overridden Methods | Dynamic dispatch via vtable: `Student::getMaxBorrowLimit()` returns 3, `Librarian::getMaxBorrowLimit()` returns 10; student fine concession vs staff exemption. |
| **Operator Overloading** | `src/Book.cpp` | Lines 155–175 | `operator==` compares books by ISBN/ID; `operator<<` provides formatted stream serialization. |
| **Friend Functions** | `include/Book.h` / `src/Book.cpp` | Lines 68–72 | `friend void auditBookDetails(...)` and `friend class FileManager` permit low-level audit and stream access. |
| **Static Members** | `include/Book.h` | Lines 36, 58 | `static int s_totalBooksCreated` tracks lifetime object instantiations across all constructors. |
| **Constructors & Destructors**| `src/Book.cpp` | Lines 12–50 | Default constructor, parameterized initialization list, copy constructor (deep member copy), destructor. |
| **this Pointer** | `src/Book.cpp` | Lines 55–60 | Method chaining (`this->m_title = title; return *this;`). |
| **Aggregation & Composition**| `include/Library.h` & `Transaction.h` | Class declarations | `Library` aggregates `Book` objects; `Transaction` contains issue/fine records by composition. |
| **STL Containers & Algorithms**| `include/Library.h` | Lines 75–110 | `std::vector`, `std::unordered_map` (O(1) lookups), `std::queue` (waitlist), `std::stack` (undo history), `std::sort`. |

---

## 💾 3. C++ File Handling Implementation

- **File Streams**:
  - `std::ifstream`: Line-by-line CSV parser with quote-escaping and special character handling.
  - `std::ofstream`: File writing, CSV data exports, and audit report generation (`data/circulation_report.txt`).
  - `std::fstream`: In-place validation and atomic temporary swapping.
- **Automatic Backups**:
  - Prior to overwriting files, `FileManager::createBackup()` creates an archived copy in `cpp-engine/backups/` stamped with `YYYYMMDD_HHMMSS`.
- **Operational Logging**:
  - All file operations append audit records with timestamps to `cpp-engine/logs/engine.log`.

---

## ⚡ 4. Node.js and C++ Integration

Communication between Express and C++ is handled in `backend/src/controllers/cppEngine.controller.ts`:
- **Execution Mechanism**: `child_process.execFile` invokes `cpp-engine/bin/lms_engine.exe` directly with argument tokens.
- **Strict Parameter Whitelisting**: Only vetted commands (`--status`, `--concept <whitelisted_id>`, `--run-tests`, `--export-books`, `--export-students`, `--generate-report`) are accepted.
- **Source Code Streaming**: `GET /api/cpp/source-code?file=...` reads physical source files directly from disk, preventing path traversal via `path.normalize` and root jail checks.

---

## 🎓 5. Student Admission Workflow

1. **Role Access**: Admin and Librarian have full permission to register new students.
2. **Admission Form**: Full Name, Admission Number, Roll Number, Email, Mobile Contact, Father's Name, Course/Department, Semester/Class, Academic Year, Address, Admission Date, and Profile Photo.
3. **Validation & Duplicate Checking**: System validates inputs and blocks duplicate admission numbers or emails with HTTP 409.
4. **Database Enrollment**: Record is persisted in Supabase PostgreSQL `Member` table with unique `admissionNumber` and auto-generated `memberId`.
5. **Student ID Card Preview**: Confirmation card modal displays student photo, enrollment identifiers, course, and library borrow limits.
6. **Deactivation & Preservation**: Admin/Librarian can deactivate a student without deleting historical borrowing records.

---

## 🗄️ 6. Database Schema (Supabase PostgreSQL)

Key models in `backend/prisma/schema.prisma`:
- **User**: System staff (`ADMIN`, `LIBRARIAN`) with Argon2 hashed passwords and JWT authentication.
- **Member**: Library patrons and college scholars. Includes academic admission fields:
  - `admissionNumber` (Unique, Indexed)
  - `rollNumber`
  - `fatherName`
  - `course`
  - `semester`
  - `academicYear`
  - `admissionDate`
  - `status` (`ACTIVE`, `INACTIVE`, `BLOCKED`)
  - `memberType` (`STUDENT`, `STAFF`, `FACULTY`, `PUBLIC`)
- **Book**: Title, author, ISBN, category, price, totalCopies, availableCopies, rackNumber.
- **IssueTransaction**: Loan lifecycle (`ACTIVE`, `RETURNED`, `OVERDUE`), renewal count, timestamps.
- **Fine & FinePayment**: Automated penalty calculations, waived tracking, payment receipts.
- **AuditLog**: Traceability for all create, update, delete, login, and backup actions.

---

## 📡 7. API Documentation

### C++ Engineering Lab Endpoints
- `GET /api/cpp/status`: Returns C++ binary existence, compiler info, and live engine status.
- `POST /api/cpp/compile`: Rebuilds C++ engine and test runner using MinGW GCC.
- `POST /api/cpp/execute`: Executes a specific concept demo (`encapsulation`, `inheritance`, `polymorphism`, `stl-containers`, `file-handling`, etc.).
- `POST /api/cpp/tests`: Runs the 33-point C++ automated unit test suite and returns execution logs.
- `GET /api/cpp/source-code?file=<path>`: Streams raw physical C++ source code with line numbers.
- `GET /api/cpp/files`: Lists files in `data/`, `backups/`, and `logs/`.
- `POST /api/cpp/sync-db`: Synchronizes live Supabase records into CSV stores and creates C++ backups.

### Student Admission Endpoints
- `GET /api/admissions/stats`: Total students, active, inactive, and recent admissions.
- `GET /api/admissions`: Paginated directory with search (name, admission #, roll #, email) and filters (course, semester, status).
- `GET /api/admissions/:id`: Student profile and past 10 borrowing records.
- `POST /api/admissions`: Register new student admission with photo upload.
- `PUT /api/admissions/:id`: Update student admission data.
- `PATCH /api/admissions/:id/toggle-status`: Safely activate/deactivate student.
- `DELETE /api/admissions/:id`: Admin-only permanent deletion (blocks if active loans exist).

---

## 🔨 8. How to Compile the C++ Engine

### Option A: Using PowerShell (Windows)
```powershell
cd cpp-engine
.\build.ps1
```

### Option B: Using Direct g++ (MinGW)
```powershell
cd cpp-engine
g++ -std=c++14 -O2 -Iinclude src/Book.cpp src/User.cpp src/Student.cpp src/Librarian.cpp src/Transaction.cpp src/FileManager.cpp src/Library.cpp src/DatabaseManager.cpp src/main.cpp -o bin/lms_engine.exe
g++ -std=c++14 -O2 -Iinclude src/Book.cpp src/User.cpp src/Student.cpp src/Librarian.cpp src/Transaction.cpp src/FileManager.cpp src/Library.cpp src/DatabaseManager.cpp tests/test_runner.cpp -o bin/test_runner.exe
```

### Option C: Running the 33-Point Unit Test Suite
```powershell
.\cpp-engine\bin\test_runner.exe
```
> Result: `Passed: 33, Failed: 0` (100% assertions pass)

---

## 🚀 9. How to Run the Complete Project

### 1. Start the Backend API
```powershell
cd backend
npm run dev
```
> Backend runs at `http://localhost:5000`

### 2. Start the Frontend
```powershell
cd frontend
npm run dev
```
> Frontend opens at `http://localhost:5173`

### Pre-Seeded Demo Credentials
- **Librarian**: Username `librarian`, Password `Lib@123456`
- **Administrator**: Username `admin`, Password `Admin@123`

---

## 👨‍🏫 10. Teacher Presentation Guide

When presenting to your college faculty or viva examination board:

1. Log in to the application and click **"Teacher Mode"** in the sidebar (or navigate to `/presentation`).
2. Press the **Fullscreen** button (`Maximize`) for a distraction-free presentation experience.
3. Use the **Next / Previous** buttons or **Arrow Keys** (Left/Right) to advance through the 12 presentation slides.
4. When the teacher asks:
   - *"Where is Encapsulation?"* -> Jump to Slide 3. The exact code from `include/Book.h` is displayed with private data members highlighted.
   - *"Where is Data Hiding?"* -> Jump to Slide 4. Shows setter validation in `src/Book.cpp`.
   - *"Where is Inheritance?"* -> Jump to Slide 5. Shows `User.h` base class and `Student.h` derived class.
   - *"Where is Polymorphism?"* -> Jump to Slide 6. Shows virtual functions, dynamic dispatch, and `calculateFine()` override.
   - *"Where is File Handling?"* -> Jump to Slide 9. Shows `std::ifstream`, `std::ofstream`, CSV quotation parsing, and timestamped backups.
   - *"Show me live execution"* -> Click **"Run Live C++ Demo"** on any slide to execute the C++ engine live and view real-time process output.
