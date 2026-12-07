#ifndef LMS_BOOK_H
#define LMS_BOOK_H

#include <string>
#include <iostream>

// Forward declaration for friend class
class FileManager;

/**
 * @class Book
 * @brief Represents a physical library book in the C++ LMS Engine.
 * Demonstrates:
 * - Encapsulation (private data members with validated public getters/setters)
 * - Data Hiding (invariants on available copies and non-negative pricing)
 * - Static Members (lifetime tracking of total Book objects instantiated)
 * - Constructor Overloading (default, parameterized, and copy constructor)
 * - Destructor (resource cleanup)
 * - this Pointer usage
 * - Operator Overloading (operator== and operator<<)
 * - Friend class and friend function access
 */
class Book {
private:
    // ── Encapsulation: Private Data Members ──────────────────────────
    std::string m_bookId;
    std::string m_title;
    std::string m_author;
    std::string m_isbn;
    std::string m_category;
    double m_price;
    int m_totalCopies;
    int m_availableCopies;

    // ── Static Member: Shared across all instances ───────────────────
    static int s_totalBooksCreated;

public:
    // ── Constructors & Destructor ────────────────────────────────────
    Book(); // Default constructor
    Book(const std::string& bookId, const std::string& title, const std::string& author,
         const std::string& isbn, const std::string& category, double price,
         int totalCopies, int availableCopies); // Parameterized constructor
    Book(const Book& other); // Copy constructor
    ~Book(); // Destructor

    // ── Getters (Controlled Read Access) ─────────────────────────────
    std::string getBookId() const { return m_bookId; }
    std::string getTitle() const { return m_title; }
    std::string getAuthor() const { return m_author; }
    std::string getIsbn() const { return m_isbn; }
    std::string getCategory() const { return m_category; }
    double getPrice() const { return m_price; }
    int getTotalCopies() const { return m_totalCopies; }
    int getAvailableCopies() const { return m_availableCopies; }

    // ── Setters (Data Protection with Invariant Validation) ──────────
    Book& setBookId(const std::string& bookId); // Demonstrates 'this' pointer chaining
    Book& setTitle(const std::string& title);
    Book& setAuthor(const std::string& author);
    Book& setIsbn(const std::string& isbn);
    Book& setCategory(const std::string& category);
    Book& setPrice(double price);
    Book& setTotalCopies(int totalCopies);
    Book& setAvailableCopies(int availableCopies);

    // ── Business Logic Operations ────────────────────────────────────
    bool borrowCopy();
    bool returnCopy();
    bool isAvailable() const { return m_availableCopies > 0; }

    // ── Static Member Functions ──────────────────────────────────────
    static int getTotalBooksCreated() { return s_totalBooksCreated; }
    static void resetCounter() { s_totalBooksCreated = 0; }

    // ── Serialization ────────────────────────────────────────────────
    std::string toCsv() const;
    std::string toJson() const;

    // ── Operator Overloading ─────────────────────────────────────────
    bool operator==(const Book& other) const;
    bool operator!=(const Book& other) const { return !(*this == other); }
    friend std::ostream& operator<<(std::ostream& os, const Book& book);

    // ── Friend Class and Friend Function ─────────────────────────────
    friend class FileManager;
    friend void auditBookDetails(const Book& book, std::ostream& logStream);
};

#endif // LMS_BOOK_H

