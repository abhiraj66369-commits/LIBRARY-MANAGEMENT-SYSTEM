#ifndef LMS_LIBRARY_H
#define LMS_LIBRARY_H

#include <string>
#include <vector>
#include <unordered_map>
#include <map>
#include <set>
#include <queue>
#include <stack>
#include <memory>
#include <algorithm>
#include <stdexcept>

#include "Book.h"
#include "User.h"
#include "Student.h"
#include "Librarian.h"
#include "Transaction.h"

// ── Custom Library Exception Hierarchy ───────────────────────────────
class LibraryException : public std::runtime_error {
public:
    explicit LibraryException(const std::string& msg) : std::runtime_error(msg) {}
};

class BookNotFoundException : public LibraryException {
public:
    explicit BookNotFoundException(const std::string& bookId)
        : LibraryException("Book with ID/ISBN '" + bookId + "' was not found in catalog.") {}
};

class UserNotFoundException : public LibraryException {
public:
    explicit UserNotFoundException(const std::string& userId)
        : LibraryException("User with ID '" + userId + "' was not found in registry.") {}
};

class InventoryDepletedException : public LibraryException {
public:
    explicit InventoryDepletedException(const std::string& title)
        : LibraryException("All copies of '" + title + "' are currently checked out.") {}
};

// ── Generic Template Class: SearchEngine<T> ──────────────────────────
template <typename T>
class SearchEngine {
public:
    template <typename Predicate>
    static std::vector<T> filter(const std::vector<T>& items, Predicate pred) {
        std::vector<T> results;
        for (typename std::vector<T>::const_iterator it = items.begin(); it != items.end(); ++it) {
            if (pred(*it)) {
                results.push_back(*it);
            }
        }
        return results;
    }
};

/**
 * @class Library
 * @brief Main coordinator managing the digital library catalog and members.
 * Demonstrates:
 * - Aggregation: Library aggregates Book, User, and Transaction instances
 * - Modern STL Containers: vector, unordered_map, map, set, queue, stack
 * - Modern Smart Pointers: std::shared_ptr<User> for polymorphic memory safety
 * - STL Algorithms: std::sort, std::find_if, std::count_if
 * - C++ Templates: Generic SearchEngine<T>
 * - Robust Exception Handling
 */
class Library {
private:
    std::string m_libraryName;

    // ── STL Containers ───────────────────────────────────────────────
    // 1. vector: dynamic list of all books
    std::vector<Book> m_books;
    // 2. unordered_map: O(1) hash map indexing Book by ID
    std::unordered_map<std::string, Book> m_bookIndex;
    // 3. unordered_map with smart pointers: Polymorphic user registry
    std::unordered_map<std::string, std::shared_ptr<User>> m_users;
    // 4. map: Ordered tree map indexing categories -> list of Book IDs
    std::map<std::string, std::vector<std::string>> m_categoryMap;
    // 5. set: Unique set of all member IDs who currently have active loans
    std::set<std::string> m_activeBorrowerIds;
    // 6. queue: FIFO reservation queue for waitlisted books (BookID -> Queue of StudentIDs)
    std::unordered_map<std::string, std::queue<std::string>> m_reservationQueues;
    // 7. stack: LIFO stack of recent operations for audit or undo
    std::stack<std::string> m_operationHistory;

    std::vector<Transaction> m_transactions;

public:
    explicit Library(const std::string& name = "Antigravity Engineering Library");
    ~Library();

    // ── Book Management ──────────────────────────────────────────────
    void addBook(const Book& book);
    bool removeBook(const std::string& bookId);
    Book getBook(const std::string& bookId) const;
    bool hasBook(const std::string& bookId) const;
    const std::vector<Book>& getAllBooks() const { return m_books; }

    // ── User Management (Polymorphic) ────────────────────────────────
    void registerUser(std::shared_ptr<User> user);
    std::shared_ptr<User> getUser(const std::string& userId) const;
    std::vector<std::shared_ptr<Student>> getAllStudents() const;

    // ── Circulation Operations ───────────────────────────────────────
    Transaction issueBook(const std::string& bookId, const std::string& userId,
                          const std::string& issuedById, int durationDays = 14);
    bool returnBook(const std::string& transactionId, const std::string& returnDate,
                    double finePaid = 0.0);

    // ── STL Queue & Waitlist ──────────────────────────────────────────
    void reserveBook(const std::string& bookId, const std::string& studentId);
    std::string processNextReservation(const std::string& bookId);

    // ── STL Sorting and Searching Algorithms ─────────────────────────
    std::vector<Book> sortBooksByTitle();
    std::vector<Book> sortBooksByPrice(bool ascending = true);
    std::vector<Book> findBooksByCategory(const std::string& category) const;
    std::vector<Book> searchBooks(const std::string& keyword) const;

    // ── Aggregated Stats ─────────────────────────────────────────────
    int getTotalBooksCount() const { return static_cast<int>(m_books.size()); }
    int getTotalUsersCount() const { return static_cast<int>(m_users.size()); }
    int getActiveBorrowersCount() const { return static_cast<int>(m_activeBorrowerIds.size()); }
    std::string getLastOperation() const;

    const std::vector<Transaction>& getAllTransactions() const { return m_transactions; }
};

#endif // LMS_LIBRARY_H

