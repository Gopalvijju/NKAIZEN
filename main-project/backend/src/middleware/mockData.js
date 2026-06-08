const mongoose = require('mongoose');
const logger = require('../utils/logger');

const mockData = {
  '/hr/employees': {
    employees: [
      { 
        _id: 'mock-employee-id', 
        empCode: 'EMP-0001', 
        name: 'SANTOSH SINGH', 
        designation: 'FIELD OFFICER', 
        division: 'NonIT', 
        sector: 'Security', 
        status: 'active', 
        joiningDate: '2026-02-11',
        phone: '9876543210',
        email: 'santosh@nkaizen.com',
        dob: '1990-05-15',
        gender: 'male',
        employmentType: 'permanent',
        bankDetails: { bankName: 'SBI', accountNumber: '1234567890' },
        aadhaar: '1234-5678-9012',
        pan: 'ABCDE1234F',
        avatar: 'https://i.pravatar.cc/150?u=mock-employee-id'
      },
      { 
        _id: 'mock-user-id', 
        empCode: 'EMP-ADM-001', 
        name: 'NKAIZEN ADMIN (MOCK)', 
        designation: 'SYSTEM ADMINISTRATOR', 
        division: 'IT', 
        sector: 'Software', 
        status: 'active', 
        joiningDate: '2026-01-01',
        phone: '9999999999',
        email: 'admin@nkaizen.com',
        dob: '1985-10-20',
        gender: 'male',
        employmentType: 'permanent',
        bankDetails: { bankName: 'HDFC', accountNumber: '0987654321' },
        aadhaar: '9876-5432-1098',
        pan: 'FGHIJ5678K',
        avatar: 'https://i.pravatar.cc/150?u=mock-user-id'
      }
    ],
    total: 2
  },
  '/hr/employees/mock-employee-id': {
    employee: { 
      _id: 'mock-employee-id', 
      empCode: 'EMP-0001', 
      name: 'SANTOSH SINGH', 
      designation: 'FIELD OFFICER', 
      division: 'NonIT', 
      sector: 'Security', 
      status: 'active', 
      joiningDate: '2026-02-11',
      phone: '9876543210',
      email: 'santosh@nkaizen.com',
      dob: '1990-05-15',
      gender: 'male',
      employmentType: 'permanent',
      bankDetails: { bankName: 'SBI', accountNumber: '1234567890' },
      aadhaar: '1234-5678-9012',
      pan: 'ABCDE1234F',
      avatar: 'https://i.pravatar.cc/150?u=mock-employee-id'
    }
  },
  '/hr/employees/mock-user-id': {
    employee: { 
      _id: 'mock-user-id', 
      empCode: 'EMP-ADM-001', 
      name: 'NKAIZEN ADMIN (MOCK)', 
      designation: 'SYSTEM ADMINISTRATOR', 
      division: 'IT', 
      sector: 'Software', 
      status: 'active', 
      joiningDate: '2026-01-01',
      phone: '9999999999',
      email: 'admin@nkaizen.com',
      dob: '1985-10-20',
      gender: 'male',
      employmentType: 'permanent',
      bankDetails: { bankName: 'HDFC', accountNumber: '0987654321' },
      aadhaar: '9876-5432-1098',
      pan: 'FGHIJ5678K',
      avatar: 'https://i.pravatar.cc/150?u=mock-user-id'
    }
  },
  '/crm/leads': {
    leads: [
      { id: 'L1', companyName: 'Global Tech', contactName: 'John Doe', status: 'active', stage: 'negotiation', estimatedValue: 500000 },
      { id: 'L2', companyName: 'City Hospital', contactName: 'Jane Smith', status: 'won', stage: 'won', estimatedValue: 1200000 }
    ]
  },
  '/crm/contracts': {
    contracts: [
      { id: 'C1', title: 'Security Services - Global Tech', clientName: 'Global Tech', status: 'active', startDate: '2026-01-01', endDate: '2026-12-31', contractValue: 500000 }
    ]
  },
  '/payroll/payslip/mock-user-id': {
    payslip: {
      header: { orgName: 'NKAIZEN Services', empCode: 'EMP-ADM-001', empName: 'NKAIZEN ADMIN (MOCK)', designation: 'System Administrator', department: 'IT', month: '2026-04-01' },
      earnings: { basic: 50000, hra: 20000, da: 5000, conveyance: 1600, medical: 1250, specialAllowance: 15000, grossEarnings: 92850 },
      deductions: { pfEmployee: 1800, esiEmployee: 0, professionalTax: 200, tds: 5000, totalDeductions: 7000 },
      netPay: 85850
    }
  },
  '/payroll/payslips/mock-user-id': {
    history: [
      { month: '2026-04-01', netPay: 85850, status: 'paid', id: 'ps-001' },
      { month: '2026-03-01', netPay: 85850, status: 'paid', id: 'ps-002' },
      { month: '2026-02-01', netPay: 82000, status: 'paid', id: 'ps-003' }
    ]
  },
  '/payroll/payslip/mock-employee-id': {
    payslip: {
      header: { orgName: 'NKAIZEN Services', empCode: 'EMP-0001', empName: 'SANTOSH SINGH', designation: 'FIELD OFFICER', department: 'Security', month: '2026-04-01' },
      earnings: { basic: 18000, hra: 5000, da: 2000, conveyance: 1500, medical: 1000, specialAllowance: 2000, grossEarnings: 29500 },
      deductions: { pfEmployee: 1800, esiEmployee: 221, professionalTax: 200, tds: 0, totalDeductions: 2221 },
      netPay: 27279
    }
  },
  '/me': {
    user: {
      _id: 'mock-employee-id', empCode: 'EMP-0001', name: 'SANTOSH SINGH',
      designation: 'FIELD OFFICER', division: 'NonIT', sector: 'Security',
      email: 'santosh@nkaizen.com', phone: '9876543210', role: 'employee',
      joinDate: '2026-02-11', department: 'Security Operations',
      mustChangePassword: false
    }
  },
  '/me/payslips': {
    payslips: [
      { month: '2026-04-01', grossPay: 29500, netPay: 27279, status: 'processed', payslipId: 'PS-APR-2026' },
      { month: '2026-03-01', grossPay: 29500, netPay: 27100, status: 'processed', payslipId: 'PS-MAR-2026' },
      { month: '2026-02-01', grossPay: 29500, netPay: 27100, status: 'processed', payslipId: 'PS-FEB-2026' }
    ]
  },
  '/me/leave': {
    leaveBalance: { casual: 4, sick: 6, annual: 10 },
    requests: [
      { _id: 'LR-001', leaveType: 'casual', fromDate: '2026-05-10', toDate: '2026-05-10', days: 1, reason: 'Personal work', status: 'approved' },
      { _id: 'LR-002', leaveType: 'sick', fromDate: '2026-04-22', toDate: '2026-04-23', days: 2, reason: 'Fever', status: 'approved' }
    ]
  },
  '/me/attendance': {
    records: [
      { date: '2026-05-27', checkIn: '08:45', checkOut: '18:00', status: 'present', hoursWorked: 9.25 },
      { date: '2026-05-26', checkIn: '09:00', checkOut: '18:30', status: 'present', hoursWorked: 9.5 },
      { date: '2026-05-25', checkIn: null, checkOut: null, status: 'sunday', hoursWorked: 0 },
      { date: '2026-05-24', checkIn: null, checkOut: null, status: 'saturday', hoursWorked: 0 },
      { date: '2026-05-23', checkIn: '08:50', checkOut: '17:45', status: 'present', hoursWorked: 8.9 }
    ]
  },
  '/me/documents': {
    documents: [
      { _id: 'DOC-001', name: 'Offer Letter', type: 'offer_letter', uploadedAt: '2026-02-11', url: null },
      { _id: 'DOC-002', name: 'Appointment Letter', type: 'appointment', uploadedAt: '2026-02-15', url: null },
      { _id: 'DOC-003', name: 'Apr 2026 Payslip', type: 'payslip', uploadedAt: '2026-05-01', url: null }
    ]
  },
  '/recruitment/jobs': {
    jobs: [
      { _id: 'JOB-001', title: 'Security Guard', department: 'Security Operations', location: 'Mumbai, MH', type: 'full-time', status: 'open', openings: 5, closingDate: '2026-06-30', createdAt: '2026-05-01' },
      { _id: 'JOB-002', title: 'Facility Supervisor', department: 'Facility Management', location: 'Pune, MH', type: 'full-time', status: 'open', openings: 2, closingDate: '2026-06-15', createdAt: '2026-05-10' },
      { _id: 'JOB-003', title: 'Driver', department: 'Transport', location: 'Bangalore, KA', type: 'full-time', status: 'draft', openings: 3, closingDate: '2026-07-01', createdAt: '2026-05-20' }
    ]
  },
  '/recruitment/candidates': {
    candidates: [
      { _id: 'CAN-001', name: 'Rajesh Kumar', email: 'rajesh.k@email.com', phone: '9876543210', jobPostingId: 'JOB-001', status: 'screening', appliedAt: '2026-05-12' },
      { _id: 'CAN-002', name: 'Priya Sharma', email: 'priya.s@email.com', phone: '9876543211', jobPostingId: 'JOB-001', status: 'interview', appliedAt: '2026-05-10' },
      { _id: 'CAN-003', name: 'Mohan Das', email: 'mohan.d@email.com', phone: '9876543212', jobPostingId: 'JOB-002', status: 'applied', appliedAt: '2026-05-18' },
      { _id: 'CAN-004', name: 'Sunita Rao', email: 'sunita.r@email.com', phone: '9876543213', jobPostingId: 'JOB-002', status: 'offered', appliedAt: '2026-05-05' }
    ]
  },
  '/reimbursement/claims': {
    claims: [
      { _id: 'CLM-001', amount: 1200, category: 'travel', description: 'Bus fare to client site', billDate: '2026-05-10', status: 'approved', createdAt: '2026-05-11' },
      { _id: 'CLM-002', amount: 450, category: 'food', description: 'Lunch during field duty', billDate: '2026-05-20', status: 'pending', createdAt: '2026-05-21' },
      { _id: 'CLM-003', amount: 800, category: 'communication', description: 'Mobile recharge for duty use', billDate: '2026-04-30', status: 'paid', financeRemarks: 'Processed via NEFT', processedAt: '2026-05-02', createdAt: '2026-05-01' }
    ]
  },
  '/onboarding/state': {
    currentStep: 3,
    completedSteps: [1, 2],
    org: { orgId: 'mock-setup-org', name: 'MockCo', onboarding: { currentStep: 3, completedSteps: [1,2], status: 'setup' } }
  },
  '/admin/companies': {
    companies: [
      { orgId: 'ORG-001', name: 'SecureGuard Pvt Ltd', companyType: 'pvt_ltd', sitesCount: 12, employeesCount: 340, subscription: { plan: 'premium', status: 'active' }, payoutConfig: { mode: 'own_razorpayx' }, onboarding: { status: 'active', currentStep: 5, completedSteps: [1,2,3,4,5] } },
      { orgId: 'ORG-002', name: 'CleanCo Facility', companyType: 'llp', sitesCount: 5, employeesCount: 89, subscription: { plan: 'basic', status: 'trialing' }, payoutConfig: { mode: 'nkaizen_managed' }, onboarding: { status: 'active', currentStep: 5, completedSteps: [1,2,3,4,5] } },
      { orgId: 'ORG-003', name: 'TechDesk Solutions', companyType: 'pvt_ltd', sitesCount: 2, employeesCount: 18, subscription: { plan: 'free', status: 'trialing' }, payoutConfig: { mode: 'nkaizen_managed' }, onboarding: { status: 'setup', currentStep: 3, completedSteps: [1,2] } }
    ],
    total: 3, page: 1, pages: 1
  },
  '/admin/companies/ORG-001': {
    company: { orgId: 'ORG-001', name: 'SecureGuard Pvt Ltd', gstNumber: '27AABCS1234B1Z5', companyType: 'pvt_ltd', address: { city: 'Mumbai', state: 'Maharashtra' }, sitesCount: 12, employeesCount: 340, sites: [], subscription: { plan: 'premium', status: 'active' }, payoutConfig: { mode: 'own_razorpayx', bankAccount: { bankName: 'HDFC', ifscCode: 'HDFC0001234', accountHolderName: 'SecureGuard Pvt Ltd' } }, onboarding: { status: 'active', currentStep: 5, completedSteps: [1,2,3,4,5] } }
  }
};

const resilientMock = (req, res, next) => {
  // Activation rules (all require NODE_ENV=development):
  //   MOCK_DATA=true  → force mock regardless of DB state (local demo / offline dev)
  //   MOCK_DATA=false → never mock (explicit opt-out)
  //   unset           → mock only when MongoDB is disconnected (auto-fallback)
  // The production boot guard in app.js already refuses to start with MOCK_DATA=true,
  // so this flag can never reach a production runtime.
  const isDev = process.env.NODE_ENV === 'development';
  const mockFlag = process.env.MOCK_DATA; // 'true' | 'false' | undefined
  const dbDisconnected = mongoose.connection.readyState !== 1;
  const isMockEnabled = isDev && mockFlag !== 'false' && (mockFlag === 'true' || dbDisconnected);
  if (isMockEnabled) {
    const path = req.path.replace('/api/v1', '');
    
    // Support regex for paths with parameters like /payroll/payslip/:id
    const mockKey = Object.keys(mockData).find(key => {
      if (path === key) return true;
      if (key.includes(':')) {
        const regex = new RegExp('^' + key.replace(/:[^/]+/g, '([^/]+)') + '$');
        return regex.test(path);
      }
      // Special case for payslip path which has query params sometimes
      if (path.startsWith('/payroll/payslip/')) {
        const baseUrl = path.split('?')[0];
        return baseUrl === key;
      }
      return false;
    });

    if (req.method === 'GET' && mockKey) {
      logger.info(`Serving MOCK data for ${path}`);
      return res.json(mockData[mockKey]);
    }
    
    if (req.method === 'POST') {
      if (path === '/public/register') {
        logger.info('MOCKing POST /public/register');
        return res.status(201).json({ message: 'OTP sent to email', orgId: 'mock-setup-org' });
      }
      if (path === '/public/verify-email') {
        logger.info('MOCKing POST /public/verify-email');
        return res.json({ token: 'mock-setup-token', orgId: 'mock-setup-org', nextStep: '/register/company' });
      }
      if (path === '/auth/login') {
        const identifier = req.body.email || '';
        const password = req.body.password || '';
        
        // Special check for Core Master Admin
        if (identifier === 'master_admin' && password === 'Google123') {
          logger.info('MOCKing Master Admin login (Core Admin)');
          return res.json({
            accessToken: `mock-access-token-master-${Date.now()}`,
            refreshToken: `mock-refresh-token-master-${Date.now()}`,
            user: {
              id: 'mock-master-id',
              name: 'Core Platform Master',
              email: 'master_admin@nkaizen.com',
              role: 'master',
              sector: 'Both',
              division: 'Both',
              orgId: req.body.orgId || 'ORG-001',
              language: 'en',
              employeeId: 'mock-user-id'
            }
          });
        }

        const email = identifier.toLowerCase();
        let role = 'employee';
        let name = 'MOCK USER';
        let division = 'Both';
        let employeeId = 'mock-user-id';

        if (email === 'admin@nkaizen.com') {
          role = 'super_admin';
          name = 'Platform Administrator';
        } else if (email === 'hr_mgr@nkaizen.com') {
          role = 'hr_mgr';
          name = 'HR Manager';
        } else if (email === 'sales_mgr@nkaizen.com') {
          role = 'sales_mgr';
          name = 'Sales Director';
        } else if (email === 'employee@nkaizen.com') {
          role = 'employee';
          name = 'John Employee';
          division = 'NonIT';
          employeeId = 'mock-employee-id';
        }

        logger.info(`MOCKing login for user: ${email} as ${role}`);
        return res.json({
          accessToken: `mock-access-token-${role}-${Date.now()}`,
          refreshToken: `mock-refresh-token-${role}-${Date.now()}`,
          user: {
            id: employeeId,
            name: name,
            email: email,
            role: role,
            sector: role === 'employee' ? 'Security' : 'Both',
            division: division,
            orgId: req.body.orgId || 'ORG-001',
            language: 'en',
            employeeId: employeeId
          }
        });
      }
      if (path === '/payroll/disburse') {
        return res.json({ total: 5, processing: 5, failed: [] });
      }
      logger.info(`MOCKing POST success for ${path}`);
      return res.status(201).json({ message: 'Mock success', data: req.body });
    }

    if (req.method === 'PATCH' && path.startsWith('/onboarding/step/')) {
      return res.json({ step: parseInt(path.split('/').pop()), saved: true });
    }
  }
  next();
};

module.exports = resilientMock;
