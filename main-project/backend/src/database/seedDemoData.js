/**
 * seedDemoData.js — Populate ORG-001 with realistic starter data.
 *
 * The real MongoDB Atlas database was connected but never seeded beyond users +
 * employees, so Projects / Helpdesk / Sites / Assets / Incidents / CRM all render
 * empty (which several screens display as "still loading"). This script fills the
 * empty collections so every module shows data.
 *
 * Idempotent: clears and re-inserts the demo collections for ORG-001 only.
 *
 * Run: node src/database/seedDemoData.js
 */

require('dotenv').config();
const mongoose = require('mongoose');

const ORG_ID = 'ORG-001';

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  const Employee = require('../models/Employee.model');
  const User     = require('../models/User.model');
  const Site     = require('../models/Site.model');
  const Project  = require('../models/Project.model');
  const Helpdesk = require('../models/Helpdesk.model');
  const Asset    = require('../models/Asset.model');
  const Incident = require('../models/Incident.model');
  const Lead     = require('../models/Lead.model');
  const Account  = require('../models/Account.model');

  // Reference existing employees + an admin user
  const employees = await Employee.find({ orgId: ORG_ID }).limit(5).lean();
  const adminUser = await User.findOne({ orgId: ORG_ID }).lean();
  const empId  = (i) => employees[i % Math.max(employees.length, 1)]?._id;
  const userId = adminUser?._id;

  if (!employees.length || !userId) {
    console.warn('⚠  No employees/users found for ORG-001 — run seedUsers.js first. Continuing with what exists.');
  }

  // ── SITES (needed by incidents + assets) ──────────────────────────────────
  await Site.deleteMany({ orgId: ORG_ID });
  const sites = await Site.insertMany([
    { orgId: ORG_ID, siteCode: 'SITE-MUM-01', siteName: 'Oberoi Mall — Main Gate', address: 'Goregaon East', city: 'Mumbai', state: 'Maharashtra', pincode: '400063', clientName: 'Oberoi Realty', division: 'NonIT', sector: 'Security', sanctionedStrength: 24, deployedStrength: 22, costCenter: 'CC-SEC-001' },
    { orgId: ORG_ID, siteCode: 'SITE-PUN-02', siteName: 'TCS Pune Campus', address: 'Hinjewadi Phase 2', city: 'Pune', state: 'Maharashtra', pincode: '411057', clientName: 'TCS', division: 'NonIT', sector: 'Facility', sanctionedStrength: 40, deployedStrength: 38, costCenter: 'CC-FAC-002' },
    { orgId: ORG_ID, siteCode: 'SITE-BLR-03', siteName: 'Manyata Tech Park', address: 'Nagavara', city: 'Bengaluru', state: 'Karnataka', pincode: '560045', clientName: 'Embassy Group', division: 'NonIT', sector: 'Security', sanctionedStrength: 60, deployedStrength: 55, costCenter: 'CC-SEC-003' },
    { orgId: ORG_ID, siteCode: 'SITE-DEL-04', siteName: 'DLF Cyber Hub', address: 'Sector 24', city: 'Gurugram', state: 'Delhi', pincode: '122002', clientName: 'DLF', division: 'NonIT', sector: 'Transport', sanctionedStrength: 18, deployedStrength: 18, costCenter: 'CC-TRN-004' }
  ]);
  console.log(`Sites: ${sites.length}`);

  // ── PROJECTS ──────────────────────────────────────────────────────────────
  await Project.deleteMany({ orgId: ORG_ID });
  const projects = await Project.insertMany([
    { orgId: ORG_ID, name: 'Oberoi Security Deployment', code: 'PRJ-001', clientName: 'Oberoi Realty', description: '24x7 guarding across 3 towers', startDate: new Date('2026-01-15'), endDate: new Date('2026-12-31'), status: 'active', priority: 'high', managerId: empId(0), teamMembers: employees.slice(0, 3).map(e => e._id), tags: ['security', 'mumbai'] },
    { orgId: ORG_ID, name: 'TCS Facility Management', code: 'PRJ-002', clientName: 'TCS', description: 'Housekeeping + facility ops', startDate: new Date('2026-02-01'), endDate: new Date('2027-01-31'), status: 'active', priority: 'medium', managerId: empId(1), teamMembers: employees.slice(0, 2).map(e => e._id), tags: ['facility', 'pune'] },
    { orgId: ORG_ID, name: 'Embassy Tech Park Security', code: 'PRJ-003', clientName: 'Embassy Group', description: 'Access control + patrol', startDate: new Date('2026-03-10'), endDate: new Date('2026-09-30'), status: 'on_hold', priority: 'critical', managerId: empId(2), teamMembers: employees.slice(1, 4).map(e => e._id), tags: ['security', 'bengaluru'] },
    { orgId: ORG_ID, name: 'DLF Transport Fleet', code: 'PRJ-004', clientName: 'DLF', description: 'Employee cab operations', startDate: new Date('2025-11-01'), endDate: new Date('2026-04-30'), status: 'completed', priority: 'low', managerId: empId(0), teamMembers: employees.slice(0, 2).map(e => e._id), tags: ['transport', 'delhi'] }
  ]);
  console.log(`Projects: ${projects.length}`);

  // ── HELPDESK TICKETS ────────────────────────────────────────────────────────
  await Helpdesk.deleteMany({ orgId: ORG_ID });
  const tickets = await Helpdesk.insertMany([
    { orgId: ORG_ID, ticketNumber: 'TKT-1001', employeeId: empId(0), category: 'payroll', subject: 'Salary not credited for April', description: 'My April salary has not been credited yet.', priority: 'high', status: 'open' },
    { orgId: ORG_ID, ticketNumber: 'TKT-1002', employeeId: empId(1), category: 'attendance', subject: 'Attendance marked absent incorrectly', description: 'I was present on 12 May but marked absent.', priority: 'medium', status: 'in_progress', assignedTo: userId },
    { orgId: ORG_ID, ticketNumber: 'TKT-1003', employeeId: empId(2), category: 'hr', subject: 'PF account number update', description: 'Need to update my UAN number.', priority: 'low', status: 'resolved', assignedTo: userId, resolutionNotes: 'UAN updated in records.', resolvedAt: new Date() },
    { orgId: ORG_ID, ticketNumber: 'TKT-1004', employeeId: empId(3), category: 'grievance', subject: 'Shift timing dispute', description: 'Assigned night shifts without notice.', priority: 'high', status: 'open' },
    { orgId: ORG_ID, ticketNumber: 'TKT-1005', employeeId: empId(0), category: 'it_support', subject: 'Biometric device not working', description: 'Fingerprint scanner at Gate 2 is down.', priority: 'critical', status: 'in_progress', assignedTo: userId }
  ]);
  console.log(`Helpdesk tickets: ${tickets.length}`);

  // ── ASSETS ──────────────────────────────────────────────────────────────────
  await Asset.deleteMany({ orgId: ORG_ID });
  const assets = await Asset.insertMany([
    { orgId: ORG_ID, assetCode: 'AST-0001', name: 'Security Uniform Set (L)', category: 'Uniform', brand: 'NKAIZEN', status: 'assigned', currentAssignee: empId(0), location: sites[0]._id, cost: 1200, purchaseDate: new Date('2026-01-10') },
    { orgId: ORG_ID, assetCode: 'AST-0002', name: 'Motorola Walkie-Talkie', category: 'Communication', brand: 'Motorola', model: 'XT420', serialNumber: 'MOT-9981', status: 'assigned', currentAssignee: empId(1), location: sites[0]._id, cost: 8500, purchaseDate: new Date('2025-12-05') },
    { orgId: ORG_ID, assetCode: 'AST-0003', name: 'Metal Detector Handheld', category: 'Safety_Gear', brand: 'Garrett', status: 'in_store', location: sites[1]._id, cost: 4200, purchaseDate: new Date('2026-02-20') },
    { orgId: ORG_ID, assetCode: 'AST-0004', name: 'CCTV Monitor 24"', category: 'IT_Hardware', brand: 'Dell', model: 'P2422H', serialNumber: 'DELL-2231', status: 'maintenance', location: sites[2]._id, cost: 14000, purchaseDate: new Date('2025-10-15') },
    { orgId: ORG_ID, assetCode: 'AST-0005', name: 'Safety Helmet (Yellow)', category: 'Safety_Gear', brand: '3M', status: 'damaged', location: sites[1]._id, cost: 650, purchaseDate: new Date('2026-03-01') }
  ]);
  console.log(`Assets: ${assets.length}`);

  // ── INCIDENTS ────────────────────────────────────────────────────────────────
  await Incident.deleteMany({ orgId: ORG_ID });
  const incidents = await Incident.insertMany([
    { orgId: ORG_ID, siteId: sites[0]._id, type: 'security_breach', severity: 'high', status: 'investigating', reportedBy: userId, description: 'Unauthorised entry attempt at Gate 1, 02:30 hrs.', actionTaken: 'Guard intervened, police informed.' },
    { orgId: ORG_ID, siteId: sites[1]._id, type: 'equipment_failure', severity: 'medium', status: 'reported', reportedBy: userId, description: 'Boom barrier malfunction at main entry.' },
    { orgId: ORG_ID, siteId: sites[2]._id, type: 'medical_emergency', severity: 'critical', status: 'resolved', reportedBy: userId, description: 'Visitor collapsed in lobby; first aid given.', actionTaken: 'Ambulance called, visitor stabilised.', resolvedDate: new Date(), resolvedBy: userId },
    { orgId: ORG_ID, siteId: sites[0]._id, type: 'SLA_violation', severity: 'low', status: 'closed', reportedBy: userId, description: 'Patrol log not updated for 4 hours.', actionTaken: 'Counselled the guard, process reinforced.', resolvedDate: new Date(), resolvedBy: userId }
  ]);
  console.log(`Incidents: ${incidents.length}`);

  // ── CRM LEADS + ACCOUNTS ──────────────────────────────────────────────────────
  await Lead.deleteMany({ orgId: ORG_ID });
  const leads = await Lead.insertMany([
    { orgId: ORG_ID, leadNumber: 'LEAD-0001', companyName: 'Phoenix Mills', contactName: 'Anand Mehta', contactPhone: '9820011223', contactEmail: 'anand@phoenix.com', division: 'NonIT', sector: 'Security', serviceType: 'Guarding', estimatedValue: 2400000, stage: 'proposal_submitted', status: 'active', assignedTo: userId },
    { orgId: ORG_ID, leadNumber: 'LEAD-0002', companyName: 'Infosys BPM', contactName: 'Reena Nair', contactPhone: '9845566778', contactEmail: 'reena@infy.com', division: 'NonIT', sector: 'Facility', serviceType: 'Housekeeping', estimatedValue: 5600000, stage: 'negotiation', status: 'active', assignedTo: userId },
    { orgId: ORG_ID, leadNumber: 'LEAD-0003', companyName: 'Brigade Group', contactName: 'Karthik Rao', contactPhone: '9886677889', contactEmail: 'karthik@brigade.com', division: 'NonIT', sector: 'Transport', serviceType: 'Fleet', estimatedValue: 1800000, stage: 'requirement_study', status: 'active', assignedTo: userId }
  ]);
  console.log(`Leads: ${leads.length}`);

  await Account.deleteMany({ orgId: ORG_ID });
  const accounts = await Account.insertMany([
    { orgId: ORG_ID, accountNumber: 'ACC-0001', companyName: 'Oberoi Realty', industry: 'Real Estate', city: 'Mumbai', state: 'Maharashtra', gstNumber: '27AABCO1234A1Z5', status: 'active', healthScore: 92, divisions: ['NonIT'], activeServices: ['Security'] },
    { orgId: ORG_ID, accountNumber: 'ACC-0002', companyName: 'TCS', industry: 'IT Services', city: 'Pune', state: 'Maharashtra', gstNumber: '27AABCT5678B1Z3', status: 'active', healthScore: 88, divisions: ['NonIT'], activeServices: ['Facility'] },
    { orgId: ORG_ID, accountNumber: 'ACC-0003', companyName: 'Embassy Group', industry: 'Real Estate', city: 'Bengaluru', state: 'Karnataka', gstNumber: '29AABCE9012C1Z1', status: 'at_risk', healthScore: 75, divisions: ['NonIT'], activeServices: ['Security'] }
  ]);
  console.log(`Accounts: ${accounts.length}`);

  console.log('\n✅ Demo data seeded for ORG-001');
  await mongoose.disconnect();
}

run().catch(e => { console.error('SEED ERROR:', e.message); process.exit(1); });
