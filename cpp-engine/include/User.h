#ifndef LMS_USER_H
#define LMS_USER_H

#include <string>
#include <iostream>

/**
 * @interface IReportable
 * @brief Abstract interface demonstrating pure virtual interface specification.
 * Used in Multiple Inheritance alongside the User base class.
 */
class IReportable {
public:
    virtual ~IReportable() {}
    virtual std::string generateSummaryReport() const = 0;
};

/**
 * @class User
 * @brief Abstract Base Class representing any library patron or staff member.
 * Demonstrates:
 * - Abstraction & Abstract Base Class (contains pure virtual functions)
 * - Virtual Destructor (guarantees proper derived class cleanup through base pointer)
 * - Runtime Polymorphism (dynamic dispatch for getRole, getMaxBorrowLimit, etc.)
 * - Protected Inheritance members for derived classes
 * - Static counters for tracking total User objects created
 * - Encapsulation and Data Hiding
 */
class User {
protected:
    std::string m_userId;
    std::string m_fullName;
    std::string m_email;
    std::string m_phone;

    static int s_totalUsersCreated;

public:
    // Constructors & Virtual Destructor
    User();
    User(const std::string& userId, const std::string& fullName,
         const std::string& email, const std::string& phone);
    User(const User& other);
    virtual ~User(); // Virtual destructor ensures polymorphic deletion

    // Getters
    std::string getUserId() const { return m_userId; }
    std::string getFullName() const { return m_fullName; }
    std::string getEmail() const { return m_email; }
    std::string getPhone() const { return m_phone; }

    // Setters
    User& setUserId(const std::string& userId);
    User& setFullName(const std::string& fullName);
    User& setEmail(const std::string& email);
    User& setPhone(const std::string& phone);

    // ── Pure Virtual Functions (Abstract Class Contract) ─────────────
    virtual std::string getRole() const = 0;
    virtual int getMaxBorrowLimit() const = 0;
    virtual int getMaxBorrowDays() const = 0;
    virtual void displayDetails() const = 0;
    virtual std::string toJson() const = 0;
    virtual std::string toCsv() const = 0;

    // ── Virtual Function with Default Implementation ─────────────────
    virtual double calculateFine(int daysLate, double ratePerDay) const;

    // Static member function
    static int getTotalUsersCreated() { return s_totalUsersCreated; }
    static void resetUserCounter() { s_totalUsersCreated = 0; }
};

#endif // LMS_USER_H

