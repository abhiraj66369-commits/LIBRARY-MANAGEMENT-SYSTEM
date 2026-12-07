#include "../include/Student.h"
#include <sstream>
#include <iostream>
#include <stdexcept>

// Initialize static member
int Student::s_totalStudentsEnrolled = 0;

Student::Student()
    : User(),
      m_admissionNumber(""),
      m_rollNumber(""),
      m_fatherName(""),
      m_course("General"),
      m_semester("1"),
      m_academicYear("2026-2027"),
      m_borrowedBooksCount(0) {
    ++s_totalStudentsEnrolled;
}

Student::Student(const std::string& userId, const std::string& fullName,
                 const std::string& email, const std::string& phone,
                 const std::string& admissionNumber, const std::string& rollNumber,
                 const std::string& fatherName, const std::string& course,
                 const std::string& semester, const std::string& academicYear)
    : User(userId, fullName, email, phone),
      m_admissionNumber(admissionNumber),
      m_rollNumber(rollNumber),
      m_fatherName(fatherName),
      m_course(course),
      m_semester(semester),
      m_academicYear(academicYear),
      m_borrowedBooksCount(0) {
    ++s_totalStudentsEnrolled;
}

Student::Student(const Student& other)
    : User(other),
      m_admissionNumber(other.m_admissionNumber),
      m_rollNumber(other.m_rollNumber),
      m_fatherName(other.m_fatherName),
      m_course(other.m_course),
      m_semester(other.m_semester),
      m_academicYear(other.m_academicYear),
      m_borrowedBooksCount(other.m_borrowedBooksCount) {
    ++s_totalStudentsEnrolled;
}

Student::~Student() {
    // Student destructor cleans up student-specific resources
}

Student& Student::setAdmissionNumber(const std::string& admissionNumber) {
    if (admissionNumber.empty()) {
        throw std::invalid_argument("Admission number cannot be empty.");
    }
    this->m_admissionNumber = admissionNumber;
    return *this;
}

Student& Student::setRollNumber(const std::string& rollNumber) {
    this->m_rollNumber = rollNumber;
    return *this;
}

Student& Student::setFatherName(const std::string& fatherName) {
    this->m_fatherName = fatherName;
    return *this;
}

Student& Student::setCourse(const std::string& course) {
    this->m_course = course;
    return *this;
}

Student& Student::setSemester(const std::string& semester) {
    this->m_semester = semester;
    return *this;
}

Student& Student::setAcademicYear(const std::string& academicYear) {
    this->m_academicYear = academicYear;
    return *this;
}

bool Student::recordBorrow() {
    if (m_borrowedBooksCount < getMaxBorrowLimit()) {
        ++m_borrowedBooksCount;
        return true;
    }
    return false;
}

bool Student::recordReturn() {
    if (m_borrowedBooksCount > 0) {
        --m_borrowedBooksCount;
        return true;
    }
    return false;
}

void Student::displayDetails() const {
    std::cout << "[STUDENT] " << m_fullName
              << " | Adm No: " << m_admissionNumber
              << " | Roll: " << m_rollNumber
              << " | Dept: " << m_course
              << " | Sem: " << m_semester
              << " | Borrowed: " << m_borrowedBooksCount << "/" << getMaxBorrowLimit()
              << std::endl;
}

double Student::calculateFine(int daysLate, double ratePerDay) const {
    if (daysLate <= 0) return 0.0;
    // Students receive a 50% concession on library overdue fines
    return (daysLate * ratePerDay) * 0.5;
}

std::string Student::generateSummaryReport() const {
    std::ostringstream ss;
    ss << "Student Academic Report: " << m_fullName << " (" << m_admissionNumber << ")\n"
       << "Department: " << m_course << ", Semester: " << m_semester << ", Year: " << m_academicYear << "\n"
       << "Circulation Quota: " << m_borrowedBooksCount << " of " << getMaxBorrowLimit() << " books issued.";
    return ss.str();
}

std::string Student::toCsv() const {
    std::ostringstream ss;
    ss << "\"" << m_userId << "\","
       << "\"" << m_admissionNumber << "\","
       << "\"" << m_rollNumber << "\","
       << "\"" << m_fullName << "\","
       << "\"" << m_email << "\","
       << "\"" << m_phone << "\","
       << "\"" << m_fatherName << "\","
       << "\"" << m_course << "\","
       << "\"" << m_semester << "\","
       << "\"" << m_academicYear << "\","
       << m_borrowedBooksCount;
    return ss.str();
}

std::string Student::toJson() const {
    std::ostringstream ss;
    ss << "{"
       << "\"userId\":\"" << m_userId << "\","
       << "\"admissionNumber\":\"" << m_admissionNumber << "\","
       << "\"rollNumber\":\"" << m_rollNumber << "\","
       << "\"fullName\":\"" << m_fullName << "\","
       << "\"email\":\"" << m_email << "\","
       << "\"phone\":\"" << m_phone << "\","
       << "\"fatherName\":\"" << m_fatherName << "\","
       << "\"course\":\"" << m_course << "\","
       << "\"semester\":\"" << m_semester << "\","
       << "\"academicYear\":\"" << m_academicYear << "\","
       << "\"borrowedBooksCount\":" << m_borrowedBooksCount << ","
       << "\"role\":\"STUDENT\","
       << "\"maxBorrowLimit\":" << getMaxBorrowLimit() << ","
       << "\"maxBorrowDays\":" << getMaxBorrowDays()
       << "}";
    return ss.str();
}

