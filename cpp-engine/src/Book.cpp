#include "../include/Book.h"
#include <sstream>
#include <iomanip>
#include <stdexcept>

// Initialize static member counter
int Book::s_totalBooksCreated = 0;

// Default constructor
Book::Book()
    : m_bookId(""),
      m_title("Untitled"),
      m_author("Unknown"),
      m_isbn(""),
      m_category("General"),
      m_price(0.0),
      m_totalCopies(0),
      m_availableCopies(0) {
    ++s_totalBooksCreated;
}

// Parameterized constructor demonstrating constructor initialization list
Book::Book(const std::string& bookId, const std::string& title, const std::string& author,
           const std::string& isbn, const std::string& category, double price,
           int totalCopies, int availableCopies)
    : m_bookId(bookId),
      m_title(title),
      m_author(author),
      m_isbn(isbn),
      m_category(category),
      m_price(price >= 0.0 ? price : 0.0),
      m_totalCopies(totalCopies >= 0 ? totalCopies : 0),
      m_availableCopies(availableCopies >= 0 && availableCopies <= totalCopies ? availableCopies : totalCopies) {
    ++s_totalBooksCreated;
}

// Copy constructor demonstrating deep member copy
Book::Book(const Book& other)
    : m_bookId(other.m_bookId),
      m_title(other.m_title),
      m_author(other.m_author),
      m_isbn(other.m_isbn),
      m_category(other.m_category),
      m_price(other.m_price),
      m_totalCopies(other.m_totalCopies),
      m_availableCopies(other.m_availableCopies) {
    ++s_totalBooksCreated;
}

// Destructor
Book::~Book() {
    // Clean up if dynamically allocated resources existed
}

// Setters demonstrating Data Hiding, validation, and 'this' pointer chaining
Book& Book::setBookId(const std::string& bookId) {
    this->m_bookId = bookId;
    return *this;
}

Book& Book::setTitle(const std::string& title) {
    if (title.empty()) {
        throw std::invalid_argument("Book title cannot be empty.");
    }
    this->m_title = title;
    return *this;
}

Book& Book::setAuthor(const std::string& author) {
    this->m_author = author.empty() ? "Unknown" : author;
    return *this;
}

Book& Book::setIsbn(const std::string& isbn) {
    this->m_isbn = isbn;
    return *this;
}

Book& Book::setCategory(const std::string& category) {
    this->m_category = category.empty() ? "General" : category;
    return *this;
}

Book& Book::setPrice(double price) {
    if (price < 0.0) {
        throw std::invalid_argument("Book price cannot be negative.");
    }
    this->m_price = price;
    return *this;
}

Book& Book::setTotalCopies(int totalCopies) {
    if (totalCopies < 0) {
        throw std::invalid_argument("Total copies cannot be negative.");
    }
    this->m_totalCopies = totalCopies;
    if (this->m_availableCopies > totalCopies) {
        this->m_availableCopies = totalCopies;
    }
    return *this;
}

Book& Book::setAvailableCopies(int availableCopies) {
    if (availableCopies < 0 || availableCopies > this->m_totalCopies) {
        throw std::invalid_argument("Available copies must be between 0 and total copies.");
    }
    this->m_availableCopies = availableCopies;
    return *this;
}

bool Book::borrowCopy() {
    if (m_availableCopies > 0) {
        --m_availableCopies;
        return true;
    }
    return false;
}

bool Book::returnCopy() {
    if (m_availableCopies < m_totalCopies) {
        ++m_availableCopies;
        return true;
    }
    return false;
}

std::string Book::toCsv() const {
    std::ostringstream ss;
    ss << "\"" << m_bookId << "\","
       << "\"" << m_title << "\","
       << "\"" << m_author << "\","
       << "\"" << m_isbn << "\","
       << "\"" << m_category << "\","
       << std::fixed << std::setprecision(2) << m_price << ","
       << m_totalCopies << ","
       << m_availableCopies;
    return ss.str();
}

std::string Book::toJson() const {
    std::ostringstream ss;
    ss << "{"
       << "\"bookId\":\"" << m_bookId << "\","
       << "\"title\":\"" << m_title << "\","
       << "\"author\":\"" << m_author << "\","
       << "\"isbn\":\"" << m_isbn << "\","
       << "\"category\":\"" << m_category << "\","
       << "\"price\":" << std::fixed << std::setprecision(2) << m_price << ","
       << "\"totalCopies\":" << m_totalCopies << ","
       << "\"availableCopies\":" << m_availableCopies
       << "}";
    return ss.str();
}

bool Book::operator==(const Book& other) const {
    // Books are considered equal if they have the same ISBN or ID
    return (this->m_isbn == other.m_isbn) || (this->m_bookId == other.m_bookId);
}

std::ostream& operator<<(std::ostream& os, const Book& book) {
    os << "[" << book.m_bookId << "] \"" << book.m_title << "\" by " << book.m_author
       << " (ISBN: " << book.m_isbn << ", Copies: " << book.m_availableCopies << "/" << book.m_totalCopies << ")";
    return os;
}

// Friend function implementation with direct access to private members
void auditBookDetails(const Book& book, std::ostream& logStream) {
    logStream << "[AUDIT] Book ID: " << book.m_bookId
              << " | Title: " << book.m_title
              << " | Inventory: " << book.m_availableCopies << "/" << book.m_totalCopies
              << " | Unit Cost: $" << book.m_price << std::endl;
}

