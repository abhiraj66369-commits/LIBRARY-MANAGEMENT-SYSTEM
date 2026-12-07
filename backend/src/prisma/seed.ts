import { PrismaClient, Role, MemberType, MemberStatus, MembershipType, Language } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // ─── Library Settings ─────────────────────────────────────────────────────
  const existingSettings = await prisma.librarySettings.findFirst();
  if (!existingSettings) {
    await prisma.librarySettings.create({
      data: {
        libraryName: 'City Public Library',
        address: '123 Knowledge Street, Learning City - 400001',
        phone: '+91 98765 43210',
        email: 'library@citylibrary.org',
        website: 'https://citylibrary.org',
        openingTime: '09:00',
        closingTime: '18:00',
        workingDays: 'Mon-Sat',
        defaultLoanDays: 14,
        maxBooksPerMember: 3,
        finePerDay: 5.00,
        maxRenewalCount: 2,
        renewalDays: 7,
        gracePeriodDays: 0,
      },
    });
    console.log('✅ Library settings created');
  }

  // ─── Admin User ───────────────────────────────────────────────────────────
  const adminEmail = 'admin@library.com';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existingAdmin) {
    const adminHash = await argon2.hash('Admin@123');
    await prisma.user.create({
      data: {
        username: 'admin',
        email: adminEmail,
        passwordHash: adminHash,
        fullName: 'System Administrator',
        role: Role.ADMIN,
        phone: '+91 98765 43210',
      },
    });
    console.log('✅ Admin user created: admin / Admin@123');
  }

  // Librarian user
  const librarianEmail = 'librarian@library.com';
  const existingLib = await prisma.user.findUnique({ where: { email: librarianEmail } });
  if (!existingLib) {
    const libHash = await argon2.hash('Lib@123456');
    await prisma.user.create({
      data: {
        username: 'librarian',
        email: librarianEmail,
        passwordHash: libHash,
        fullName: 'Jane Smith',
        role: Role.LIBRARIAN,
        phone: '+91 87654 32109',
      },
    });
    console.log('✅ Librarian user created: librarian / Lib@123456');
  }

  // ─── Categories ───────────────────────────────────────────────────────────
  const categoryData = [
    { name: 'Programming', color: '#6366f1' },
    { name: 'Science', color: '#22c55e' },
    { name: 'Management', color: '#f97316' },
    { name: 'Literature', color: '#a855f7' },
    { name: 'Mathematics', color: '#3b82f6' },
    { name: 'History', color: '#eab308' },
    { name: 'Physics', color: '#14b8a6' },
    { name: 'Computer Science', color: '#ef4444' },
    { name: 'Economics', color: '#f59e0b' },
    { name: 'Philosophy', color: '#8b5cf6' },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryData) {
    const existing = await prisma.category.findUnique({ where: { name: cat.name } });
    if (existing) {
      categories[cat.name] = existing.id;
    } else {
      const created = await prisma.category.create({ data: cat });
      categories[cat.name] = created.id;
    }
  }
  console.log('✅ Categories seeded');

  // ─── Books ────────────────────────────────────────────────────────────────
  const bookData = [
    { bookId: 'B001', title: 'The C++ Programming Language', author: 'Bjarne Stroustrup', category: 'Programming', isbn: '978-0321563842', publisher: 'Addison-Wesley', edition: '4th', publicationYear: 2013, totalCopies: 5, rackNumber: 'A-01', price: 850 },
    { bookId: 'B002', title: 'Data Structures and Algorithms', author: 'Thomas H. Cormen', category: 'Programming', isbn: '978-0262033848', publisher: 'MIT Press', edition: '3rd', publicationYear: 2009, totalCopies: 4, rackNumber: 'A-02', price: 920 },
    { bookId: 'B003', title: 'Operating System Concepts', author: 'Abraham Silberschatz', category: 'Computer Science', isbn: '978-1119800361', publisher: 'Wiley', edition: '10th', publicationYear: 2018, totalCopies: 3, rackNumber: 'A-03', price: 780 },
    { bookId: 'B004', title: 'Database Management Systems', author: 'Ramakrishnan & Gehrke', category: 'Computer Science', isbn: '978-0072465631', publisher: 'McGraw-Hill', edition: '3rd', publicationYear: 2002, totalCopies: 4, rackNumber: 'A-04', price: 699 },
    { bookId: 'B005', title: 'Computer Networks', author: 'Andrew S. Tanenbaum', category: 'Computer Science', isbn: '978-0132126953', publisher: 'Pearson', edition: '5th', publicationYear: 2010, totalCopies: 3, rackNumber: 'A-05', price: 850 },
    { bookId: 'B006', title: 'Clean Code', author: 'Robert C. Martin', category: 'Programming', isbn: '978-0132350884', publisher: 'Prentice Hall', edition: '1st', publicationYear: 2008, totalCopies: 5, rackNumber: 'B-01', price: 650 },
    { bookId: 'B007', title: 'Artificial Intelligence: A Modern Approach', author: 'Stuart Russell', category: 'Computer Science', isbn: '978-0134610993', publisher: 'Pearson', edition: '4th', publicationYear: 2020, totalCopies: 3, rackNumber: 'B-02', price: 980 },
    { bookId: 'B008', title: 'Digital Logic Design', author: 'Morris Mano', category: 'Computer Science', isbn: '978-0131989603', publisher: 'Pearson', edition: '5th', publicationYear: 2012, totalCopies: 4, rackNumber: 'B-03', price: 720 },
    { bookId: 'B009', title: 'Principles of Economics', author: 'N. Gregory Mankiw', category: 'Economics', isbn: '978-1305585126', publisher: 'Cengage', edition: '8th', publicationYear: 2018, totalCopies: 3, rackNumber: 'C-01', price: 880 },
    { bookId: 'B010', title: 'A Brief History of Time', author: 'Stephen Hawking', category: 'Science', isbn: '978-0553380163', publisher: 'Bantam Books', edition: '10th', publicationYear: 1998, totalCopies: 5, rackNumber: 'D-01', price: 350 },
    { bookId: 'B011', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Literature', isbn: '978-0743273565', publisher: 'Scribner', edition: '1st', publicationYear: 1925, totalCopies: 4, rackNumber: 'E-01', price: 250 },
    { bookId: 'B012', title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', category: 'Management', isbn: '978-0374533557', publisher: 'Farrar, Straus and Giroux', edition: '1st', publicationYear: 2011, totalCopies: 3, rackNumber: 'F-01', price: 450 },
  ];

  for (const book of bookData) {
    const existing = await prisma.book.findUnique({ where: { isbn: book.isbn } });
    if (!existing) {
      await prisma.book.create({
        data: {
          bookId: book.bookId,
          title: book.title,
          author: book.author,
          categoryId: categories[book.category],
          isbn: book.isbn,
          publisher: book.publisher,
          edition: book.edition,
          publicationYear: book.publicationYear,
          language: Language.ENGLISH,
          totalCopies: book.totalCopies,
          availableCopies: book.totalCopies,
          rackNumber: book.rackNumber,
          price: book.price,
        },
      });
    }
  }
  console.log('✅ Books seeded');

  // ─── Members ──────────────────────────────────────────────────────────────
  const memberData = [
    { memberId: 'M001', fullName: 'Rahul Sharma', email: 'rahul@gmail.com', phone: '9876543210', memberType: MemberType.STUDENT },
    { memberId: 'M002', fullName: 'Priya Singh', email: 'priya@gmail.com', phone: '8765432109', memberType: MemberType.STUDENT },
    { memberId: 'M003', fullName: 'Amit Kumar', email: 'amit@gmail.com', phone: '7654321098', memberType: MemberType.STUDENT },
    { memberId: 'M004', fullName: 'Neha Gupta', email: 'neha@gmail.com', phone: '6543210987', memberType: MemberType.FACULTY },
    { memberId: 'M005', fullName: 'Saurabh Verma', email: 'saurabh@gmail.com', phone: '5432109876', memberType: MemberType.STAFF },
    { memberId: 'M006', fullName: 'Ankit Patel', email: 'ankit@gmail.com', phone: '4321098765', memberType: MemberType.STUDENT },
    { memberId: 'M007', fullName: 'Pooja Kumari', email: 'pooja@gmail.com', phone: '3210987654', memberType: MemberType.STUDENT },
    { memberId: 'M008', fullName: 'Rohit Kumar', email: 'rohit@gmail.com', phone: '2109876543', memberType: MemberType.STAFF },
  ];

  const endDate = new Date();
  endDate.setFullYear(endDate.getFullYear() + 1);

  for (const member of memberData) {
    const existing = await prisma.member.findUnique({ where: { memberId: member.memberId } });
    if (!existing) {
      await prisma.member.create({
        data: {
          memberId: member.memberId,
          fullName: member.fullName,
          email: member.email,
          phone: member.phone,
          memberType: member.memberType,
          membershipType: MembershipType.ANNUAL,
          membershipDate: new Date(),
          membershipEnd: endDate,
          status: MemberStatus.ACTIVE,
        },
      });
    }
  }
  console.log('✅ Members seeded');

  console.log('\n🎉 Seed complete!');
  console.log('\n📋 Development credentials:');
  console.log('   Admin    → username: admin     | password: Admin@123');
  console.log('   Librarian → username: librarian | password: Lib@123456');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
