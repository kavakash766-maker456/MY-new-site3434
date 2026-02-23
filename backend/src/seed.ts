import prisma from './lib/prisma';
import bcrypt from 'bcrypt';

async function main() {
  const password = await bcrypt.hash('password123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@taskearn.test' },
    update: {},
    create: { email: 'admin@taskearn.test', password, name: 'Admin', role: 'ADMIN', emailVerified: true },
  });
  await prisma.wallet.upsert({ where: { userId: admin.id }, update: {}, create: { userId: admin.id, balance: 0, pending: 0 } });

  const employerPass = await bcrypt.hash('employer', 10);
  const employer = await prisma.user.upsert({ where: { email: 'employer@taskearn.test' }, update: {}, create: { email: 'employer@taskearn.test', password: employerPass, name: 'Employer', role: 'EMPLOYER', emailVerified: true } });
  await prisma.wallet.upsert({ where: { userId: employer.id }, update: {}, create: { userId: employer.id, balance: 100000, pending: 0 } });

  const workerPass = await bcrypt.hash('worker', 10);
  const worker = await prisma.user.upsert({ where: { email: 'worker@taskearn.test' }, update: {}, create: { email: 'worker@taskearn.test', password: workerPass, name: 'Worker', role: 'USER', emailVerified: true } });
  await prisma.wallet.upsert({ where: { userId: worker.id }, update: {}, create: { userId: worker.id, balance: 0, pending: 0 } });

  // create sample job
  const job = await prisma.job.create({ data: { title: 'Design a logo', description: 'Create a modern logo', price: 5000, employerId: employer.id, status: 'APPROVED' } });
  console.log('Seed complete');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
