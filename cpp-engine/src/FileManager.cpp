#include "../include/FileManager.h"
#include <iostream>
#include <sstream>
#include <ctime>
#include <cstdio>
#include <cstdlib>

FileManager::FileManager(const std::string& dataDir,
                         const std::string& backupDir,
                         const std::string& logDir)
    : m_dataDir(dataDir), m_backupDir(backupDir), m_logDir(logDir) {}

std::string FileManager::resolvePath(const std::string& path) const {
    // If file exists directly
    std::ifstream direct(path.c_str());
    if (direct.good()) return path;

    // If cpp-engine/ path exists
    std::string prefixed = "cpp-engine/" + path;
    std::ifstream pref(prefixed.c_str());
    if (pref.good()) return prefixed;

    // If cpp-engine directory exists in current working dir and path starts with data/backups/logs
    std::ifstream chk("cpp-engine/data/books.csv");
    if (chk.good()) {
        if (path.compare(0, 5, "data/") == 0 ||
            path.compare(0, 8, "backups/") == 0 ||
            path.compare(0, 5, "logs/") == 0) {
            return "cpp-engine/" + path;
        }
    }
    return path;
}

std::string FileManager::getCurrentTimestamp() {
    std::time_t now = std::time(nullptr);
    char buf[64];
    std::tm* tmInfo = std::localtime(&now);
    if (tmInfo) {
        std::strftime(buf, sizeof(buf), "%Y-%m-%d %H:%M:%S", tmInfo);
        return std::string(buf);
    }
    return "UNKNOWN_TIME";
}

std::vector<std::string> FileManager::parseCsvLine(const std::string& line) {
    std::vector<std::string> fields;
    std::string current;
    bool inQuotes = false;

    for (size_t i = 0; i < line.length(); ++i) {
        char c = line[i];
        if (c == '"') {
            if (inQuotes && i + 1 < line.length() && line[i + 1] == '"') {
                current += '"';
                ++i; // Skip escaped quote
            } else {
                inQuotes = !inQuotes;
            }
        } else if (c == ',' && !inQuotes) {
            fields.push_back(current);
            current.clear();
        } else {
            current += c;
        }
    }
    fields.push_back(current);
    return fields;
}

void FileManager::logOperation(const std::string& operation, const std::string& details) {
    std::string resolvedLogDir = resolvePath(m_logDir);
    std::string logPath = resolvedLogDir + "/engine.log";
    // Open in append mode using std::ofstream
    std::ofstream logFile(logPath.c_str(), std::ios::app);
    if (logFile.is_open()) {
        logFile << "[" << getCurrentTimestamp() << "] [" << operation << "] "
                << details << "\n";
        logFile.close();
    }
}

std::string FileManager::createBackup(const std::string& sourceFilePath) {
    std::string actualSrc = resolvePath(sourceFilePath);
    // Read source file using ifstream
    std::ifstream src(actualSrc.c_str(), std::ios::binary);
    if (!src.is_open()) {
        logOperation("BACKUP_ERROR", "Could not open source file: " + actualSrc);
        return "";
    }

    // Generate timestamped backup file name
    std::time_t now = std::time(nullptr);
    char stamp[32];
    std::tm* tmInfo = std::localtime(&now);
    if (tmInfo) {
        std::strftime(stamp, sizeof(stamp), "%Y%m%d_%H%M%S", tmInfo);
    } else {
        std::sprintf(stamp, "%ld", (long)now);
    }

    size_t lastSlash = actualSrc.find_last_of("/\\");
    std::string baseName = (lastSlash == std::string::npos) ? actualSrc : actualSrc.substr(lastSlash + 1);

    std::string resolvedBkpDir = resolvePath(m_backupDir);
    std::string backupPath = resolvedBkpDir + "/" + stamp + "_" + baseName;

    // Write to destination using ofstream
    std::ofstream dst(backupPath.c_str(), std::ios::binary);
    if (!dst.is_open()) {
        src.close();
        logOperation("BACKUP_ERROR", "Could not create backup destination: " + backupPath);
        return "";
    }

    dst << src.rdbuf();
    src.close();
    dst.close();

    logOperation("BACKUP_SUCCESS", "Created backup of " + actualSrc + " at " + backupPath);
    return backupPath;
}

bool FileManager::exportBooksToCsv(const std::string& filePath, const std::vector<Book>& books) {
    std::string actualPath = resolvePath(filePath);
    // If file exists, create backup before overwriting
    std::ifstream check(actualPath.c_str());
    if (check.is_open()) {
        check.close();
        createBackup(actualPath);
    }

    std::ofstream outFile(actualPath.c_str(), std::ios::out | std::ios::trunc);
    if (!outFile.is_open()) {
        logOperation("EXPORT_ERROR", "Unable to open file for writing: " + actualPath);
        return false;
    }

    // Write CSV Header
    outFile << "BookID,Title,Author,ISBN,Category,Price,TotalCopies,AvailableCopies\n";

    for (size_t i = 0; i < books.size(); ++i) {
        outFile << books[i].toCsv() << "\n";
    }

    outFile.close();
    logOperation("EXPORT_SUCCESS", "Exported " + std::to_string(books.size()) + " books to " + actualPath);
    return true;
}

std::vector<Book> FileManager::importBooksFromCsv(const std::string& filePath) {
    std::string actualPath = resolvePath(filePath);
    std::vector<Book> books;
    std::ifstream inFile(actualPath.c_str());
    if (!inFile.is_open()) {
        logOperation("IMPORT_ERROR", "Failed to open book CSV file: " + actualPath);
        throw FileNotFoundException(actualPath);
    }

    std::string line;
    bool isHeader = true;
    while (std::getline(inFile, line)) {
        if (line.empty() || line[0] == '\r') continue;
        if (isHeader) {
            isHeader = false;
            continue; // Skip CSV header
        }

        std::vector<std::string> cols = parseCsvLine(line);
        if (cols.size() >= 8) {
            std::string bookId = cols[0];
            std::string title = cols[1];
            std::string author = cols[2];
            std::string isbn = cols[3];
            std::string category = cols[4];
            double price = std::atof(cols[5].c_str());
            int totalCopies = std::atoi(cols[6].c_str());
            int availCopies = std::atoi(cols[7].c_str());

            books.push_back(Book(bookId, title, author, isbn, category, price, totalCopies, availCopies));
        }
    }

    inFile.close();
    logOperation("IMPORT_SUCCESS", "Imported " + std::to_string(books.size()) + " books from " + actualPath);
    return books;
}

bool FileManager::appendBookToCsv(const std::string& filePath, const Book& book) {
    std::string actualPath = resolvePath(filePath);
    std::ofstream outFile(actualPath.c_str(), std::ios::app);
    if (!outFile.is_open()) {
        return false;
    }
    outFile << book.toCsv() << "\n";
    outFile.close();
    logOperation("APPEND_BOOK", "Appended book: " + book.getBookId());
    return true;
}

bool FileManager::updateBookInCsv(const std::string& filePath, const Book& updatedBook) {
    std::string actualPath = resolvePath(filePath);
    std::vector<Book> books = importBooksFromCsv(actualPath);
    bool found = false;
    for (size_t i = 0; i < books.size(); ++i) {
        if (books[i].getBookId() == updatedBook.getBookId() || books[i].getIsbn() == updatedBook.getIsbn()) {
            books[i] = updatedBook;
            found = true;
            break;
        }
    }

    if (!found) {
        return false;
    }

    return exportBooksToCsv(actualPath, books);
}

bool FileManager::exportStudentsToCsv(const std::string& filePath, const std::vector<Student>& students) {
    std::string actualPath = resolvePath(filePath);
    std::ifstream check(actualPath.c_str());
    if (check.is_open()) {
        check.close();
        createBackup(actualPath);
    }

    std::ofstream outFile(actualPath.c_str(), std::ios::out | std::ios::trunc);
    if (!outFile.is_open()) {
        return false;
    }

    outFile << "UserID,AdmissionNumber,RollNumber,FullName,Email,Phone,FatherName,Course,Semester,AcademicYear,BorrowedCount\n";
    for (size_t i = 0; i < students.size(); ++i) {
        outFile << students[i].toCsv() << "\n";
    }

    outFile.close();
    logOperation("EXPORT_STUDENTS", "Exported " + std::to_string(students.size()) + " students to " + actualPath);
    return true;
}

std::vector<Student> FileManager::importStudentsFromCsv(const std::string& filePath) {
    std::string actualPath = resolvePath(filePath);
    std::vector<Student> students;
    std::ifstream inFile(actualPath.c_str());
    if (!inFile.is_open()) {
        throw FileNotFoundException(actualPath);
    }

    std::string line;
    bool isHeader = true;
    while (std::getline(inFile, line)) {
        if (line.empty() || line[0] == '\r') continue;
        if (isHeader) {
            isHeader = false;
            continue;
        }

        std::vector<std::string> cols = parseCsvLine(line);
        if (cols.size() >= 10) {
            Student s(cols[0], cols[3], cols[4], cols[5],
                      cols[1], cols[2], cols[6], cols[7],
                      cols[8], cols[9]);
            students.push_back(s);
        }
    }

    inFile.close();
    logOperation("IMPORT_STUDENTS", "Imported " + std::to_string(students.size()) + " students from " + actualPath);
    return students;
}

bool FileManager::appendStudentToCsv(const std::string& filePath, const Student& student) {
    std::string actualPath = resolvePath(filePath);
    std::ofstream outFile(actualPath.c_str(), std::ios::app);
    if (!outFile.is_open()) return false;
    outFile << student.toCsv() << "\n";
    outFile.close();
    logOperation("APPEND_STUDENT", "Appended student: " + student.getAdmissionNumber());
    return true;
}

bool FileManager::exportTransactionsToCsv(const std::string& filePath, const std::vector<Transaction>& transactions) {
    std::string actualPath = resolvePath(filePath);
    std::ifstream check(actualPath.c_str());
    if (check.is_open()) {
        check.close();
        createBackup(actualPath);
    }

    std::ofstream outFile(actualPath.c_str(), std::ios::out | std::ios::trunc);
    if (!outFile.is_open()) return false;

    outFile << "TransactionID,BookID,MemberID,IssuedByID,IssueDate,DueDate,ReturnDate,FineAmount,Status\n";
    for (size_t i = 0; i < transactions.size(); ++i) {
        outFile << transactions[i].toCsv() << "\n";
    }

    outFile.close();
    logOperation("EXPORT_TXN", "Exported " + std::to_string(transactions.size()) + " transactions to " + actualPath);
    return true;
}

std::vector<Transaction> FileManager::importTransactionsFromCsv(const std::string& filePath) {
    std::string actualPath = resolvePath(filePath);
    std::vector<Transaction> txns;
    std::ifstream inFile(actualPath.c_str());
    if (!inFile.is_open()) throw FileNotFoundException(actualPath);

    std::string line;
    bool isHeader = true;
    while (std::getline(inFile, line)) {
        if (line.empty() || line[0] == '\r') continue;
        if (isHeader) {
            isHeader = false;
            continue;
        }

        std::vector<std::string> cols = parseCsvLine(line);
        if (cols.size() >= 9) {
            double fine = std::atof(cols[7].c_str());
            Transaction t(cols[0], cols[1], cols[2], cols[3],
                          cols[4], cols[5], cols[6], fine, cols[8]);
            txns.push_back(t);
        }
    }

    inFile.close();
    return txns;
}

bool FileManager::appendTransactionToCsv(const std::string& filePath, const Transaction& txn) {
    std::string actualPath = resolvePath(filePath);
    std::ofstream outFile(actualPath.c_str(), std::ios::app);
    if (!outFile.is_open()) return false;
    outFile << txn.toCsv() << "\n";
    outFile.close();
    logOperation("APPEND_TXN", "Appended transaction: " + txn.getTransactionId());
    return true;
}

std::string FileManager::generateCirculationReport(const std::string& reportPath,
                                                  const std::vector<Book>& books,
                                                  const std::vector<Student>& students,
                                                  const std::vector<Transaction>& transactions) {
    std::string actualPath = resolvePath(reportPath);
    std::ofstream rpt(actualPath.c_str(), std::ios::out | std::ios::trunc);
    if (!rpt.is_open()) return "";

    rpt << "====================================================================\n";
    rpt << "       LIBRARY MANAGEMENT SYSTEM - C++ ENGINE CIRCULATION AUDIT     \n";
    rpt << "====================================================================\n";
    rpt << "Generated At: " << getCurrentTimestamp() << "\n";
    rpt << "Total Book Titles: " << books.size() << "\n";
    rpt << "Total Admitted Students: " << students.size() << "\n";
    rpt << "Total Transactions Recorded: " << transactions.size() << "\n\n";

    rpt << "--- INVENTORY OVERVIEW ---\n";
    int totalInventory = 0;
    int availableInventory = 0;
    for (size_t i = 0; i < books.size(); ++i) {
        totalInventory += books[i].getTotalCopies();
        availableInventory += books[i].getAvailableCopies();
    }
    rpt << "Total Physical Volume Copies: " << totalInventory << "\n";
    rpt << "Available on Shelves: " << availableInventory << "\n";
    rpt << "Currently In Circulation: " << (totalInventory - availableInventory) << "\n\n";

    rpt << "--- RECENT TRANSACTIONS ---\n";
    for (size_t i = 0; i < transactions.size() && i < 15; ++i) {
        rpt << transactions[i] << "\n";
    }

    rpt << "\n====================================================================\n";
    rpt << "End of Report. Processed by Antigravity C++ Core Engine.\n";
    rpt.close();

    logOperation("REPORT_GENERATED", "Circulation report created at: " + reportPath);
    return reportPath;
}
