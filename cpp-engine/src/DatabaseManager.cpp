#include "../include/DatabaseManager.h"
#include <iostream>

DatabaseManager::DatabaseManager(Library& library, FileManager& fileManager,
                                 const std::string& booksPath,
                                 const std::string& studentsPath,
                                 const std::string& transactionsPath)
    : m_library(library),
      m_fileManager(fileManager),
      m_booksPath(booksPath),
      m_studentsPath(studentsPath),
      m_transactionsPath(transactionsPath) {}

bool DatabaseManager::loadAll() {
    bool ok = true;
    try {
        std::vector<Book> books = m_fileManager.importBooksFromCsv(m_booksPath);
        for (size_t i = 0; i < books.size(); ++i) {
            m_library.addBook(books[i]);
        }
    } catch (...) {
        ok = false;
    }

    try {
        std::vector<Student> students = m_fileManager.importStudentsFromCsv(m_studentsPath);
        for (size_t i = 0; i < students.size(); ++i) {
            m_library.registerUser(std::make_shared<Student>(students[i]));
        }
    } catch (...) {
        ok = false;
    }

    return ok;
}

bool DatabaseManager::saveAll() {
    bool bOk = syncBooks();
    bool sOk = syncStudents();
    bool tOk = syncTransactions();
    return bOk && sOk && tOk;
}

bool DatabaseManager::syncBooks() {
    return m_fileManager.exportBooksToCsv(m_booksPath, m_library.getAllBooks());
}

bool DatabaseManager::syncStudents() {
    std::vector<std::shared_ptr<Student>> stPtrs = m_library.getAllStudents();
    std::vector<Student> students;
    for (size_t i = 0; i < stPtrs.size(); ++i) {
        if (stPtrs[i]) students.push_back(*stPtrs[i]);
    }
    return m_fileManager.exportStudentsToCsv(m_studentsPath, students);
}

bool DatabaseManager::syncTransactions() {
    return m_fileManager.exportTransactionsToCsv(m_transactionsPath, m_library.getAllTransactions());
}

