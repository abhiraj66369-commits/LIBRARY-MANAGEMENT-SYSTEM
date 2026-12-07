#include "../include/User.h"
#include <stdexcept>

// Initialize static member counter
int User::s_totalUsersCreated = 0;

User::User()
    : m_userId(""), m_fullName(""), m_email(""), m_phone("") {
    ++s_totalUsersCreated;
}

User::User(const std::string& userId, const std::string& fullName,
           const std::string& email, const std::string& phone)
    : m_userId(userId), m_fullName(fullName), m_email(email), m_phone(phone) {
    ++s_totalUsersCreated;
}

User::User(const User& other)
    : m_userId(other.m_userId),
      m_fullName(other.m_fullName),
      m_email(other.m_email),
      m_phone(other.m_phone) {
    ++s_totalUsersCreated;
}

User::~User() {
    // Virtual destructor body ensures derived classes deallocate their memory safely
}

User& User::setUserId(const std::string& userId) {
    this->m_userId = userId;
    return *this;
}

User& User::setFullName(const std::string& fullName) {
    if (fullName.empty()) {
        throw std::invalid_argument("User full name cannot be empty.");
    }
    this->m_fullName = fullName;
    return *this;
}

User& User::setEmail(const std::string& email) {
    if (email.empty() || email.find('@') == std::string::npos) {
        throw std::invalid_argument("A valid email address containing '@' is required.");
    }
    this->m_email = email;
    return *this;
}

User& User::setPhone(const std::string& phone) {
    this->m_phone = phone;
    return *this;
}

double User::calculateFine(int daysLate, double ratePerDay) const {
    if (daysLate <= 0) return 0.0;
    return daysLate * ratePerDay;
}

