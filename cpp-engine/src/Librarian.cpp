#include "../include/Librarian.h"
#include <sstream>
#include <iostream>

Librarian::Librarian()
    : User(),
      m_employeeId(""),
      m_deskLocation("Circulation Desk A"),
      m_shift("General") {}

Librarian::Librarian(const std::string& userId, const std::string& fullName,
                     const std::string& email, const std::string& phone,
                     const std::string& employeeId, const std::string& deskLocation,
                     const std::string& shift)
    : User(userId, fullName, email, phone),
      m_employeeId(employeeId),
      m_deskLocation(deskLocation),
      m_shift(shift) {}

Librarian::~Librarian() {}

Librarian& Librarian::setEmployeeId(const std::string& empId) {
    this->m_employeeId = empId;
    return *this;
}

Librarian& Librarian::setDeskLocation(const std::string& desk) {
    this->m_deskLocation = desk;
    return *this;
}

Librarian& Librarian::setShift(const std::string& shift) {
    this->m_shift = shift;
    return *this;
}

void Librarian::displayDetails() const {
    std::cout << "[LIBRARIAN] " << m_fullName
              << " | Emp ID: " << m_employeeId
              << " | Desk: " << m_deskLocation
              << " | Shift: " << m_shift
              << std::endl;
}

std::string Librarian::generateSummaryReport() const {
    std::ostringstream ss;
    ss << "Librarian Staff Record: " << m_fullName << " (" << m_employeeId << ")\n"
       << "Station: " << m_deskLocation << ", Shift: " << m_shift;
    return ss.str();
}

std::string Librarian::toCsv() const {
    std::ostringstream ss;
    ss << "\"" << m_userId << "\","
       << "\"" << m_employeeId << "\","
       << "\"" << m_fullName << "\","
       << "\"" << m_email << "\","
       << "\"" << m_phone << "\","
       << "\"" << m_deskLocation << "\","
       << "\"" << m_shift << "\"";
    return ss.str();
}

std::string Librarian::toJson() const {
    std::ostringstream ss;
    ss << "{"
       << "\"userId\":\"" << m_userId << "\","
       << "\"employeeId\":\"" << m_employeeId << "\","
       << "\"fullName\":\"" << m_fullName << "\","
       << "\"email\":\"" << m_email << "\","
       << "\"phone\":\"" << m_phone << "\","
       << "\"deskLocation\":\"" << m_deskLocation << "\","
       << "\"shift\":\"" << m_shift << "\","
       << "\"role\":\"LIBRARIAN\","
       << "\"maxBorrowLimit\":" << getMaxBorrowLimit() << ","
       << "\"maxBorrowDays\":" << getMaxBorrowDays()
       << "}";
    return ss.str();
}

