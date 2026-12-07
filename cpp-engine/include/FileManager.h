#ifndef LMS_FILEMANAGER_H
#define LMS_FILEMANAGER_H

#include <string>
#include <vector>
#include <fstream>
#include <stdexcept>
#include "Book.h"
#include "Student.h"
#include "Transaction.h"

// Custom C++ Exception types for file operations
class FileException : public std::runtime_error {
public:
    explicit FileException(const std::string& msg) : std::runtime_error(msg) {}
};

class FileNotFoundException : public FileException {
public:
    explicit FileNotFoundException(const std::string& path)
        : FileException("Error: File not found or unreadable: " + path) {}
};

class FileParseException : public FileException {
public:
    explicit FileParseException(const std::string& reason)
        : FileException("Error parsing file format: " + reason) {}
};

/**
 * @class FileManager
 * @brief Handles real disk file streams (ifstream, ofstream, fstream) for LMS.
 * Demonstrates:
 * - Real C++ file streams: reading, writing, appending, updating, and deleting safely
 * - Robust CSV parsing handling double quotes and embedded commas
 * - Automatic atomic file backups with timestamps
 * - Operational audit logging into logs/engine.log
 * - Error Handling and Custom Exception Hierarchies
 */
class FileManager {
private:
    std::string m_dataDir;
    std::string m_backupDir;
    std::string m_logDir;

    // Helper to resolve paths whether run from project root or cpp-engine dir
    std::string resolvePath(const std::string& path) const;
    // Helper: parses a single CSV line taking into account quotes
    static std::vector<std::string> parseCsvLine(const std::string& line);
    // Helper: gets current formatted timestamp
    static std::string getCurrentTimestamp();

public:
    FileManager(const std::string& dataDir = "data",
                const std::string& backupDir = "backups",
                const std::string& logDir = "logs");

    // ── Log Recording ────────────────────────────────────────────────
    void logOperation(const std::string& operation, const std::string& details);

    // ── File Backup ──────────────────────────────────────────────────
    std::string createBackup(const std::string& sourceFilePath);

    // ── Book File Operations ─────────────────────────────────────────
    bool exportBooksToCsv(const std::string& filePath, const std::vector<Book>& books);
    std::vector<Book> importBooksFromCsv(const std::string& filePath);
    bool appendBookToCsv(const std::string& filePath, const Book& book);
    bool updateBookInCsv(const std::string& filePath, const Book& updatedBook);

    // ── Student File Operations ──────────────────────────────────────
    bool exportStudentsToCsv(const std::string& filePath, const std::vector<Student>& students);
    std::vector<Student> importStudentsFromCsv(const std::string& filePath);
    bool appendStudentToCsv(const std::string& filePath, const Student& student);

    // ── Transaction File Operations ──────────────────────────────────
    bool exportTransactionsToCsv(const std::string& filePath, const std::vector<Transaction>& transactions);
    std::vector<Transaction> importTransactionsFromCsv(const std::string& filePath);
    bool appendTransactionToCsv(const std::string& filePath, const Transaction& txn);

    // ── Report Generation ────────────────────────────────────────────
    std::string generateCirculationReport(const std::string& reportPath,
                                          const std::vector<Book>& books,
                                          const std::vector<Student>& students,
                                          const std::vector<Transaction>& transactions);
};

#endif // LMS_FILEMANAGER_H
