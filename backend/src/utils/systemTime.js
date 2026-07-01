const prisma = require('./prisma');

/**
 * SEAPEDIA simulates the passage of time for demo purposes (overdue SLA
 * testing) by storing a day-offset in SystemConfig rather than relying on
 * the real wall clock. Admin can advance it via POST /api/admin/simulate-next-day.
 */
async function getSystemNow() {
  const config = await prisma.systemConfig.upsert({
    where: { id: 'main' },
    update: {},
    create: { id: 'main', simulatedDaysOffset: 0 },
  });
  const now = new Date();
  now.setDate(now.getDate() + config.simulatedDaysOffset);
  return now;
}

async function getSimulatedOffset() {
  const config = await prisma.systemConfig.upsert({
    where: { id: 'main' },
    update: {},
    create: { id: 'main', simulatedDaysOffset: 0 },
  });
  return config.simulatedDaysOffset;
}

async function advanceOneDay() {
  const config = await prisma.systemConfig.upsert({
    where: { id: 'main' },
    update: { simulatedDaysOffset: { increment: 1 } },
    create: { id: 'main', simulatedDaysOffset: 1 },
  });
  return config.simulatedDaysOffset;
}

module.exports = { getSystemNow, getSimulatedOffset, advanceOneDay };
