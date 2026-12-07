#include <iostream>
#include <cassert>
#include <memory>
#include <vector>
#include <string>
#include <sstream>

#include "../include/Book.h"
#include "../include/User.h"
#include "../include/Student.h"
#include "../include/Librarian.h"
#include "../include/Transaction.h"
#include "../include/Library.h"
#include "../include/FileManager.h"

// Simple unit testing framework
static int g_testsPassed = 0;
static int g_testsFailed = 0;

#define TEST_ASSERT(cond, msg) \
    do { \
        if (cond) { \
            std::cout << "  [PASS] " << msg << std::endl; \
            ++g_testsPassed; \
        } else { \
            std::cerr << "  [FAIL] " << msg << " (" << __FILE__ << ":" << __LINE__ << ")" << std::endl; \
            ++g_testsFailed; \
        } \
    } while(0)

void testEncapsulationAndDataHiding() {
    std::cout << "\n=== 1. Testing Encapsulation & Data Hiding ===" << std::endl;
    Book b("TB01", "C++ Primer", "Stanley Lippman", "978-0321714114", "Programming", 49.99, 5, 5);

    TEST_ASSERT(b.getBookId() == "TB01", "Getter retrieves correct private bookId");
    TEST_ASSERT(b.getTitle() == "C++ Primer", "Getter retrieves correct private title");
    TEST_ASSERT(b.getAvailableCopies() == 5, "Getter retrieves correct available copies");

    // Test data hiding & validation
    bool caughtException = false;
    try {
        b.setPrice(-10.0); // Negative price should be rejected
    } catch (const std::invalid_argument&) {
        caughtException = true;
    }
    TEST_ASSERT(caughtException, "Setter enforces invariant: rejects negative book price");

    caughtException = false;
    try {
        b.setTitle(""); // Empty title rejected
    } catch (const std::invalid_argument&) {
        caughtException = true;
    }
    TEST_ASSERT(caughtException, "Setter enforces invariant: rejects empty book title");

    b.borrowCopy();
    TEST_ASSERT(b.getAvailableCopies() == 4, "borrowCopy() safely mutates encapsulated state");
    b.returnCopy();
    TEST_ASSERT(b.getAvailableCopies() == 5, "returnCopy() safely increments encapsulated state");
}

void testConstructorsAndDestructors() {
    std::cout << "\n=== 2. Testing Constructors & Destructor ===" << std::endl;
    int initialCount = Book::getTotalBooksCreated();

    // Default constructor
    Book b1;
    TEST_ASSERT(b1.getTitle() == "Untitled", "Default constructor initializes sensible defaults");

    // Parameterized constructor
    Book b2("TB02", "Effective Modern C++", "Scott Meyers", "978-1491903995", "Programming", 39.95, 3, 3);
    TEST_ASSERT(b2.getTitle() == "Effective Modern C++", "Parameterized constructor initializes members");

    // Copy constructor (Deep member copy)
    Book b3 = b2;
    TEST_ASSERT(b3.getBookId() == b2.getBookId() && b3.getTitle() == b2.getTitle(), "Copy constructor copies state");
    b3.setTitle("Effective Modern C++ (Revised)");
    TEST_ASSERT(b2.getTitle() == "Effective Modern C++", "Copy is independent of original");

    TEST_ASSERT(Book::getTotalBooksCreated() >= initialCount + 3, "Static counter tracks constructor invocations");
}

void testInheritanceAndPolymorphism() {
    std::cout << "\n=== 3. Testing Inheritance & Runtime Polymorphism ===" << std::endl;

    // Single & Hierarchical Inheritance:
    // Base pointer pointing to derived Student
    std::unique_ptr<User> u1(new Student("U101", "John Doe", "john@college.edu", "555-0101",
                                         "ADM101", "CS-01", "Mark Doe", "Computer Science", "Sem 3", "2026-2027"));
    // Base pointer pointing to derived Librarian
    std::unique_ptr<User> u2(new Librarian("U102", "Alice Staff", "alice@library.org", "555-0102",
                                           "EMP501", "Circulation Desk 1", "Morning"));

    // Virtual function dispatch: getRole()
    TEST_ASSERT(u1->getRole() == "STUDENT", "Polymorphic getRole() on Student returns 'STUDENT'");
    TEST_ASSERT(u2->getRole() == "LIBRARIAN", "Polymorphic getRole() on Librarian returns 'LIBRARIAN'");

    // Borrow limits
    TEST_ASSERT(u1->getMaxBorrowLimit() == 3, "Student max borrow limit dynamically dispatched to 3");
    TEST_ASSERT(u2->getMaxBorrowLimit() == 10, "Librarian max borrow limit dynamically dispatched to 10");

    // Fine calculation (Librarian exempt, student 50% discount)
    double studentFine = u1->calculateFine(4, 10.0); // 4 days * $10 * 50% = $20.0
    double staffFine = u2->calculateFine(4, 10.0);   // Staff fine = $0.0
    TEST_ASSERT(studentFine == 20.0, "Student polymorphic calculateFine applies student discount");
    TEST_ASSERT(staffFine == 0.0, "Librarian polymorphic calculateFine applies staff exemption");

    // Multiple Inheritance via IReportable interface
    IReportable* r = dynamic_cast<IReportable*>(u1.get());
    TEST_ASSERT(r != nullptr, "Student implements IReportable interface via multiple inheritance");
    TEST_ASSERT(!r->generateSummaryReport().empty(), "IReportable::generateSummaryReport executes correctly");
}

void testOperatorOverloadingAndFriend() {
    std::cout << "\n=== 4. Testing Operator Overloading & Friend Access ===" << std::endl;
    Book b1("OP01", "Refactoring", "Martin Fowler", "978-0134757599", "Software", 55.0, 2, 2);
    Book b2("OP01", "Refactoring 2nd Ed", "Martin Fowler", "978-0134757599", "Software", 55.0, 2, 2);
    Book b3("OP02", "Code Complete", "Steve McConnell", "978-0735619678", "Software", 48.0, 3, 3);

    // Operator ==
    TEST_ASSERT(b1 == b2, "Operator== returns true for matching ID/ISBN");
    TEST_ASSERT(b1 != b3, "Operator!= returns true for different books");

    // Operator <<
    std::ostringstream ss;
    ss << b1;
    TEST_ASSERT(ss.str().find("Refactoring") != std::string::npos, "Operator<< streams formatted book information");

    // Friend function
    std::ostringstream auditSs;
    auditBookDetails(b1, auditSs);
    TEST_ASSERT(auditSs.str().find("[AUDIT]") != std::string::npos, "Friend function auditBookDetails reads private state");
}

void testStlAndAlgorithms() {
    std::cout << "\n=== 5. Testing STL Containers, Algorithms & Templates ===" << std::endl;
    Library lib("Test Automation Library");

    Book b1("A01", "Algorithms", "Cormen", "ISBN-11", "CS", 80.0, 3, 3);
    Book b2("B02", "Biology", "Campbell", "ISBN-22", "Science", 40.0, 2, 2);
    Book b3("C03", "Calculus", "Stewart", "ISBN-33", "Math", 65.0, 4, 4);

    lib.addBook(b1);
    lib.addBook(b2);
    lib.addBook(b3);

    TEST_ASSERT(lib.getTotalBooksCount() == 3, "Library vector/hash map holds 3 books");
    TEST_ASSERT(lib.hasBook("A01"), "unordered_map indexes book by ID in O(1)");

    // STL sort by title
    std::vector<Book> byTitle = lib.sortBooksByTitle();
    TEST_ASSERT(byTitle[0].getTitle() == "Algorithms" && byTitle[2].getTitle() == "Calculus",
                "std::sort orders books alphabetically");

    // STL sort by price
    std::vector<Book> byPrice = lib.sortBooksByPrice(true);
    TEST_ASSERT(byPrice[0].getPrice() == 40.0 && byPrice[2].getPrice() == 80.0,
                "std::sort orders books by price ascending");

    // Queue reservation test
    lib.reserveBook("A01", "STU_100");
    lib.reserveBook("A01", "STU_200");
    std::string first = lib.processNextReservation("A01");
    TEST_ASSERT(first == "STU_100", "std::queue adheres to FIFO waitlist ordering");
}

void testFileHandlingAndCsv() {
    std::cout << "\n=== 6. Testing C++ File Handling (Streams, CSV, Backup) ===" << std::endl;
    FileManager fm("data", "backups", "logs");

    std::vector<Book> testBooks;
    testBooks.push_back(Book("FT01", "File Test One", "Author A", "ISBN-F1", "Test", 19.99, 2, 2));
    testBooks.push_back(Book("FT02", "File Test Two, with Comma", "Author B", "ISBN-F2", "Test", 29.99, 4, 3));

    std::string testPath = "data/test_books.csv";
    bool expOk = fm.exportBooksToCsv(testPath, testBooks);
    TEST_ASSERT(expOk, "ofstream successfully exported books to CSV");

    std::vector<Book> imported = fm.importBooksFromCsv(testPath);
    TEST_ASSERT(imported.size() == 2, "ifstream successfully imported CSV lines");
    TEST_ASSERT(imported[1].getTitle() == "File Test Two, with Comma", "CSV parser correctly handled quotes and commas");

    std::string backup = fm.createBackup(testPath);
    TEST_ASSERT(!backup.empty(), "Automatic backup generation created timestamped archive file");
}

int main() {
    std::cout << "=========================================================" << std::endl;
    std::cout << "      ANTIGRAVITY LMS C++ CORE ENGINE TEST RUNNER       " << std::endl;
    std::cout << "=========================================================" << std::endl;

    testEncapsulationAndDataHiding();
    testConstructorsAndDestructors();
    testInheritanceAndPolymorphism();
    testOperatorOverloadingAndFriend();
    testStlAndAlgorithms();
    testFileHandlingAndCsv();

    std::cout << "\n=========================================================" << std::endl;
    std::cout << "TEST EXECUTION SUMMARY:" << std::endl;
    std::cout << "Passed: " << g_testsPassed << std::endl;
    std::cout << "Failed: " << g_testsFailed << std::endl;
    std::cout << "=========================================================" << std::endl;

    return g_testsFailed == 0 ? 0 : 1;
}

