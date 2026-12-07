#include "../include/Transaction.h"
#include <sstream>
#include <iomanip>

Transaction::Transaction()
    : m_transactionId(""),
      m_bookId(""),
      m_memberId(""),
      m_issuedById(""),
      m_issueDate(""),
      m_dueDate(""),
      m_returnDate(""),
      m_fineAmount(0.0),
      m_status("ACTIVE") {}

Transaction::Transaction(const std::string& txnId, const std::string& bookId,
                         const std::string& memberId, const std::string& issuedById,
                         const std::string& issueDate, const std::string& dueDate,
                         const std::string& returnDate, double fineAmount,
                         const std::string& status)
    : m_transactionId(txnId),
      m_bookId(bookId),
      m_memberId(memberId),
      m_issuedById(issuedById),
      m_issueDate(issueDate),
      m_dueDate(dueDate),
      m_returnDate(returnDate),
      m_fineAmount(fineAmount >= 0.0 ? fineAmount : 0.0),
      m_status(status) {}

Transaction& Transaction::setStatus(const std::string& status) {
    this->m_status = status;
    return *this;
}

Transaction& Transaction::setFineAmount(double fine) {
    this->m_fineAmount = fine >= 0.0 ? fine : 0.0;
    return *this;
}

void Transaction::completeReturn(const std::string& returnDate, double assessedFine) {
    this->m_returnDate = returnDate;
    this->m_fineAmount = assessedFine >= 0.0 ? assessedFine : 0.0;
    this->m_status = "RETURNED";
}

std::string Transaction::toCsv() const {
    std::ostringstream ss;
    ss << "\"" << m_transactionId << "\","
       << "\"" << m_bookId << "\","
       << "\"" << m_memberId << "\","
       << "\"" << m_issuedById << "\","
       << "\"" << m_issueDate << "\","
       << "\"" << m_dueDate << "\","
       << "\"" << m_returnDate << "\","
       << std::fixed << std::setprecision(2) << m_fineAmount << ","
       << "\"" << m_status << "\"";
    return ss.str();
}

std::string Transaction::toJson() const {
    std::ostringstream ss;
    ss << "{"
       << "\"transactionId\":\"" << m_transactionId << "\","
       << "\"bookId\":\"" << m_bookId << "\","
       << "\"memberId\":\"" << m_memberId << "\","
       << "\"issuedById\":\"" << m_issuedById << "\","
       << "\"issueDate\":\"" << m_issueDate << "\","
       << "\"dueDate\":\"" << m_dueDate << "\","
       << "\"returnDate\":\"" << m_returnDate << "\","
       << "\"fineAmount\":" << std::fixed << std::setprecision(2) << m_fineAmount << ","
       << "\"status\":\"" << m_status << "\""
       << "}";
    return ss.str();
}

std::ostream& operator<<(std::ostream& os, const Transaction& txn) {
    os << "[TXN " << txn.m_transactionId << "] Book: " << txn.m_bookId
       << " | Member: " << txn.m_memberId
       << " | Issued: " << txn.m_issueDate
       << " | Due: " << txn.m_dueDate
       << " | Status: " << txn.m_status;
    if (txn.m_fineAmount > 0.0) {
        os << " | Fine: $" << txn.m_fineAmount;
    }
    return os;
}

