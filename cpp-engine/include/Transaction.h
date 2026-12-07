#ifndef LMS_TRANSACTION_H
#define LMS_TRANSACTION_H

#include <string>
#include <iostream>

/**
 * @class Transaction
 * @brief Represents a book issue and return circulation event in the LMS Engine.
 * Demonstrates:
 * - Composition & Association: Links Book and Member records with lifecycle data
 * - Encapsulation: Protects financial fine amount and return date transitions
 * - Operator Overloading: Formatted stream output via operator<<
 * - Serialization to CSV and JSON formats
 */
class Transaction {
private:
    std::string m_transactionId;
    std::string m_bookId;
    std::string m_memberId;
    std::string m_issuedById;
    std::string m_issueDate;
    std::string m_dueDate;
    std::string m_returnDate;
    double m_fineAmount;
    std::string m_status; // "ACTIVE", "RETURNED", "OVERDUE"

public:
    Transaction();
    Transaction(const std::string& txnId, const std::string& bookId,
                const std::string& memberId, const std::string& issuedById,
                const std::string& issueDate, const std::string& dueDate,
                const std::string& returnDate = "", double fineAmount = 0.0,
                const std::string& status = "ACTIVE");

    // Getters
    std::string getTransactionId() const { return m_transactionId; }
    std::string getBookId() const { return m_bookId; }
    std::string getMemberId() const { return m_memberId; }
    std::string getIssuedById() const { return m_issuedById; }
    std::string getIssueDate() const { return m_issueDate; }
    std::string getDueDate() const { return m_dueDate; }
    std::string getReturnDate() const { return m_returnDate; }
    double getFineAmount() const { return m_fineAmount; }
    std::string getStatus() const { return m_status; }

    // Setters & State modifiers
    Transaction& setStatus(const std::string& status);
    Transaction& setFineAmount(double fine);
    void completeReturn(const std::string& returnDate, double assessedFine = 0.0);

    // Serialization
    std::string toCsv() const;
    std::string toJson() const;

    // Operator Overloading
    friend std::ostream& operator<<(std::ostream& os, const Transaction& txn);
};

#endif // LMS_TRANSACTION_H

