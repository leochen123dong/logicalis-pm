// =============================================================================
// Logicalis PM — seed data
// -----------------------------------------------------------------------------
// Idempotent: re-running the seed will not duplicate rows. The strategy is
// `upsert` keyed on the natural identifiers (tenant slug, user email, role
// code, customer slug, etc.).
//
// Tenant-scoped writes are wrapped in `runWithTenant` so the seed exercises
// the same RLS context as the API. Note: we briefly write the tenant row
// itself OUTSIDE of the runWithTenant wrapper because that table has no
// RLS policy and is the lookup we need to know the tenant id from.
// =============================================================================

import bcrypt from 'bcryptjs';
import {
  prisma,
  runWithTenant,
  SEED_ROLE_CODES,
  STANDARD_PHASE_TEMPLATE_CODES,
  DEFAULT_SLA_MINUTES,
} from '../src/index.js';

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

const SEED_TENANT_SLUG = 'logicalis-cn';
const DEMO_PASSWORD = 'Demo@123';

const SEED_USERS = [
  { email: 'alice@logicalis.demo', name: 'Alice (销售)', roleCode: 'sales', locale: 'zh-CN' },
  { email: 'bob@logicalis.demo', name: 'Bob (售前)', roleCode: 'pre_sales', locale: 'zh-CN' },
  {
    email: 'carol@logicalis.demo',
    name: 'Carol (PM)',
    roleCode: 'pm',
    locale: 'zh-CN',
  },
  {
    email: 'dave@logicalis.demo',
    name: 'Dave (实施)',
    roleCode: 'implementer',
    locale: 'zh-CN',
  },
  {
    email: 'erin@logicalis.demo',
    name: 'Erin (售后)',
    roleCode: 'after_sales',
    locale: 'zh-CN',
  },
  {
    email: 'cust@acme.demo',
    name: 'Cust (客户)',
    roleCode: 'customer',
    locale: 'zh-CN',
  },
] as const;

const ROLE_DEFINITIONS: Record<
  (typeof SEED_ROLE_CODES)[number],
  { nameZh: string; nameEn: string; description: string }
> = {
  tenant_admin: {
    nameZh: '租户管理员',
    nameEn: 'Tenant Admin',
    description: '平台超级管理员，拥有所有租户范围权限',
  },
  sales: {
    nameZh: '销售',
    nameEn: 'Sales',
    description: '负责商机、客户与报价',
  },
  pre_sales: {
    nameZh: '售前',
    nameEn: 'Pre-Sales',
    description: '方案设计、技术应答、报价支撑',
  },
  solution_architect: {
    nameZh: '解决方案架构师',
    nameEn: 'Solution Architect',
    description: '复杂方案设计与技术评审',
  },
  pm: {
    nameZh: '项目经理',
    nameEn: 'Project Manager',
    description: '项目计划、里程碑、风险、变更',
  },
  implementer: {
    nameZh: '实施工程师',
    nameEn: 'Implementer',
    description: '设备部署、调测、文档交付',
  },
  after_sales: {
    nameZh: '售后工程师',
    nameEn: 'After-Sales',
    description: '工单处理、SLA、客户满意度',
  },
  auditor: {
    nameZh: '审计员',
    nameEn: 'Auditor',
    description: '只读审计，查看全部日志',
  },
  customer: {
    nameZh: '客户',
    nameEn: 'Customer',
    description: '外部客户门户用户',
  },
};

const PHASE_NAMES: Record<(typeof STANDARD_PHASE_TEMPLATE_CODES)[number], string> = {
  kickoff: '项目启动',
  design: '方案设计',
  procurement: '采购到货',
  implementation: '实施部署',
  testing: '测试验收',
  handover: '移交运维',
};

// -----------------------------------------------------------------------------
// Seed entrypoint
// -----------------------------------------------------------------------------

async function main() {
  console.log('Seeding Logicalis PM demo data...');

  // 1. Tenant (written outside of runWithTenant — this row is the lookup the
  //    RLS context depends on).
  const tenant = await prisma.tenant.upsert({
    where: { slug: SEED_TENANT_SLUG },
    update: { name: 'Logicalis 中国' },
    create: {
      slug: SEED_TENANT_SLUG,
      name: 'Logicalis 中国',
      plan: 'enterprise',
    },
  });
  console.log(`  tenant: ${tenant.slug} (${tenant.id})`);

  await runWithTenant(tenant.id, async () => {
    // 2. Roles
    const roles = new Map<string, { id: string }>();
    for (const code of SEED_ROLE_CODES) {
      const def = ROLE_DEFINITIONS[code];
      const role = await prisma.role.upsert({
        where: { tenantId_code: { tenantId: tenant.id, code } },
        update: { nameZh: def.nameZh, nameEn: def.nameEn, isSystem: true },
        create: {
          tenantId: tenant.id,
          code,
          nameZh: def.nameZh,
          nameEn: def.nameEn,
          scope: code === 'customer' ? 'global' : 'global',
          isSystem: true,
        },
      });
      roles.set(code, { id: role.id });
    }
    console.log(`  roles:   ${roles.size}`);

    // 3. Users + their role bindings
    const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);
    const userByEmail = new Map<string, string>();
    for (const u of SEED_USERS) {
      const user = await prisma.user.upsert({
        where: { id: `00000000-0000-0000-0000-${u.email.replace(/[^a-f0-9]/g, '').padEnd(12, '0').slice(0, 12)}` },
        update: {
          name: u.name,
          status: 'active',
          hashedPassword,
        },
        create: {
          // Deterministic id so re-running the seed is idempotent.
          id: `00000000-0000-0000-0000-${u.email.replace(/[^a-f0-9]/g, '').padEnd(12, '0').slice(0, 12)}`,
          tenantId: tenant.id,
          email: u.email,
          name: u.name,
          status: 'active',
          locale: u.locale,
          hashedPassword,
        },
      });
      userByEmail.set(u.email, user.id);

      const role = roles.get(u.roleCode);
      if (!role) throw new Error(`Missing role ${u.roleCode}`);
      // Compound unique includes nullable projectId — Prisma treats NULL as
      // distinct, so the upsert where clause can't match. Use find-or-create
      // via raw query instead.
      const existing = await prisma.userRole.findFirst({
        where: { userId: user.id, roleId: role.id, projectId: null },
      });
      if (!existing) {
        await prisma.userRole.create({
          data: { userId: user.id, roleId: role.id, projectId: null },
        });
      }
    }
    console.log(`  users:   ${userByEmail.size}`);

    // 4. Customer + contact
    const customer = await prisma.customer.upsert({
      where: { tenantId_slug: { tenantId: tenant.id, slug: 'acme-corp' } },
      update: { name: 'ACME Corp' },
      create: {
        tenantId: tenant.id,
        slug: 'acme-corp',
        name: 'ACME Corp',
        industry: 'manufacturing',
        size: 'enterprise',
        region: 'cn-east',
        ownerUserId: userByEmail.get('alice@logicalis.demo'),
        attributes: { tier: 'strategic', source: 'inbound' },
      },
    });
    const alice = userByEmail.get('alice@logicalis.demo');
    if (!alice) throw new Error('alice user not seeded');

    const custUser = userByEmail.get('cust@acme.demo');
    if (!custUser) throw new Error('cust user not seeded');

    await prisma.contact.upsert({
      where: { id: '00000000-0000-0000-0000-000000000c01' },
      update: { name: '陈经理', isPrimary: true },
      create: {
        id: '00000000-0000-0000-0000-000000000c01',
        tenantId: tenant.id,
        customerId: customer.id,
        name: '陈经理',
        role: 'IT 总监',
        phone: '+86-21-5555-0001',
        email: 'cust@acme.demo',
        isPrimary: true,
      },
    });
    console.log(`  customer: ${customer.name}`);

    // 5. Default SLA policy
    const slaPolicy = await prisma.slaPolicy.upsert({
      where: { id: '00000000-0000-0000-0000-000000000001' },
      update: {
        severityResponseMinutes: DEFAULT_SLA_MINUTES as unknown as object,
        severityResolutionMinutes: DEFAULT_SLA_MINUTES as unknown as object,
        businessHours: {
          timezone: 'Asia/Shanghai',
          weekdays: [1, 2, 3, 4, 5],
          start: '09:00',
          end: '18:00',
        },
        isDefault: true,
      },
      create: {
        id: '00000000-0000-0000-0000-000000000001',
        tenantId: tenant.id,
        name: '标准 SLA',
        severityResponseMinutes: DEFAULT_SLA_MINUTES as unknown as object,
        severityResolutionMinutes: DEFAULT_SLA_MINUTES as unknown as object,
        businessHours: {
          timezone: 'Asia/Shanghai',
          weekdays: [1, 2, 3, 4, 5],
          start: '09:00',
          end: '18:00',
        },
        isDefault: true,
      },
    });
    console.log(`  sla policy: ${slaPolicy.name}`);

    // 6. Sample project: "ACME 网络改造"
    const carol = userByEmail.get('carol@logicalis.demo');
    if (!carol) throw new Error('carol user not seeded');

    const project = await prisma.project.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: 'ACME-NET-2026' } },
      update: { name: 'ACME 网络改造' },
      create: {
        tenantId: tenant.id,
        customerId: customer.id,
        code: 'ACME-NET-2026',
        name: 'ACME 网络改造',
        pmUserId: carol,
        status: 'implementing',
        health: 'on_track',
        plannedStart: new Date('2026-05-01'),
        plannedEnd: new Date('2026-09-30'),
        actualStart: new Date('2026-05-06'),
        budgetCents: 3_800_000_00n, // 380万
        currency: 'CNY',
      },
    });
    console.log(`  project: ${project.code} — ${project.name}`);

    // 7. Project phases (one per template code)
    for (let i = 0; i < STANDARD_PHASE_TEMPLATE_CODES.length; i++) {
      const code = STANDARD_PHASE_TEMPLATE_CODES[i];
      const name = PHASE_NAMES[code];
      await prisma.phase.upsert({
        where: { projectId_name: { projectId: project.id, name } },
        update: { order: i, templateCode: code },
        create: {
          projectId: project.id,
          templateCode: code,
          name,
          order: i,
          plannedStart: new Date(2026, 4 + Math.floor(i / 2), 1),
          plannedEnd: new Date(2026, 4 + Math.floor(i / 2) + 1, 0),
          status: i < 2 ? 'completed' : i === 2 ? 'in_progress' : 'pending',
        },
      });
    }

    // 8. Project members (PM, implementer, sales)
    const dave = userByEmail.get('dave@logicalis.demo');
    const erin = userByEmail.get('erin@logicalis.demo');
    if (dave) {
      await prisma.projectMember.upsert({
        where: {
          projectId_userId_roleCode: {
            projectId: project.id,
            userId: dave,
            roleCode: 'implementer',
          },
        },
        update: {},
        create: { projectId: project.id, userId: dave, roleCode: 'implementer', allocationPct: 80 },
      });
    }
    if (erin) {
      await prisma.projectMember.upsert({
        where: {
          projectId_userId_roleCode: {
            projectId: project.id,
            userId: erin,
            roleCode: 'after_sales',
          },
        },
        update: {},
        create: { projectId: project.id, userId: erin, roleCode: 'after_sales', allocationPct: 30 },
      });
    }
    await prisma.projectMember.upsert({
      where: {
        projectId_userId_roleCode: {
          projectId: project.id,
          userId: carol,
          roleCode: 'pm',
        },
      },
      update: {},
      create: { projectId: project.id, userId: carol, roleCode: 'pm', allocationPct: 100 },
    });

    // 9. Two demo tickets so the SLA / after-sales screens have content.
    await prisma.ticket.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: 'T-2026-0001' } },
      update: {},
      create: {
        tenantId: tenant.id,
        customerId: customer.id,
        code: 'T-2026-0001',
        subject: '总部核心交换机端口异常',
        descriptionMd: '客户反馈 7 号机房核心交换机 1/3 号端口频繁 down/up。',
        severity: 'P2',
        status: 'in_progress',
        source: 'email',
        createdByUserId: custUser,
        assignedToUserId: erin ?? null,
        slaPolicyId: slaPolicy.id,
      },
    });
    await prisma.ticket.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: 'T-2026-0002' } },
      update: {},
      create: {
        tenantId: tenant.id,
        customerId: customer.id,
        code: 'T-2026-0002',
        subject: 'VPN 隧道间歇性中断',
        descriptionMd: '上海办公室到总部的 VPN 隧道每 30 分钟中断 10 秒。',
        severity: 'P3',
        status: 'new',
        source: 'portal',
        createdByUserId: custUser,
        slaPolicyId: slaPolicy.id,
      },
    });

    // 10. Solution Library demo templates (Phase 2)
    const daveId = dave; // implementer — used as createdBy
    await seedSolutionTemplate(
      tenant.id,
      daveId,
      'Cisco SD-WAN 中型企业模板',
      'Network',
      '面向 200–1000 用户中型企业的 Cisco SD-WAN 一站式方案，含总部核心、区域分支与云接入。',
      {
        summary: 'Cisco Viptela SD-WAN 双 Hub 双边缘，VManage 集中管理',
        components: [
          { name: 'vManage 控制器', vendor: 'Cisco', model: 'vManage', quantity: 2, role: '控制' },
          { name: 'vSmart 策略器', vendor: 'Cisco', model: 'vSmart', quantity: 2, role: '策略' },
          { name: 'vBond 协调器', vendor: 'Cisco', model: 'vBond', quantity: 2, role: '协调' },
          { name: '边缘路由器 CEdge', vendor: 'Cisco', model: 'C1111-8P', quantity: 1, role: '总部' },
        ],
        diagramMarkdown: '```\n[Branch] --(IPsec)--> [vBond] -> [vManage]\n                              \\-> [vSmart] -> [Internet/DC]\n```',
      },
      [
        { category: 'hardware', sku: 'C1111-8P', description: 'Cisco ISR 1100 8P 边缘路由器', defaultQty: 1, unitOfMeasure: '台', defaultUnitCostCents: 18_000_00, defaultUnitPriceCents: 24_000_00, vendor: 'Cisco', sortOrder: 0 },
        { category: 'hardware', sku: 'ISR-1100-PWR', description: 'ISR 1100 电源模块', defaultQty: 2, unitOfMeasure: '只', defaultUnitCostCents: 800_00, defaultUnitPriceCents: 1_200_00, vendor: 'Cisco', sortOrder: 1 },
        { category: 'hardware', sku: 'CSS-SDWAN-K9', description: 'SD-WAN 软件授权 (5年)', defaultQty: 1, unitOfMeasure: '套', defaultUnitCostCents: 36_000_00, defaultUnitPriceCents: 48_000_00, vendor: 'Cisco', sortOrder: 2 },
        { category: 'software', sku: 'DNA-SUB', description: 'Cisco DNA 订阅 3年', defaultQty: 1, unitOfMeasure: '套', defaultUnitCostCents: 12_000_00, defaultUnitPriceCents: 18_000_00, vendor: 'Cisco', sortOrder: 3 },
        { category: 'service', sku: 'IMP-SDWAN', description: '现场实施及联调', defaultQty: 1, unitOfMeasure: '人天', defaultUnitCostCents: 4_000_00, defaultUnitPriceCents: 6_500_00, vendor: 'Logicalis', sortOrder: 4 },
        { category: 'service', sku: 'TRAIN-SDWAN', description: '运维培训', defaultQty: 1, unitOfMeasure: '次', defaultUnitCostCents: 1_500_00, defaultUnitPriceCents: 2_800_00, vendor: 'Logicalis', sortOrder: 5 },
        { category: 'hardware', sku: 'C9300-48P', description: 'Catalyst 9300 48口接入交换机', defaultQty: 4, unitOfMeasure: '台', defaultUnitCostCents: 16_000_00, defaultUnitPriceCents: 22_000_00, vendor: 'Cisco', sortOrder: 6 },
        { category: 'service', sku: 'WARR-3Y', description: '原厂保修 3年', defaultQty: 8, unitOfMeasure: '端口', defaultUnitCostCents: 200_00, defaultUnitPriceCents: 360_00, vendor: 'Cisco', sortOrder: 7 },
      ],
    );

    await seedSolutionTemplate(
      tenant.id,
      daveId,
      'Fortinet 工厂网络安全方案',
      'Security',
      '面向智能制造工厂的 Fortinet Security Fabric 方案：NGFW + 沙箱 + 交换机 + 无线 + 集中管理。',
      {
        summary: 'FortiGate 400F 主干 + FortiSwitch + FortiAP + FortiAnalyzer',
        components: [
          { name: 'FortiGate 400F', vendor: 'Fortinet', model: 'FG-400F', quantity: 2, role: '边界防火墙' },
          { name: 'FortiAnalyzer 800F', vendor: 'Fortinet', model: 'FAZ-800F', quantity: 1, role: '日志分析' },
          { name: 'FortiSwitch 248E', vendor: 'Fortinet', model: 'FS-248E-FPOE', quantity: 12, role: '接入' },
          { name: 'FortiAP 231F', vendor: 'Fortinet', model: 'FAP-231F', quantity: 24, role: '无线' },
        ],
        diagramMarkdown: [
          '```',
          '[Internet] -- [FortiGate HA] -- [Core] -- [FortiSwitch] -- [OT/IT]',
          '                                  \\-- [FortiAP]',
          '```',
        ].join('\n'),
      },
      [
        { category: 'hardware', sku: 'FG-400F', description: 'FortiGate 400F 主干防火墙', defaultQty: 2, unitOfMeasure: '台', defaultUnitCostCents: 38_000_00, defaultUnitPriceCents: 52_000_00, vendor: 'Fortinet', sortOrder: 0 },
        { category: 'hardware', sku: 'FG-400F-PS', description: 'FortiGate 400F 冗余电源', defaultQty: 2, unitOfMeasure: '只', defaultUnitCostCents: 1_200_00, defaultUnitPriceCents: 1_800_00, vendor: 'Fortinet', sortOrder: 1 },
        { category: 'hardware', sku: 'FAZ-800F', description: 'FortiAnalyzer 800F 日志分析', defaultQty: 1, unitOfMeasure: '台', defaultUnitCostCents: 18_000_00, defaultUnitPriceCents: 26_000_00, vendor: 'Fortinet', sortOrder: 2 },
        { category: 'hardware', sku: 'FS-248E-FPOE', description: 'FortiSwitch 248E-FPOE 接入', defaultQty: 12, unitOfMeasure: '台', defaultUnitCostCents: 4_200_00, defaultUnitPriceCents: 6_400_00, vendor: 'Fortinet', sortOrder: 3 },
        { category: 'hardware', sku: 'FAP-231F', description: 'FortiAP 231F 无线 AP', defaultQty: 24, unitOfMeasure: '台', defaultUnitCostCents: 800_00, defaultUnitPriceCents: 1_400_00, vendor: 'Fortinet', sortOrder: 4 },
        { category: 'software', sku: 'FC-SANDBOX', description: 'FortiSandbox 云沙箱订阅 1年', defaultQty: 1, unitOfMeasure: '套', defaultUnitCostCents: 8_000_00, defaultUnitPriceCents: 12_000_00, vendor: 'Fortinet', sortOrder: 5 },
        { category: 'software', sku: 'FC-IPS', description: 'IPS 特征库订阅 1年', defaultQty: 1, unitOfMeasure: '套', defaultUnitCostCents: 6_000_00, defaultUnitPriceCents: 9_600_00, vendor: 'Fortinet', sortOrder: 6 },
        { category: 'software', sku: 'FCT-MGMT', description: 'FortiCloud 管理 1年', defaultQty: 1, unitOfMeasure: '套', defaultUnitCostCents: 3_200_00, defaultUnitPriceCents: 5_400_00, vendor: 'Fortinet', sortOrder: 7 },
        { category: 'service', sku: 'IMP-FORTI', description: 'Fortinet 现场实施', defaultQty: 4, unitOfMeasure: '人天', defaultUnitCostCents: 4_000_00, defaultUnitPriceCents: 6_500_00, vendor: 'Logicalis', sortOrder: 8 },
        { category: 'service', sku: 'TRAIN-FORTI', description: '安全运维培训', defaultQty: 1, unitOfMeasure: '次', defaultUnitCostCents: 1_500_00, defaultUnitPriceCents: 2_800_00, vendor: 'Logicalis', sortOrder: 9 },
        { category: 'service', sku: 'TUNING', description: '策略调优 30天', defaultQty: 1, unitOfMeasure: '次', defaultUnitCostCents: 1_200_00, defaultUnitPriceCents: 2_400_00, vendor: 'Logicalis', sortOrder: 10 },
        { category: 'service', sku: 'WARR-3Y', description: '原厂保修 3年', defaultQty: 40, unitOfMeasure: '端口', defaultUnitCostCents: 180_00, defaultUnitPriceCents: 320_00, vendor: 'Fortinet', sortOrder: 11 },
      ],
    );

    await seedSolutionTemplate(
      tenant.id,
      daveId,
      'HPE ProLiant 数据中心方案',
      'Server',
      '面向私有云 / 虚拟化场景的 HPE ProLiant DL380 Gen11 三节点方案，含超融合许可与 5 年保修。',
      {
        summary: 'HPE ProLiant DL380 Gen11 × 3 + MSA 2062 存储 + Aruba 交换机',
        components: [
          { name: 'HPE DL380 Gen11', vendor: 'HPE', model: 'P57686-B21', quantity: 3, role: '计算' },
          { name: 'HPE MSA 2062', vendor: 'HPE', model: 'R0Q80A', quantity: 1, role: '存储' },
          { name: 'Aruba 6300M', vendor: 'Aruba', model: 'JL658A', quantity: 2, role: '叶交换' },
        ],
        diagramMarkdown: [
          '```',
          '[Server1] [Server2] [Server3]',
          '     \\      |      /',
          '      [Aruba Leaf] — [Spine]',
          '                |',
          '        [MSA 2062 Storage]',
          '```',
        ].join('\n'),
      },
      [
        { category: 'hardware', sku: 'P57686-B21', description: 'HPE DL380 Gen11 8SFF', defaultQty: 3, unitOfMeasure: '台', defaultUnitCostCents: 86_000_00, defaultUnitPriceCents: 120_000_00, vendor: 'HPE', sortOrder: 0 },
        { category: 'hardware', sku: 'P38995-B21', description: 'HPE 480GB SSD RI', defaultQty: 24, unitOfMeasure: '只', defaultUnitCostCents: 2_400_00, defaultUnitPriceCents: 3_400_00, vendor: 'HPE', sortOrder: 1 },
        { category: 'hardware', sku: 'R0Q80A', description: 'HPE MSA 2062 存储', defaultQty: 1, unitOfMeasure: '台', defaultUnitCostCents: 78_000_00, defaultUnitPriceCents: 108_000_00, vendor: 'HPE', sortOrder: 2 },
        { category: 'hardware', sku: 'JL658A', description: 'Aruba 6300M 24端口', defaultQty: 2, unitOfMeasure: '台', defaultUnitCostCents: 28_000_00, defaultUnitPriceCents: 40_000_00, vendor: 'Aruba', sortOrder: 3 },
        { category: 'service', sku: 'IMP-HPE', description: 'HPE 现场实施', defaultQty: 5, unitOfMeasure: '人天', defaultUnitCostCents: 4_000_00, defaultUnitPriceCents: 6_500_00, vendor: 'Logicalis', sortOrder: 4 },
        { category: 'service', sku: 'WARR-5Y', description: '原厂保修 5年 24x7', defaultQty: 3, unitOfMeasure: '台', defaultUnitCostCents: 12_000_00, defaultUnitPriceCents: 18_000_00, vendor: 'HPE', sortOrder: 5 },
      ],
    );
  });

  console.log('Done.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

// -----------------------------------------------------------------------------
// Solution-template seeder helper (Phase 2)
// -----------------------------------------------------------------------------

interface SeedSolutionTemplateInput {
  category: string;
  description?: string;
  architecture: Record<string, unknown>;
  boqLines: Array<{
    category: 'hardware' | 'software' | 'service';
    sku?: string;
    description: string;
    defaultQty: number;
    unitOfMeasure: string;
    defaultUnitCostCents: number;
    defaultUnitPriceCents: number;
    vendor?: string;
    sortOrder: number;
  }>;
}

async function seedSolutionTemplate(
  tenantId: string,
  createdByUserId: string | undefined,
  name: string,
  category: string,
  description: string,
  architecture: SeedSolutionTemplateInput['architecture'],
  boqLines: SeedSolutionTemplateInput['boqLines'],
): Promise<void> {
  const slug = name.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  const existing = await prisma.solutionTemplate.findFirst({
    where: { tenantId, name, version: 1 },
  });
  if (existing) {
    console.log(`  solution template (skip): ${name}`);
    return;
  }
  const tpl = await prisma.solutionTemplate.create({
    data: {
      tenantId,
      name,
      category,
      description,
      architecture,
      boqSkeleton: boqLines as object[],
      version: 1,
      isLatest: true,
      createdByUserId,
    },
  });
  if (boqLines.length > 0) {
    await prisma.boqLineTemplate.createMany({
      data: boqLines.map((line) => ({
        tenantId,
        solutionTemplateId: tpl.id,
        ...line,
      })),
    });
  }
  console.log(`  solution template: ${name} — ${boqLines.length} BoQ lines`);
  void slug;
}
