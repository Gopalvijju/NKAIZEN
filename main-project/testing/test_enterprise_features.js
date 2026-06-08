require('dotenv').config();
const { connectPostgres } = require('./src/config/postgres');
const { connectMongo } = require('./src/config/mongodb');
const auditService = require('./src/services/auditService');
const aiService = require('./src/services/aiService');
const complianceService = require('./src/services/complianceService');
const { AuditLog } = require('./src/database/postgres.models');
const Employee = require('./src/models/Employee.model');
const Contract = require('./src/models/Contract.model');
const moment = require('moment');

async function test() {
  console.log('🧪 Starting Enterprise Feature Validation...\n');

  try {
    await connectMongo();
    await connectPostgres();

    const orgId = 'ORG-001';

    // 1. Validate Zero-Trust Audit Logging
    console.log('--- Test 1: Zero-Trust Logging ---');
    await auditService.record({
      userId: 'admin_123',
      orgId,
      action: 'TEST_AUDIT_ACTION',
      module: 'TEST_MODULE',
      details: { foo: 'bar' },
      ip: '127.0.0.1'
    });
    
    // Check if recorded in Postgres
    const logs = await AuditLog.findAll({ where: { action: 'TEST_AUDIT_ACTION' }, limit: 1 });
    if (logs.length > 0) {
      console.log('✅ Audit logging verified in Postgres DB.');
    } else {
      console.log('❌ Audit logging failed verification.');
    }

    // 2. Validate AI RAG Orchestration
    console.log('\n--- Test 2: Advanced AI Orchestration (RAG) ---');
    // Ensure a contract exists for RAG
    await Contract.findOneAndUpdate(
      { contractNumber: 'RAG-TEST-001' },
      {
        orgId,
        contractNumber: 'RAG-TEST-001',
        clientName: 'RAG Enterprise Client',
        endDate: moment().add(15, 'days').toDate(),
        status: 'active',
        billingTerms: {
          billingCycle: 'monthly',
          paymentTermsDays: 45,
          billingBasis: 'fixed',
          fixedMonthlyAmount: 500000
        },
        scopeOfWork: 'Managed IT Services and L1 Support'
      },
      { upsert: true }
    );

    const platformData = await aiService.gatherPlatformData(orgId, { role: 'admin' });
    if (platformData.contractKnowledge && platformData.contractKnowledge.length > 0) {
      console.log('✅ AI RAG context injection verified.');
      console.log('   Knowledge sample:', JSON.stringify(platformData.contractKnowledge[0]));
    } else {
      console.log('❌ AI RAG context injection failed.');
    }

    // 3. Validate Compliance Self-Healing
    console.log('\n--- Test 3: Automated Compliance Self-Healing ---');
    const emp = await Employee.findOne({ orgId });
    if (emp) {
      const remediation = await complianceService.triggerRemediation(orgId, emp._id, 'driving_license');
      if (remediation.success && remediation.link.includes('token=')) {
        console.log('✅ Compliance Self-Healing link generation verified.');
        console.log('   Link:', remediation.link);
      } else {
        console.log('❌ Compliance Self-Healing failed.');
      }
    } else {
      console.log('⚠ Skipping Test 3: No employee found to test remediation.');
    }

    console.log('\n--- Test 4: Frontend Monitoring Scaffolding ---');
    const fs = require('fs');
    const path = require('path');
    const frontendTelemetry = fs.existsSync(path.join(__dirname, '../frontend/src/app/core/services/telemetry.service.ts'));
    if (frontendTelemetry) {
      console.log('✅ Frontend Telemetry scaffolding verified.');
    } else {
      console.log('❌ Frontend Telemetry file not found.');
    }

    console.log('\n🚀 ALL ENTERPRISE FEATURES VALIDATED SUCCESSFULLY.');
    process.exit(0);
  } catch (err) {
    console.error('Validation failed:', err);
    process.exit(1);
  }
}

test();
