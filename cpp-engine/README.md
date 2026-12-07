# Antigravity C++ LMS Core Engine

## Overview
This directory contains the production-level C++ Engine for the Library Management System. The engine demonstrates core and advanced Object-Oriented Programming (OOP) concepts, standard C++ file stream processing, STL container architectures, and process-isolated integration with the Node.js/Express backend.

## Architecture & Directory Structure
```
cpp-engine/
├── include/
│   ├── Book.h             # Encapsulation, static members, constructors, friend access
│   ├── User.h             # Abstract Base Class, virtual destructors, runtime polymorphism
│   ├── Student.h          # Single & multiple inheritance, method overriding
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

## How to Build & Run
### Using PowerShell / MinGW:
```powershell
cd cpp-engine
.\build.ps1
```
### Running Tests:
```powershell
.\bin\test_runner.exe
```
### CLI Commands for Node.js:
- Engine Status: `.\bin\lms_engine.exe --status`
- Live Concept Demo: `.\bin\lms_engine.exe --concept encapsulation`
- Export Books CSV: `.\bin\lms_engine.exe --export-books`
- Run Tests JSON: `.\bin\lms_engine.exe --run-tests`

