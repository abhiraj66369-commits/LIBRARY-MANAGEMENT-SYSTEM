#include "../include/Library.h"
#include <iostream>
#include <algorithm>
#include <ctime>

Library::Library(const std::string& name) : m_libraryName(name) {
    m_operationHistory.push("Library initialized: " + m_libraryName);
}

Library::~Library() {}

void Library::addBook(const Book& book) {
    // Check if book already exists in catalog
    std::unordered_map<std::string, Book>::iterator it = m_bookIndex.find(book.getBookId());
    if (it != m_bookIndex.end()) {
        // Update existing book
        it->second = book;
        for (size_t i = 0; i < m_books.size(); ++i) {
            if (m_books[i].getBookId() == book.getBookId()) {
                m_books[i] = book;
                break;
            }
        }
    } else {
        m_books.push_back(book);
        m_bookIndex[book.getBookId()] = book;
        m_categoryMap[book.getCategory()].push_back(book.getBookId());
    }
    m_operationHistory.push("Added book: " + book.getTitle());
}

bool Library::removeBook(const std::string& bookId) {
    std::unordered_map<std::string, Book>::iterator it = m_bookIndex.find(bookId);
    if (it == m_bookIndex.end()) return false;

    std::string title = it->second.getTitle();
    std::string cat = it->second.getCategory();
    m_bookIndex.erase(it);

    for (std::vector<Book>::iterator vIt = m_books.begin(); vIt != m_books.end(); ++vIt) {
        if (vIt->getBookId() == bookId) {
            m_books.erase(vIt);
            break;
        }
    }

    std::vector<std::string>& catList = m_categoryMap[cat];
    catList.erase(std::remove(catList.begin(), catList.end(), bookId), catList.end());

    m_operationHistory.push("Removed book: " + title);
    return true;
}

Book Library::getBook(const std::string& bookId) const {
    std::unordered_map<std::string, Book>::const_iterator it = m_bookIndex.find(bookId);
    if (it != m_bookIndex.end()) {
        return it->second;
    }
    throw BookNotFoundException(bookId);
}

bool Library::hasBook(const std::string& bookId) const {
    return m_bookIndex.find(bookId) != m_bookIndex.end();
}

void Library::registerUser(std::shared_ptr<User> user) {
    if (!user) return;
    m_users[user->getUserId()] = user;
    m_operationHistory.push("Registered " + user->getRole() + ": " + user->getFullName());
}

std::shared_ptr<User> Library::getUser(const std::string& userId) const {
    std::unordered_map<std::string, std::shared_ptr<User>>::const_iterator it = m_users.find(userId);
    if (it != m_users.end()) {
        return it->second;
    }
    throw UserNotFoundException(userId);
}

std::vector<std::shared_ptr<Student>> Library::getAllStudents() const {
    std::vector<std::shared_ptr<Student>> students;
    for (std::unordered_map<std::string, std::shared_ptr<User>>::const_iterator it = m_users.begin();
         it != m_users.end(); ++it) {
        if (it->second->getRole() == "STUDENT") {
            std::shared_ptr<Student> s = std::dynamic_pointer_cast<Student>(it->second);
            if (s) students.push_back(s);
        }
    }
    return students;
}

Transaction Library::issueBook(const std::string& bookId, const std::string& userId,
                               const std::string& issuedById, int durationDays) {
    Book book = getBook(bookId);
    std::shared_ptr<User> user = getUser(userId);

    if (!book.isAvailable()) {
        throw InventoryDepletedException(book.getTitle());
    }

    // Check borrower limits using runtime polymorphism
    std::shared_ptr<Student> student = std::dynamic_pointer_cast<Student>(user);
    if (student) {
        if (!student->recordBorrow()) {
            throw LibraryException("Student has reached maximum allowed borrow limit of " +
                                   std::to_string(student->getMaxBorrowLimit()) + " books.");
        }
    }

    // Decrement physical copy
    book.borrowCopy();
    m_bookIndex[bookId] = book;
    for (size_t i = 0; i < m_books.size(); ++i) {
        if (m_books[i].getBookId() == bookId) {
            m_books[i] = book;
            break;
        }
    }

    // Calculate due date
    std::time_t now = std::time(nullptr);
    std::time_t due = now + (durationDays * 24 * 60 * 60);

    char nowBuf[32], dueBuf[32];
    std::tm* nowTm = std::localtime(&now);
    if (nowTm) std::strftime(nowBuf, sizeof(nowBuf), "%Y-%m-%d", nowTm);
    else std::sprintf(nowBuf, "2026-10-31");

    std::tm* dueTm = std::localtime(&due);
    if (dueTm) std::strftime(dueBuf, sizeof(dueBuf), "%Y-%m-%d", dueTm);
    else std::sprintf(dueBuf, "2026-11-14");

    std::string txnId = "TXN" + std::to_string(m_transactions.size() + 1001);
    Transaction txn(txnId, bookId, userId, issuedById, nowBuf, dueBuf, "", 0.0, "ACTIVE");

    m_transactions.push_back(txn);
    m_activeBorrowerIds.insert(userId);

    m_operationHistory.push("Issued: " + book.getTitle() + " to " + user->getFullName());
    return txn;
}

bool Library::returnBook(const std::string& transactionId, const std::string& returnDate, double finePaid) {
    for (size_t i = 0; i < m_transactions.size(); ++i) {
        if (m_transactions[i].getTransactionId() == transactionId && m_transactions[i].getStatus() == "ACTIVE") {
            m_transactions[i].completeReturn(returnDate, finePaid);

            std::string bookId = m_transactions[i].getBookId();
            std::string memberId = m_transactions[i].getMemberId();

            if (hasBook(bookId)) {
                Book book = getBook(bookId);
                book.returnCopy();
                m_bookIndex[bookId] = book;
                for (size_t j = 0; j < m_books.size(); ++j) {
                    if (m_books[j].getBookId() == bookId) {
                        m_books[j] = book;
                        break;
                    }
                }
            }

            // Decrement student borrow counter if applicable
            try {
                std::shared_ptr<User> u = getUser(memberId);
                std::shared_ptr<Student> s = std::dynamic_pointer_cast<Student>(u);
                if (s) s->recordReturn();
            } catch (...) {}

            m_activeBorrowerIds.erase(memberId);
            m_operationHistory.push("Returned transaction: " + transactionId);
            return true;
        }
    }
    return false;
}

void Library::reserveBook(const std::string& bookId, const std::string& studentId) {
    m_reservationQueues[bookId].push(studentId);
    m_operationHistory.push("Waitlist: Student " + studentId + " reserved " + bookId);
}

std::string Library::processNextReservation(const std::string& bookId) {
    if (m_reservationQueues.find(bookId) != m_reservationQueues.end() && !m_reservationQueues[bookId].empty()) {
        std::string studentId = m_reservationQueues[bookId].front();
        m_reservationQueues[bookId].pop();
        m_operationHistory.push("Reservation fulfilled for student: " + studentId);
        return studentId;
    }
    return "";
}

// Comparison structs for std::sort
struct BookTitleComparator {
    bool operator()(const Book& a, const Book& b) const {
        return a.getTitle() < b.getTitle();
    }
};

struct BookPriceComparatorAsc {
    bool operator()(const Book& a, const Book& b) const {
        return a.getPrice() < b.getPrice();
    }
};

struct BookPriceComparatorDesc {
    bool operator()(const Book& a, const Book& b) const {
        return a.getPrice() > b.getPrice();
    }
};

std::vector<Book> Library::sortBooksByTitle() {
    std::vector<Book> sorted = m_books;
    std::sort(sorted.begin(), sorted.end(), BookTitleComparator());
    return sorted;
}

std::vector<Book> Library::sortBooksByPrice(bool ascending) {
    std::vector<Book> sorted = m_books;
    if (ascending) {
        std::sort(sorted.begin(), sorted.end(), BookPriceComparatorAsc());
    } else {
        std::sort(sorted.begin(), sorted.end(), BookPriceComparatorDesc());
    }
    return sorted;
}

std::vector<Book> Library::findBooksByCategory(const std::string& category) const {
    std::vector<Book> results;
    for (size_t i = 0; i < m_books.size(); ++i) {
        if (m_books[i].getCategory() == category) {
            results.push_back(m_books[i]);
        }
    }
    return results;
}

std::vector<Book> Library::searchBooks(const std::string& keyword) const {
    std::vector<Book> results;
    std::string lowerKeyword = keyword;
    std::transform(lowerKeyword.begin(), lowerKeyword.end(), lowerKeyword.begin(), ::tolower);

    for (size_t i = 0; i < m_books.size(); ++i) {
        std::string title = m_books[i].getTitle();
        std::string author = m_books[i].getAuthor();
        std::string isbn = m_books[i].getIsbn();

        std::transform(title.begin(), title.end(), title.begin(), ::tolower);
        std::transform(author.begin(), author.end(), author.begin(), ::tolower);
        std::transform(isbn.begin(), isbn.end(), isbn.begin(), ::tolower);

        if (title.find(lowerKeyword) != std::string::npos ||
            author.find(lowerKeyword) != std::string::npos ||
            isbn.find(lowerKeyword) != std::string::npos) {
            results.push_back(m_books[i]);
        }
    }
    return results;
}

std::string Library::getLastOperation() const {
    if (!m_operationHistory.empty()) {
        return m_operationHistory.top();
    }
    return "None";
}

