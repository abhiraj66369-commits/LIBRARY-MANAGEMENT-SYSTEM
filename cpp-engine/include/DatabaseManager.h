#ifndef LMS_DATABASE_MANAGER_H
#define LMS_DATABASE_MANAGER_H

#include <string>
#include <vector>
#include "Library.h"
#include "FileManager.h"

/**
 * @class DatabaseManager
 * @brief Coordinates data synchronization between the C++ engine memory catalog and disk CSV stores.
 * Demonstrates:
 * - Separation of Concerns & SOLID Single Responsibility Principle
 * - High-level orchestrator interfacing Library, FileManager, and external services
 */
class DatabaseManager {
private:
    Library& m_library;
    FileManager& m_fileManager;
    std::string m_booksPath;
    std::string m_studentsPath;
    std::string m_transactionsPath;

public:
    DatabaseManager(Library& library, FileManager& fileManager,
                    const std::string& booksPath = "data/books.csv",
                    const std::string& studentsPath = "data/students.csv",
                    const std::string& transactionsPath = "data/transactions.csv");

    // Load all disk state into memory
    bool loadAll();
    // Flush in-memory catalog and transactions to CSV
    bool saveAll();

    bool syncBooks();
    bool syncStudents();
    bool syncTransactions();
};

#endif // LMS_DATABASE_MANAGER_H

