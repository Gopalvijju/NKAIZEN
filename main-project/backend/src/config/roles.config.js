/**
 * Role Hierarchy and Level Mapping for NKAIZEN Platform
 * 
 * Level 0: Platform Administration (Full System Access)
 * Level 1: Organization Executive (Full Org Access)
 * Level 2: Functional Management (Departmental Access)
 * Level 3: Operational Supervision (Site/Project Access)
 * Level 4: General Staff (Self-Service Access)
 * Level 5: External Partners (Restricted Dashboard Access)
 */

const ROLE_LEVELS = {
  // Level 0: System Owners
  'super_admin': 0,
  'master': 0,

  // Level 1: C-Suite & Org Admins
  'admin': 1,
  'ceo': 1,
  'cto': 1,
  'gm': 1,

  // Level 2: Division/Functional Heads
  'group_hr': 2,
  'group_finance': 2,
  'group_sales': 2,
  'ops_mgr': 2,
  'hr_mgr': 2,
  'sales_mgr': 2,
  'finance_mgr': 2,
  'it_pm': 2,
  'it_ops': 2,

  // Level 3: Supervisors & Site Leads
  'site_supervisor': 3,
  'fleet_mgr': 3,
  'facility_engineer': 3,
  'hk_supervisor': 3,
  'helpdesk_mgr': 3,
  'it_asset': 3,
  'devops': 3,

  // Level 4: Employees & Staff
  'employee': 4,
  'it_technician': 4,
  'security_guard': 4,
  'driver': 4,
  'hk_staff': 4,

  // Level 5: Clients & Vendors
  'vendor': 5,
  'software_client': 5,
  'client_external': 5
};

const MODULE_PERMISSIONS = {
  CRM: ['sales_mgr', 'group_sales', 'ceo', 'admin', 'super_admin', 'software_sales'],
  HR: ['hr_mgr', 'group_hr', 'ceo', 'admin', 'super_admin', 'it_hr'],
  FINANCE: ['finance_mgr', 'group_finance', 'ceo', 'admin', 'super_admin', 'it_finance'],
  OPERATIONS: ['ops_mgr', 'gm', 'site_supervisor', 'ceo', 'admin', 'super_admin', 'it_ops', 'it_pm'],
  PAYROLL: ['hr_mgr', 'finance_mgr', 'admin', 'super_admin'],
  COMPLIANCE: ['hr_mgr', 'admin', 'super_admin', 'group_hr'],
  AI_ASSISTANT: ['ceo', 'cto', 'gm', 'admin', 'super_admin', 'ops_mgr', 'hr_mgr', 'sales_mgr', 'finance_mgr']
};

module.exports = {
  ROLE_LEVELS,
  MODULE_PERMISSIONS
};
