#ifndef LMS_LIBRARIAN_H
#define LMS_LIBRARIAN_H

#include "User.h"
#include "Book.h"
#include <string>

// Forward declaration
class Student;

/**
 * @class Librarian
 * @brief Represents a professional staff member managing library circulation.
 * Demonstrates:
 * - Hierarchical Inheritance: User -> Student, User -> Librarian
 * - Polymorphism: Overrides getRole(), calculateFine() (staff fine exemption)
 * - Collaboration between classes (Librarian issues Book to Student)
 */
class Librarian : public User, public IReportable {
private:
    std::string m_employeeId;
    std::string m_deskLocation;
    std::string m_shift;

public:
    // Constructors & Destructor
    Librarian();
    Librarian(const std::string& userId, const std::string& fullName,
              const std::string& email, const std::string& phone,
              const std::string& employeeId, const std::string& deskLocation,
              const std::string& shift);
    virtual ~Librarian();

    // Getters
    std::string getEmployeeId() const { return m_employeeId; }
    std::string getDeskLocation() const { return m_deskLocation; }
    std::string getShift() const { return m_shift; }

    // Setters
    Librarian& setEmployeeId(const std::string& empId);
    Librarian& setDeskLocation(const std::string& desk);
    Librarian& setShift(const std::string& shift);

    // ── Overridden Polymorphic Virtual Functions ─────────────────────
    virtual std::string getRole() const override { return "LIBRARIAN"; }
    virtual int getMaxBorrowLimit() const override { return 10; }
    virtual int getMaxBorrowDays() const override { return 60; }
    virtual void displayDetails() const override;
    virtual std::string toJson() const override;
    virtual std::string toCsv() const override;

    // Staff exemption: no fines for librarians
    virtual double calculateFine(int daysLate, double ratePerDay) const override {
        (void)daysLate; (void)ratePerDay;
        return 0.0;
    }

    virtual std::string generateSummaryReport() const override;
};

#endif // LMS_LIBRARIAN_H

