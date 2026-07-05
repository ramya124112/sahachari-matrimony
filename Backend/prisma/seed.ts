import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const roles = [
    { name: 'admin', description: 'Administrator with full access' },
    { name: 'moderator', description: 'Moderator for reports and content' },
    { name: 'user', description: 'Standard matrimonial user' },
  ];

  for (const role of roles) {
    await prisma.role.upsert({ where: { name: role.name }, update: {}, create: role });
  }

  const permissions = [
    'admin.dashboard', 'admin.users.read', 'admin.users.write', 'admin.users.update',
    'admin.profiles.verify', 'admin.reports.read', 'admin.reports.write',
    'admin.kyc.read', 'admin.kyc.write', 'admin.revenue.read',
    'profile.read', 'profile.write'
  ];

  for (const name of permissions) {
    await prisma.permission.upsert({ where: { name }, update: {}, create: { name, description: name } });
  }

  const adminRole = await prisma.role.findUnique({ where: { name: 'admin' } });
  const moderatorRole = await prisma.role.findUnique({ where: { name: 'moderator' } });

  for (const name of permissions) {
    const permission = await prisma.permission.findUnique({ where: { name } });
    if (!permission) continue;

    if (adminRole && name.startsWith('admin.')) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: adminRole.id, permissionId: permission.id } },
        update: {},
        create: { roleId: adminRole.id, permissionId: permission.id }
      });
    }
    if (moderatorRole && (name === 'admin.reports.read' || name === 'admin.kyc.read')) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: moderatorRole.id, permissionId: permission.id } },
        update: {},
        create: { roleId: moderatorRole.id, permissionId: permission.id }
      });
    }
  }

  const plans = [
    { name: 'Monthly Basic', interval: 'month', price: 299, features: ['chat'], active: true },
    { name: 'Yearly Premium', interval: 'year', price: 2999, features: ['chat', 'advancedSearch', 'verifiedBadge'], active: true },
  ];

  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({ where: { name: plan.name }, update: {}, create: plan });
  }

  const templates = [
    { type: 'verification_email', subject: 'Verify your email', bodyTemplate: 'Click link to verify: {{link}}', channels: ['email'] },
    { type: 'new_interest', subject: 'You have a new interest', bodyTemplate: '{{senderName}} is interested in your profile.', channels: ['email', 'push'] },
    { type: 'new_message', subject: 'New message', bodyTemplate: 'You have a new message from {{senderName}}.', channels: ['email', 'push'] },
  ];

  for (const tpl of templates) {
    await prisma.notificationTemplate.upsert({ where: { type: tpl.type }, update: {}, create: tpl });
  }

  await prisma.appSetting.upsert({ where: { key: 'maintenance_mode' }, update: {}, create: { key: 'maintenance_mode', value: 'false', isSecret: false } });

  console.log('Database seeded successfully');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
