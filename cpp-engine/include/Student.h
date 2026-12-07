#ifndef LMS_STUDENT_H
#define LMS_STUDENT_H

#include "User.h"
#include <string>
#include <vector>

/**
 * @class Student
 * @brief Represents an admitted college student in the LMS Engine.
 * Demonstrates:
 * - Single Inheritance: Inherits base attributes and behaviors from User
 * - Multiple Inheritance: Inherits from User and the abstract interface IReportable
 * - Function Overriding & Runtime Polymorphism: Overrides getRole(), getMaxBorrowLimit(), etc.
 * - Static Members: Tracks total students enrolled
 * - Encapsulation of academic admission information
 */
class Student : public User, public IReportable {
private:
    std::string m_admissionNumber;
    std::string m_rollNumber;
    std::string m_fatherName;
    std::string m_course;
    std::string m_semester;
    std::string m_academicYear;
    int m_borrowedBooksCount;

    static int s_totalStudentsEnrolled;

public:
    // Constructors & Destructor
    Student();
    Student(const std::string& userId, const std::string& fullName,
            const std::string& email, const std::string& phone,
            const std::string& admissionNumber, const std::string& rollNumber,
            const std::string& fatherName, const std::string& course,
            const std::string& semester, const std::string& academicYear);
    Student(const Student& other);
    virtual ~Student();

    // Getters for Student Admission Fields
    std::string getAdmissionNumber() const { return m_admissionNumber; }
    std::string getRollNumber() const { return m_rollNumber; }
    std::string getFatherName() const { return m_fatherName; }
    std::string getCourse() const { return m_course; }
    std::string getSemester() const { return m_semester; }
    std::string getAcademicYear() const { return m_academicYear; }
    int getBorrowedBooksCount() const { return m_borrowedBooksCount; }

    // Setters
    Student& setAdmissionNumber(const std::string& admissionNumber);
    Student& setRollNumber(const std::string& rollNumber);
    Student& setFatherName(const std::string& fatherName);
    Student& setCourse(const std::string& course);
    Student& setSemester(const std::string& semester);
    Student& setAcademicYear(const std::string& academicYear);

    // Circulation logic
    bool recordBorrow();
    bool recordReturn();

    // ── Overridden Polymorphic Virtual Functions ─────────────────────
    virtual std::string getRole() const override { return "STUDENT"; }
    virtual int getMaxBorrowLimit() const override { return 3; }
    virtual int getMaxBorrowDays() const override { return 14; }
    virtual void displayDetails() const override;
    virtual std::string toJson() const override;
    virtual std::string toCsv() const override;

    // Student fine override (grace discount: 50% discount for students)
    virtual double calculateFine(int daysLate, double ratePerDay) const override;

    // Multiple inheritance interface implementation
    virtual std::string generateSummaryReport() const override;

    // Static member functions
    static int getTotalStudentsEnrolled() { return s_totalStudentsEnrolled; }
    static void resetStudentCounter() { s_totalStudentsEnrolled = 0; }
};

#endif // LMS_STUDENT_H

