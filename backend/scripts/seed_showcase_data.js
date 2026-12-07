const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  console.log('=== SEEDING EXACT 5 REAL ISSUED, 5 OVERDUE/FINES, 5 RETURNS + HISTORY ===');

  const users = await prisma.user.findMany();
  const admin = users.find(u => u.role === 'ADMIN') || users[0];
  const librarian = users.find(u => u.role === 'LIBRARIAN') || users[0];

  const books = await prisma.book.findMany({ where: { isArchived: false } });
  const members = await prisma.member.findMany();

  const getBook = (bookId) => books.find(b => b.bookId === bookId);
  const getMember = (memberId) => members.find(m => m.memberId === memberId);

  // Clear existing transactions and fines
  await prisma.finePayment.deleteMany({});
  await prisma.fine.deleteMany({});
  await prisma.issueTransaction.deleteMany({});
  console.log('Cleaned old transactions and fines.');

  const runSeed = Math.floor(1000 + Math.random() * 9000);
  let txnNum = 1;
  let fineNum = 1;

  const now = new Date();

  // Helper date function
  function getDate(monthsAgo, dayOfMonth, hour = 11) {
    return new Date(now.getFullYear(), now.getMonth() - monthsAgo, dayOfMonth, hour, 0, 0);
  }

  // --- 1. HISTORICAL CIRCULATION (Past 5 months: May, Jun, Jul, Aug, Sep) ---
  const historical = [
    { monthsAgo: 5, count: 6 },
    { monthsAgo: 4, count: 8 },
    { monthsAgo: 3, count: 11 },
    { monthsAgo: 2, count: 14 },
    { monthsAgo: 1, count: 18 },
  ];

  for (const h of historical) {
    for (let i = 0; i < h.count; i++) {
      txnNum++;
      const b = books[(i + h.monthsAgo * 2) % books.length];
      const m = members[(i * 3 + h.monthsAgo) % members.length];
      const issueDate = getDate(h.monthsAgo, 2 + (i * 2) % 24, 10);
      const dueDate = new Date(issueDate);
      dueDate.setDate(dueDate.getDate() + 14);

      const isLate = i % 4 === 0;
      const returnDate = new Date(issueDate);
      returnDate.setDate(returnDate.getDate() + (isLate ? 17 : 10));

      const txn = await prisma.issueTransaction.create({
        data: {
          transactionId: `TXN-${runSeed}-${String(txnNum).padStart(4, '0')}`,
          memberId: m.id,
          bookId: b.id,
          issuedById: admin.id,
          returnedById: librarian.id,
          issueDate,
          dueDate,
          returnDate,
          status: 'RETURNED',
          bookCondition: 'GOOD',
          notes: 'Standard semester circulation',
          returnRemarks: isLate ? 'Returned 3 days late, fine paid' : 'Returned on time in good condition',
          createdAt: issueDate,
          updatedAt: returnDate,
        },
      });

      if (isLate) {
        fineNum++;
        const fineAmount = 15;
        const fineRec = await prisma.fine.create({
          data: {
            fineId: `FIN-${runSeed}-${String(fineNum).padStart(4, '0')}`,
            transactionId: txn.id,
            amount: fineAmount,
            paidAmount: fineAmount,
            finePerDay: 5,
            daysLate: 3,
            status: 'PAID',
            createdAt: returnDate,
            updatedAt: returnDate,
          },
        });

        await prisma.finePayment.create({
          data: {
            fineId: fineRec.id,
            amount: fineAmount,
            paymentDate: returnDate,
            receivedBy: librarian.fullName,
            receiptNo: `RCPT-${runSeed}-${String(fineNum).padStart(4, '0')}`,
            notes: 'Fine collected at desk',
            createdAt: returnDate,
          },
        });
      }
    }
  }

  // --- 2. EXACT 5 REAL RETURNED EXAMPLES (Recently Returned) ---
  const returnedExamples = [
    {
      memberId: 'M002', // Priya Singh
      bookId: 'B011',   // The Great Gatsby
      daysAgoIssued: 20,
      daysAgoReturned: 7,
      daysLate: 0,
      notes: 'Literature course reading',
      remarks: 'Returned safely on time in pristine condition',
    },
    {
      memberId: 'M003', // Amit Kumar
      bookId: 'B012',   // Thinking, Fast and Slow
      daysAgoIssued: 18,
      daysAgoReturned: 5,
      daysLate: 0,
      notes: 'Cognitive psychology assignment',
      remarks: 'Returned in good condition',
    },
    {
      memberId: 'M004', // Neha Gupta
      bookId: 'B006',   // Clean Code
      daysAgoIssued: 25,
      daysAgoReturned: 4,
      daysLate: 3,
      notes: 'Software refactoring project',
      remarks: 'Returned 3 days late, fine settled at counter',
    },
    {
      memberId: 'M010', // Abhinash Sinha
      bookId: 'B004',   // Database Management Systems
      daysAgoIssued: 15,
      daysAgoReturned: 2,
      daysLate: 0,
      notes: 'DBMS relational algebra project',
      remarks: 'Returned before due date',
    },
    {
      memberId: 'M005', // Saurabh Verma
      bookId: 'B001',   // The C++ Programming Language
      daysAgoIssued: 26,
      daysAgoReturned: 3,
      daysLate: 5,
      notes: 'OOPs lab practice',
      remarks: 'Returned 5 days late, paid fine in full',
    },
  ];

  for (const ex of returnedExamples) {
    txnNum++;
    const b = getBook(ex.bookId);
    const m = getMember(ex.memberId);

    const issueDate = new Date();
    issueDate.setDate(issueDate.getDate() - ex.daysAgoIssued);
    const dueDate = new Date(issueDate);
    dueDate.setDate(dueDate.getDate() + 14);

    const returnDate = new Date();
    returnDate.setDate(returnDate.getDate() - ex.daysAgoReturned);

    const txn = await prisma.issueTransaction.create({
      data: {
        transactionId: `TXN-${runSeed}-${String(txnNum).padStart(4, '0')}`,
        memberId: m.id,
        bookId: b.id,
        issuedById: admin.id,
        returnedById: librarian.id,
        issueDate,
        dueDate,
        returnDate,
        status: 'RETURNED',
        bookCondition: 'GOOD',
        notes: ex.notes,
        returnRemarks: ex.remarks,
        createdAt: issueDate,
        updatedAt: returnDate,
      },
    });

    if (ex.daysLate > 0) {
      fineNum++;
      const amount = ex.daysLate * 5;
      const f = await prisma.fine.create({
        data: {
          fineId: `FIN-${runSeed}-${String(fineNum).padStart(4, '0')}`,
          transactionId: txn.id,
          amount,
          paidAmount: amount,
          finePerDay: 5,
          daysLate: ex.daysLate,
          status: 'PAID',
          createdAt: returnDate,
          updatedAt: returnDate,
        },
      });

      await prisma.finePayment.create({
        data: {
          fineId: f.id,
          amount,
          paymentDate: returnDate,
          receivedBy: librarian.fullName,
          receiptNo: `RCPT-${runSeed}-${String(fineNum).padStart(4, '0')}`,
          notes: 'Settled by cash',
          createdAt: returnDate,
        },
      });
    }
  }

  // --- 3. EXACT 5 REAL ACTIVE ISSUED BOOKS (Currently Checked Out & Healthy) ---
  const activeIssuedExamples = [
    {
      memberId: 'M001', // Rahul Sharma
      bookId: 'B001',   // The C++ Programming Language
      daysAgoIssued: 4,
      dueInDays: 10,
      notes: 'Semester reference for Advanced C++ Module',
    },
    {
      memberId: 'M002', // Priya Singh
      bookId: 'B002',   // Data Structures and Algorithms
      daysAgoIssued: 6,
      dueInDays: 8,
      notes: 'DSA graph algorithms exam preparation',
    },
    {
      memberId: 'M003', // Amit Kumar
      bookId: 'B004',   // Database Management Systems
      daysAgoIssued: 2,
      dueInDays: 12,
      notes: 'SQL transactions and ACID properties assignment',
    },
    {
      memberId: 'M004', // Neha Gupta
      bookId: 'B003',   // Operating System Concepts
      daysAgoIssued: 1,
      dueInDays: 13,
      notes: 'Process scheduling & memory management research',
    },
    {
      memberId: 'M010', // Abhinash Sinha
      bookId: 'B008',   // Digital Logic Design
      daysAgoIssued: 5,
      dueInDays: 9,
      notes: 'Hardware sequential circuits design project',
    },
  ];

  for (const ex of activeIssuedExamples) {
    txnNum++;
    const b = getBook(ex.bookId);
    const m = getMember(ex.memberId);

    const issueDate = new Date();
    issueDate.setDate(issueDate.getDate() - ex.daysAgoIssued);
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + ex.dueInDays);

    await prisma.issueTransaction.create({
      data: {
        transactionId: `TXN-${runSeed}-${String(txnNum).padStart(4, '0')}`,
        memberId: m.id,
        bookId: b.id,
        issuedById: admin.id,
        issueDate,
        dueDate,
        renewalCount: 0,
        renewalAllowed: true,
        status: 'ACTIVE',
        bookCondition: 'GOOD',
        notes: ex.notes,
        createdAt: issueDate,
        updatedAt: issueDate,
      },
    });
  }

  // --- 4. EXACT 5 REAL OVERDUE BOOKS WITH PENDING FINES ---
  const overdueFineExamples = [
    {
      memberId: 'M005', // Saurabh Verma
      bookId: 'B006',   // Clean Code
      daysAgoIssued: 28,
      daysOverdue: 14,
      fineAmount: 70, // 14 * ₹5
      notes: 'Software refactoring and code smells',
    },
    {
      memberId: 'M006', // Ankit Patel
      bookId: 'B005',   // Computer Networks
      daysAgoIssued: 24,
      daysOverdue: 10,
      fineAmount: 50, // 10 * ₹5
      notes: 'TCP/IP socket programming course',
    },
    {
      memberId: 'M007', // Pooja Kumari
      bookId: 'B007',   // Artificial Intelligence: A Modern Approach
      daysAgoIssued: 21,
      daysOverdue: 7,
      fineAmount: 35, // 7 * ₹5
      notes: 'Heuristic search algorithms paper',
    },
    {
      memberId: 'M008', // Rohit Kumar
      bookId: 'B009',   // Principles of Economics
      daysAgoIssued: 18,
      daysOverdue: 4,
      fineAmount: 20, // 4 * ₹5
      notes: 'Macroeconomics principles reference',
    },
    {
      memberId: 'M001', // Rahul Sharma
      bookId: 'B010',   // A Brief History of Time
      daysAgoIssued: 26,
      daysOverdue: 12,
      fineAmount: 60, // 12 * ₹5
      notes: 'General science reading',
    },
  ];

  for (const ex of overdueFineExamples) {
    txnNum++;
    fineNum++;
    const b = getBook(ex.bookId);
    const m = getMember(ex.memberId);

    const issueDate = new Date();
    issueDate.setDate(issueDate.getDate() - ex.daysAgoIssued);

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() - ex.daysOverdue);

    const txn = await prisma.issueTransaction.create({
      data: {
        transactionId: `TXN-${runSeed}-${String(txnNum).padStart(4, '0')}`,
        memberId: m.id,
        bookId: b.id,
        issuedById: librarian.id,
        issueDate,
        dueDate,
        renewalCount: 0,
        renewalAllowed: false,
        status: 'ACTIVE',
        bookCondition: 'GOOD',
        notes: ex.notes,
        createdAt: issueDate,
        updatedAt: issueDate,
      },
    });

    await prisma.fine.create({
      data: {
        fineId: `FIN-${runSeed}-${String(fineNum).padStart(4, '0')}`,
        transactionId: txn.id,
        amount: ex.fineAmount,
        paidAmount: 0,
        finePerDay: 5,
        daysLate: ex.daysOverdue,
        status: 'PENDING',
        createdAt: dueDate,
        updatedAt: new Date(),
      },
    });
  }

  // --- 5. RECALCULATE BOOK AVAILABLE COPIES ---
  for (const book of books) {
    const activeCount = await prisma.issueTransaction.count({
      where: { bookId: book.id, status: { in: ['ACTIVE', 'OVERDUE'] } },
    });
    const availableCopies = Math.max(0, book.totalCopies - activeCount);
    await prisma.book.update({
      where: { id: book.id },
      data: { availableCopies },
    });
  }

  console.log('=== SEEDING COMPLETED SUCCESSFULLY! ===');
  await prisma.$disconnect();
  process.exit(0);
}

run().catch(err => {
  console.error('Seeding error:', err);
  process.exit(1);
});

