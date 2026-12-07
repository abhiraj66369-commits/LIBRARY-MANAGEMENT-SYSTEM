const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedCirculation() {
  console.log('--- Seeding Realistic Circulation & Transaction Data ---');

  // 1. Fetch Users, Books, Members
  const users = await prisma.user.findMany();
  const admin = users.find(u => u.role === 'ADMIN') || users[0];
  const librarian = users.find(u => u.role === 'LIBRARIAN') || users[0];

  const books = await prisma.book.findMany({ where: { isArchived: false } });
  const members = await prisma.member.findMany();

  if (books.length === 0 || members.length === 0) {
    console.error('No books or members found! Cannot seed transactions.');
    return;
  }

  console.log(`Found ${users.length} users, ${books.length} books, ${members.length} members.`);

  // Clean existing transactions if any to have a clean, coherent timeline
  await prisma.finePayment.deleteMany({});
  await prisma.fine.deleteMany({});
  await prisma.issueTransaction.deleteMany({});
  console.log('Cleared existing transactions & fines.');

  let txnCounter = 1;
  let fineCounter = 1;

  const runId = Math.floor(1000 + Math.random() * 9000);

  // Helper date function (months back, days offset)
  const now = new Date();

  function getDate(monthsAgo, dayOfMonth, hour = 11) {
    const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, dayOfMonth, hour, 0, 0);
    return d;
  }

  // 2. Generate Historical Returned Transactions (Past 5 months: May to September)
  const historicalPlan = [
    { monthsAgo: 5, count: 6 },
    { monthsAgo: 4, count: 8 },
    { monthsAgo: 3, count: 11 },
    { monthsAgo: 2, count: 14 },
    { monthsAgo: 1, count: 18 },
  ];

  for (const { monthsAgo, count } of historicalPlan) {
    for (let i = 0; i < count; i++) {
      txnCounter++;
      const book = books[(i + monthsAgo * 3) % books.length];
      const member = members[(i * 2 + monthsAgo) % members.length];
      const issueDay = 2 + (i * 2) % 25;
      const issueDate = getDate(monthsAgo, issueDay, 10 + (i % 6));
      
      const dueDate = new Date(issueDate);
      dueDate.setDate(dueDate.getDate() + 14);

      // Return date is usually before or on due date, occasionally slightly late
      const isLate = i % 4 === 0;
      const daysToReturn = isLate ? 17 : 9 + (i % 5);
      const returnDate = new Date(issueDate);
      returnDate.setDate(returnDate.getDate() + daysToReturn);

      const txnId = `TXN-${runId}-${String(txnCounter).padStart(4, '0')}`;
      const txnRecord = {
        transactionId: txnId,
        memberId: member.id,
        bookId: book.id,
        issuedById: admin.id,
        returnedById: librarian.id,
        issueDate,
        dueDate,
        returnDate,
        renewalCount: i % 4 === 0 ? 1 : 0,
        renewalAllowed: true,
        status: 'RETURNED',
        bookCondition: 'GOOD',
        notes: 'Regular library borrowing',
        returnRemarks: isLate ? 'Returned late, fine settled' : 'Returned in good condition',
        createdAt: issueDate,
        updatedAt: returnDate,
      };

      const createdTxn = await prisma.issueTransaction.create({ data: txnRecord });

      // If returned late, create paid fine
      if (isLate) {
        fineCounter++;
        const daysLate = daysToReturn - 14;
        const finePerDay = 5;
        const fineAmount = daysLate * finePerDay;

        const fineRecord = await prisma.fine.create({
          data: {
            fineId: `FIN-${runId}-${String(fineCounter).padStart(4, '0')}`,
            transactionId: createdTxn.id,
            amount: fineAmount,
            paidAmount: fineAmount,
            finePerDay: finePerDay,
            daysLate: daysLate,
            status: 'PAID',
            createdAt: returnDate,
            updatedAt: returnDate,
          },
        });

        await prisma.finePayment.create({
          data: {
            fineId: fineRecord.id,
            amount: fineAmount,
            paymentDate: returnDate,
            receivedBy: librarian.fullName,
            receiptNo: `RCPT-${runId}-${String(fineCounter).padStart(4, '0')}`,
            notes: 'Fine paid at circulation desk',
            createdAt: returnDate,
          },
        });
      }
    }
  }

  // 3. Current Month (October) Transactions
  // Some already returned earlier this month:
  for (let i = 0; i < 10; i++) {
    txnCounter++;
    const book = books[i % books.length];
    const member = members[i % members.length];
    const issueDate = getDate(0, 1 + i * 2, 9);
    const dueDate = new Date(issueDate);
    dueDate.setDate(dueDate.getDate() + 14);

    const returnDate = new Date(issueDate);
    returnDate.setDate(returnDate.getDate() + 7);

    await prisma.issueTransaction.create({
      data: {
        transactionId: `TXN-${runId}-${String(txnCounter).padStart(4, '0')}`,
        memberId: member.id,
        bookId: book.id,
        issuedById: admin.id,
        returnedById: librarian.id,
        issueDate,
        dueDate,
        returnDate,
        renewalCount: 0,
        renewalAllowed: true,
        status: 'RETURNED',
        bookCondition: 'GOOD',
        notes: 'Monthly loan',
        createdAt: issueDate,
        updatedAt: returnDate,
      },
    });
  }

  // 4. ACTIVE Transactions (Currently Checked Out)
  // A. Healthy Active Loans (Not overdue, due in 7-10 days)
  const activeHealthy = [
    {
      bookIndex: 0, // The C++ Programming Language
      memberIndex: 0, // Rahul Sharma
      daysAgoIssued: 3,
      dueInDays: 11,
      notes: 'Semester reference book',
    },
    {
      bookIndex: 1, // Data Structures and Algorithms
      memberIndex: 1, // Priya Singh
      daysAgoIssued: 5,
      dueInDays: 9,
      notes: 'Preparing for technical interviews',
    },
    {
      bookIndex: 3, // Database Management Systems
      memberIndex: 2, // Amit Kumar
      daysAgoIssued: 2,
      dueInDays: 12,
      notes: 'Lab project work',
    },
  ];

  for (const item of activeHealthy) {
    txnCounter++;
    const book = books[item.bookIndex % books.length];
    const member = members[item.memberIndex % members.length];

    const issueDate = new Date();
    issueDate.setDate(issueDate.getDate() - item.daysAgoIssued);
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + item.dueInDays);

    await prisma.issueTransaction.create({
      data: {
        transactionId: `TXN-${runId}-${String(txnCounter).padStart(4, '0')}`,
        memberId: member.id,
        bookId: book.id,
        issuedById: admin.id,
        issueDate,
        dueDate,
        renewalCount: 0,
        renewalAllowed: true,
        status: 'ACTIVE',
        notes: item.notes,
        createdAt: issueDate,
        updatedAt: issueDate,
      },
    });
  }

  // B. OVERDUE Active Loans (Overdue with pending fines!)
  const overdueActive = [
    {
      bookIndex: 2, // Clean Code
      memberIndex: 3, // Neha Gupta
      daysAgoIssued: 22,
      daysOverdue: 8,
      notes: 'Software engineering assignment',
    },
    {
      bookIndex: 4, // Operating System Concepts
      memberIndex: 4, // Saurabh Verma
      daysAgoIssued: 28,
      daysOverdue: 14,
      notes: 'Midterm exam preparation',
    },
    {
      bookIndex: 5, // Computer Networks
      memberIndex: 5 % members.length, // Member 6
      daysAgoIssued: 19,
      daysOverdue: 5,
      notes: 'Network protocols study',
    },
  ];

  for (const item of overdueActive) {
    txnCounter++;
    fineCounter++;

    const book = books[item.bookIndex % books.length];
    const member = members[item.memberIndex % members.length];

    const issueDate = new Date();
    issueDate.setDate(issueDate.getDate() - item.daysAgoIssued);

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() - item.daysOverdue);

    const createdTxn = await prisma.issueTransaction.create({
      data: {
        transactionId: `TXN-${runId}-${String(txnCounter).padStart(4, '0')}`,
        memberId: member.id,
        bookId: book.id,
        issuedById: librarian.id,
        issueDate,
        dueDate,
        renewalCount: 0,
        renewalAllowed: false,
        status: 'ACTIVE',
        notes: item.notes,
        createdAt: issueDate,
        updatedAt: issueDate,
      },
    });

    const finePerDay = 5;
    const amount = item.daysOverdue * finePerDay;

    await prisma.fine.create({
      data: {
        fineId: `FIN-${runId}-${String(fineCounter).padStart(4, '0')}`,
        transactionId: createdTxn.id,
        amount,
        paidAmount: 0,
        finePerDay,
        daysLate: item.daysOverdue,
        status: 'PENDING',
        createdAt: dueDate,
        updatedAt: new Date(),
      },
    });
  }

  // 5. Update book available copies dynamically based on active issues
  for (const book of books) {
    const activeCopiesCount = await prisma.issueTransaction.count({
      where: {
        bookId: book.id,
        status: { in: ['ACTIVE', 'OVERDUE'] },
      },
    });

    const availableCopies = Math.max(0, book.totalCopies - activeCopiesCount);
    await prisma.book.update({
      where: { id: book.id },
      data: { availableCopies },
    });
  }

  console.log('Successfully seeded circulation transactions, overdue records, and fines!');
  await prisma.$disconnect();
}

seedCirculation().catch(err => {
  console.error('Seeding error:', err);
  process.exit(1);
});
