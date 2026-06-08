#!/usr/bin/env python3
"""NKAIZEN Platform — Client Status Report Generator (May 2026)."""

from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from datetime import datetime

# ── Colour palette ────────────────────────────────────────────────────────────
NAVY   = RGBColor(0x1E, 0x5F, 0xA8)   # NKAIZEN blue
DARK   = RGBColor(0x11, 0x11, 0x11)
GREY   = RGBColor(0x6B, 0x72, 0x80)
WHITE  = RGBColor(0xFF, 0xFF, 0xFF)
GREEN  = RGBColor(0x05, 0x96, 0x69)
AMBER  = RGBColor(0xD9, 0x77, 0x06)
RED    = RGBColor(0xDC, 0x26, 0x26)
LIGHT  = RGBColor(0xEF, 0xF6, 0xFF)   # table row alt
HEADER = RGBColor(0x1E, 0x3A, 0x5F)   # dark navy table header

def shade_cell(cell, hex_color):
    """Apply background shading to a table cell."""
    tc   = cell._tc
    tcPr = tc.get_or_add_tcPr()
    shd  = OxmlElement('w:shd')
    shd.set(qn('w:val'),   'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'),  hex_color)
    tcPr.append(shd)

def set_col_widths(table, widths):
    for row in table.rows:
        for i, cell in enumerate(row.cells):
            if i < len(widths):
                cell.width = Inches(widths[i])

def heading(doc, text, level=1, color=None):
    p = doc.add_paragraph()
    p.style = f'Heading {level}'
    run = p.add_run(text)
    run.bold = True
    if color:
        run.font.color.rgb = color
    return p

def body(doc, text, italic=False, color=None, size=10):
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.italic = italic
    if color:
        run.font.color.rgb = color
    return p

def add_table_header(table, cols, bg='1E3A5F'):
    hdr = table.rows[0]
    for i, col in enumerate(cols):
        cell = hdr.cells[i]
        cell.text = ''
        shade_cell(cell, bg)
        run = cell.paragraphs[0].add_run(col)
        run.bold = True
        run.font.size = Pt(9)
        run.font.color.rgb = WHITE
        cell.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

def add_row(table, values, bg=None, bold_first=False):
    row = table.add_row()
    for i, val in enumerate(values):
        cell = row.cells[i]
        cell.text = ''
        if bg:
            shade_cell(cell, bg[i] if isinstance(bg, list) else bg)
        p = cell.paragraphs[0]
        run = p.add_run(str(val))
        run.font.size = Pt(9)
        if bold_first and i == 0:
            run.bold = True
    return row

# ═════════════════════════════════════════════════════════════════════════════
doc = Document()

# Margins
for section in doc.sections:
    section.top_margin    = Cm(2.0)
    section.bottom_margin = Cm(2.0)
    section.left_margin   = Cm(2.5)
    section.right_margin  = Cm(2.5)

# ── Default styles ─────────────────────────────────────────────────────────────
style = doc.styles['Normal']
style.font.name = 'Calibri'
style.font.size = Pt(10)

# ── TITLE PAGE ────────────────────────────────────────────────────────────────
doc.add_paragraph()
doc.add_paragraph()

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('NKAIZEN PLATFORM')
r.bold = True; r.font.size = Pt(32); r.font.color.rgb = NAVY

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('Project Status Report')
r.bold = True; r.font.size = Pt(18); r.font.color.rgb = DARK

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('Unified Workforce Management Platform')
r.font.size = Pt(13); r.font.color.rgb = GREY; r.italic = True

doc.add_paragraph()
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('━' * 40)
r.font.color.rgb = NAVY

doc.add_paragraph()
for line in [
    ('Prepared for:', 'NKAIZEN Client'),
    ('Prepared by:', 'Development Team'),
    ('Report Date:', datetime.today().strftime('%B %d, %Y')),
    ('Sprint Period:', 'May 24 – May 30, 2026'),
    ('Platform Version:', 'v1.0-beta'),
]:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r1 = p.add_run(f'{line[0]}  ')
    r1.bold = True; r1.font.size = Pt(11)
    r2 = p.add_run(line[1])
    r2.font.size = Pt(11); r2.font.color.rgb = NAVY

doc.add_page_break()

# ── SECTION 1: EXECUTIVE SUMMARY ─────────────────────────────────────────────
heading(doc, '1. Executive Summary', 1, NAVY)

body(doc, (
    'NKAIZEN is a unified IT + Non-IT workforce management platform designed for Indian '
    'staffing and facility management companies. The platform covers the full employee lifecycle '
    'from recruitment through payroll, compliance, and self-service — across both IT and Non-IT '
    'divisions (security, facility, transport).'
))
body(doc, (
    'This report covers the sprint period May 24–30, 2026 during which 65 commits were '
    'delivered across 16 modules. The backend API (Node.js/Express) is fully operational, '
    'all three databases are connected and healthy, and the Angular 17 frontend is running '
    'with 17 of 19 planned modules accessible.'
))

doc.add_paragraph()
# Quick stats table
tbl = doc.add_table(rows=1, cols=4)
tbl.style = 'Table Grid'
tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
add_table_header(tbl, ['Metric', 'Status', 'Metric', 'Status'])
stats = [
    ('Backend API',       '✅ Running :3000',    'Frontend',         '✅ Running :4200'),
    ('MongoDB Atlas',     '✅ Connected',         'Redis (v8.4)',      '✅ Connected'),
    ('Supabase/PostgreSQL','✅ Connected',        'GitHub',            '✅ Synced'),
    ('Modules Built',     '17 / 19 complete',    'Backend Routes',    '33 mounted'),
    ('Test Files',        '28 test files',        'Test Coverage',     '44% overall'),
    ('This Sprint Commits','65 commits',          'Security Issues',   '0 (all resolved)'),
]
for i, (a, b, c, d) in enumerate(stats):
    bg = 'EFF6FF' if i % 2 == 0 else 'FFFFFF'
    add_row(tbl, [a, b, c, d], bg=bg)

set_col_widths(tbl, [1.8, 1.8, 1.8, 1.8])
doc.add_paragraph()

# ── SECTION 2: THIS WEEK'S DEVELOPMENT ───────────────────────────────────────
doc.add_page_break()
heading(doc, '2. This Week\'s Development (May 24–30, 2026)', 1, NAVY)

body(doc, '65 commits were delivered across backend, frontend, testing, security, and infrastructure.')
doc.add_paragraph()

tbl = doc.add_table(rows=1, cols=3)
tbl.style = 'Table Grid'
tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
add_table_header(tbl, ['Date', 'Category', 'Work Delivered'])

weekly = [
    ('May 25', 'Feature',      'Reports module — Employee, Project, Sales aggregates (backend + frontend)'),
    ('May 25', 'Feature',      'HR Hiring Process component (jobs, requisitions, candidates)'),
    ('May 25', 'Feature',      'HR Loans management with approve/reject workflow'),
    ('May 25', 'Feature',      'Sales→HR Employee Requisition flow (end-to-end)'),
    ('May 25', 'Feature',      'Employee Project History — GET /assignments/me endpoint + UI'),
    ('May 25', 'Feature',      'Branch subscriptions — Organisation model + SelectionService + sidebar'),
    ('May 25', 'Security',     'Helpdesk hardening — 7 security/data-integrity patches'),
    ('May 25', 'Security',     'Role guards — restrict payroll/project routes to correct roles'),
    ('May 26', 'CI/CD',        'GitHub Actions pipelines expanded — 25 new tests added'),
    ('May 26', 'Infrastructure','Fly.io deployment config for backend and frontend'),
    ('May 26', 'Feature',      'NVIDIA NIM added as dual AI provider alongside Anthropic Claude'),
    ('May 26', 'Security',     'All npm audit vulnerabilities resolved (0 open)'),
    ('May 26', 'Fix',          'ESLint + TypeScript error resolution (35 frontend, 33 backend)'),
    ('May 27', 'Feature',      'Company Registration flow — onboarding service, OTP email verification'),
    ('May 27', 'Feature',      'RazorpayX instant salary disbursement service + webhook handler'),
    ('May 27', 'Feature',      'Azure AD SSO (PKCE) + SCIM v2 provisioning'),
    ('May 27', 'Feature',      'AES-256-GCM crypto utility for secure API key storage'),
    ('May 27', 'Feature',      'SaaS billing — Phases 1–3 (Stripe plans, usage metering, invoicing)'),
    ('May 28', 'Feature',      'Onboarding wizard Steps 2–5 (Company → Sites → Bank → Plan)'),
    ('May 28', 'Feature',      'Admin Companies panel — list view + company profile page'),
    ('May 28', 'Security',     '16 Dependabot security advisories resolved'),
    ('May 28', 'Testing',      'Integration tests for onboarding flow and RazorpayX webhook'),
    ('May 30', 'Fix',          'Angular 19 standalone component errors — 8 files fixed, build restored'),
]
for i, row in enumerate(weekly):
    bg = 'F9FAFB' if i % 2 == 0 else 'FFFFFF'
    add_row(tbl, row, bg=bg)

set_col_widths(tbl, [0.9, 1.1, 5.2])
doc.add_paragraph()

# ── SECTION 3: MODULE STATUS ──────────────────────────────────────────────────
doc.add_page_break()
heading(doc, '3. Module Status', 1, NAVY)

body(doc, (
    'Each module is assessed across three dimensions: Frontend completeness, '
    'Backend API availability, and Test coverage. Legend: ✅ Complete  ⚠️ Partial  ❌ Missing/Not started'
))
doc.add_paragraph()

heading(doc, '3.1  Core Platform & Auth', 2, HEADER)
tbl = doc.add_table(rows=1, cols=5)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Module', 'Frontend', 'Backend', 'Test Cov.', 'Notes'])
core = [
    ('Authentication / Login',   '✅ Complete', '✅ Complete', '55%',  'JWT, mock tokens, refresh, role hierarchy'),
    ('Dashboard (KPIs)',          '✅ Complete', '✅ Complete', '✅',   'Summary cards, real-time KPIs'),
    ('User Management',           '✅ Complete', '✅ Complete', '23%',  'Profile, password change, role assignment'),
    ('SSO — Azure AD',            '✅ Wired',    '⚠️ 15% cov', '⚠️',  'PKCE flow implemented, needs more tests'),
    ('SCIM v2 Provisioning',      '✅ Wired',    '⚠️ 12% cov', '⚠️',  'Azure user sync; test coverage low'),
    ('AI Assistant',              '✅ Complete', '✅ Complete', '93%',  'Anthropic Claude + NVIDIA NIM dual provider'),
    ('Reminders',                 '✅ Routed',   '✅ Complete', '⚠️',  'Module wired, full test pass pending'),
    ('Face Recognition',          '✅ Complete', '✅ Complete', '90%',  'Face-scan attendance with geofence'),
]
for i, row in enumerate(core):
    bg = 'EFF6FF' if i % 2 == 0 else 'FFFFFF'
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [1.8, 1.0, 1.0, 0.85, 2.55])
doc.add_paragraph()

heading(doc, '3.2  Company Onboarding (NEW this sprint)', 2, HEADER)
tbl = doc.add_table(rows=1, cols=5)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Module', 'Frontend', 'Backend', 'Test Cov.', 'Notes'])
onboarding = [
    ('Step 1 — Admin Account',    '✅ Complete', '✅ Complete', '✅',   'OTP email verification flow'),
    ('Step 2 — Company Details',  '✅ Complete', '✅ Complete', '38%',  'GST, CIN, PAN fields'),
    ('Step 3 — Project Sites',    '✅ Complete', '✅ Complete', '38%',  'Multi-site setup with slide-over'),
    ('Step 4 — Bank & RazorpayX', '✅ Complete', '✅ Complete', '100%', 'Own RazorpayX or NKAIZEN managed payout'),
    ('Step 5 — Plan Selection',   '✅ Complete', '✅ Complete', '✅',   'Free / Basic / Premium tiers'),
    ('Admin → Companies Panel',   '✅ Complete', '✅ Complete', '21%',  'List + profile for super-admin'),
    ('Instant Disbursement',      '✅ Wired',    '✅ Complete', '100%', 'RazorpayX webhook, fund account creation'),
]
for i, row in enumerate(onboarding):
    bg = 'EFF6FF' if i % 2 == 0 else 'FFFFFF'
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [1.8, 1.0, 1.0, 0.85, 2.55])
doc.add_paragraph()

heading(doc, '3.3  HR Management', 2, HEADER)
tbl = doc.add_table(rows=1, cols=5)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Module', 'Frontend', 'Backend', 'Test Cov.', 'Notes'])
hr = [
    ('Employee Management',       '✅ Complete', '✅ Complete', '⚠️ 18%', 'Auto-login on create, 486-line component'),
    ('Attendance (HR view)',       '✅ Complete', '✅ Complete', '46%',   'Face-scan + geofence + manual'),
    ('HR Helpline / Helpdesk',    '✅ Complete', '✅ Complete', '16%',   'Ticket management, pagination fixed'),
    ('Hiring Process',            '✅ Complete', '✅ Complete', '29%',   'Jobs, requisitions, candidate pipeline'),
    ('HR Loans',                  '✅ Complete', '✅ Complete', '⚠️',    'Approve/reject persisted to backend'),
    ('Employee Requisitions',     '✅ Complete', '✅ Complete', '⚠️',    'Sales team raises, HR approves'),
    ('Project History',           '✅ Complete', '✅ Complete', '30%',   'Per-employee assignment history'),
]
for i, row in enumerate(hr):
    bg = 'EFF6FF' if i % 2 == 0 else 'FFFFFF'
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [1.8, 1.0, 1.0, 0.85, 2.55])
doc.add_paragraph()

heading(doc, '3.4  Payroll', 2, HEADER)
tbl = doc.add_table(rows=1, cols=5)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Module', 'Frontend', 'Backend', 'Test Cov.', 'Notes'])
payroll = [
    ('Payroll Engine',            '✅ Complete', '✅ Complete', '59%',  'PF/ESI/PT/TDS(FY26-27)/LWF — Indian statutory'),
    ('Payroll Run',               '✅ Complete', '✅ Complete', '⚠️',   '178-line component, run management'),
    ('Payslip Generator',         '✅ Complete', '✅ Complete', '⚠️',   '283 lines, PDF-ready layout'),
    ('Payroll Loans',             '✅ Complete', '✅ Complete', '⚠️',   'EMI deduction, balance tracking'),
    ('Instant Disbursement',      '✅ Wired',    '✅ Complete', '100%', 'RazorpayX — funds transferred in <60s'),
]
for i, row in enumerate(payroll):
    bg = 'EFF6FF' if i % 2 == 0 else 'FFFFFF'
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [1.8, 1.0, 1.0, 0.85, 2.55])
doc.add_paragraph()

heading(doc, '3.5  CRM & Sales', 2, HEADER)
tbl = doc.add_table(rows=1, cols=5)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Module', 'Frontend', 'Backend', 'Test Cov.', 'Notes'])
crm = [
    ('CRM Pipeline',              '✅ Complete', '✅ Complete', '⚠️ 18%', '224-line component, lead stages'),
    ('Accounts',                  '✅ Complete', '✅ Complete', '⚠️',    '166 lines, account management'),
    ('Contracts',                 '⚠️ Stub',    '✅ Complete', '⚠️',    '34 lines only — needs expansion'),
    ('Site Survey',               '✅ Complete', '✅ Complete', '37%',   'Survey form + submission'),
    ('Leads Management',          '❌ MISSING',  '✅ Complete', '❌',    'Backend ready, frontend not built yet'),
    ('Clients Dashboard',         '❌ MISSING',  '✅ Complete', '❌',    'Directory scaffolded, no component'),
]
for i, row in enumerate(crm):
    bg = 'FFF7ED' if 'MISSING' in row[1] else ('EFF6FF' if i % 2 == 0 else 'FFFFFF')
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [1.8, 1.0, 1.0, 0.85, 2.55])
doc.add_paragraph()

heading(doc, '3.6  Operations', 2, HEADER)
tbl = doc.add_table(rows=1, cols=5)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Module', 'Frontend', 'Backend', 'Test Cov.', 'Notes'])
ops = [
    ('Sites Management',          '✅ Complete', '✅ Complete', '⚠️ 24%', '279-line component, site CRUD'),
    ('Roster Management',         '✅ Complete', '✅ Complete', '29%',   'Shift assignment, 233 lines'),
    ('War Room',                  '✅ Complete', '✅ Complete', '⚠️',    'Real-time ops dashboard, 219 lines'),
    ('SSLG Hub',                  '✅ Complete', '✅ Complete', '91% svc','Security service log, 231 lines'),
    ('Non-IT Operations',         '✅ Built',    '✅ Complete', '⚠️',    '138 lines — routing entry needed'),
    ('IT Operations',             '✅ Built',    '✅ Complete', '⚠️',    'Separate IT ops panel'),
    ('Transport / Fleet',         '❌ No UI',    '✅ Complete', '36%',   'Backend mounted, frontend pending'),
    ('Vehicles',                  '❌ No UI',    '✅ Complete', '33%',   'Backend mounted, frontend pending'),
    ('Incidents',                 '❌ No UI',    '✅ Complete', '⚠️',    'Backend mounted, frontend pending'),
    ('Assets',                    '❌ No UI',    '✅ Complete', '⚠️',    'Backend mounted, frontend pending'),
]
for i, row in enumerate(ops):
    bg = 'FFF7ED' if 'No UI' in row[1] else ('EFF6FF' if i % 2 == 0 else 'FFFFFF')
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [1.8, 1.0, 1.0, 0.85, 2.55])
doc.add_paragraph()

heading(doc, '3.7  Finance, Compliance & Billing', 2, HEADER)
tbl = doc.add_table(rows=1, cols=5)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Module', 'Frontend', 'Backend', 'Test Cov.', 'Notes'])
fin = [
    ('Finance Reports',           '✅ Complete', '✅ Complete', '37%',   '173-line component, P&L summaries'),
    ('Compliance Dashboard',      '✅ Complete', '✅ Complete', '80% svc','224 lines, statutory compliance view'),
    ('Compliance Client Portal',  '⚠️ Partial', '✅ Complete', '⚠️',    'Directory present, check completion'),
    ('SaaS Billing (Stripe)',     '✅ Wired',    '✅ Complete', '13% rt','Plans, usage metering, webhooks — needs tests'),
    ('Reports (Aggregates)',      '✅ Complete', '✅ Complete', '37%',   'Employee / Project / Sales reports'),
    ('Analytics',                 '✅ Wired',    '✅ Complete', '100%',  'Cached analytics endpoints'),
]
for i, row in enumerate(fin):
    bg = 'EFF6FF' if i % 2 == 0 else 'FFFFFF'
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [1.8, 1.0, 1.0, 0.85, 2.55])
doc.add_paragraph()

heading(doc, '3.8  Employee Self-Service (ESS)', 2, HEADER)
tbl = doc.add_table(rows=1, cols=5)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Module', 'Frontend', 'Backend', 'Test Cov.', 'Notes'])
ess = [
    ('ESS Dashboard',             '✅ Complete', '✅ Complete', '⚠️',   '143-line component, per-employee KPIs'),
    ('My Attendance',             '✅ Complete', '✅ Complete', '46%',  'Check-in/out, history'),
    ('My Payslips',               '✅ Complete', '✅ Complete', '⚠️',   '114 lines, downloadable slips'),
    ('Leave Management',          '✅ Complete', '✅ Complete', '⚠️',   '188 lines, apply/track/approve'),
    ('My Documents',              '✅ Complete', '✅ Complete', '⚠️',   '97 lines, upload/download'),
    ('Change Password',           '✅ Complete', '✅ Complete', '✅',   'First-login force-change flow'),
    ('Reimbursements — Submit',   '✅ Complete', '✅ Complete', '36%',  'Expense submission'),
    ('Reimbursements — Claims',   '✅ Complete', '✅ Complete', '36%',  'Claim tracking + status'),
]
for i, row in enumerate(ess):
    bg = 'EFF6FF' if i % 2 == 0 else 'FFFFFF'
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [1.8, 1.0, 1.0, 0.85, 2.55])
doc.add_paragraph()

heading(doc, '3.9  Recruitment', 2, HEADER)
tbl = doc.add_table(rows=1, cols=5)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Module', 'Frontend', 'Backend', 'Test Cov.', 'Notes'])
rec = [
    ('Job Postings',              '✅ Complete', '✅ Complete', '29%',  'Create, list, manage openings'),
    ('Candidates',                '✅ Complete', '✅ Complete', '29%',  'Pipeline, status tracking'),
    ('HR Hiring Process',         '✅ Complete', '✅ Complete', '29%',  'End-to-end from req to offer'),
]
for i, row in enumerate(rec):
    bg = 'EFF6FF' if i % 2 == 0 else 'FFFFFF'
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [1.8, 1.0, 1.0, 0.85, 2.55])
doc.add_paragraph()

# ── SECTION 4: INFRASTRUCTURE ────────────────────────────────────────────────
doc.add_page_break()
heading(doc, '4. Infrastructure & Database Status', 1, NAVY)

tbl = doc.add_table(rows=1, cols=4)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Component', 'Status', 'Details', 'Health'])
infra = [
    ('Backend API',         '✅ Running',   'Node.js 24 / Express — Port 3000',             'Healthy'),
    ('Frontend',            '✅ Running',   'Angular 17 / Vite — Port 4200',                'Healthy'),
    ('MongoDB Atlas',       '✅ Connected', 'nkaizen_crm database, Atlas cluster',           'Ping OK'),
    ('Redis (RedisLabs)',   '✅ Connected', 'v8.4.0 — Session cache + Socket.IO adapter',    'PONG'),
    ('Supabase PostgreSQL', '✅ Connected', 'Payroll register, invoices, audit logs',        'HTTP 200'),
    ('GitHub',              '✅ Synced',    'whiskyCavalier/nkaizen-platform-backend',        '65 commits this sprint'),
    ('Fly.io',              '⚠️ Configured','Config present — deploy status to be verified', 'Not yet deployed'),
    ('Security (gitleaks)', '✅ Clean',     'Pre-commit hook — 0 secrets detected',          'All clear'),
    ('npm audit',           '✅ Clean',     '0 vulnerabilities — backend and frontend',      'All clear'),
]
for i, row in enumerate(infra):
    bg = 'EFF6FF' if i % 2 == 0 else 'FFFFFF'
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [1.6, 1.1, 3.0, 1.5])
doc.add_paragraph()

# ── SECTION 5: TEST COVERAGE ──────────────────────────────────────────────────
heading(doc, '5. Test Coverage Summary', 1, NAVY)

body(doc, f'28 test files  |  Backend overall: 44% statements, 29% branches  |  Target: 80%')
doc.add_paragraph()

tbl = doc.add_table(rows=1, cols=4)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Area', 'Coverage', 'Status', 'Priority'])
cov = [
    ('razorpayxService',    '100%', '✅ Excellent',  '—'),
    ('billingService',      '100%', '✅ Excellent',  '—'),
    ('analyticsService',    '100%', '✅ Excellent',  '—'),
    ('auditService',        '100%', '✅ Excellent',  '—'),
    ('AI Routes',           '93%',  '✅ Excellent',  '—'),
    ('faceSignatureService','90%',  '✅ Good',        '—'),
    ('sslgService',         '91%',  '✅ Good',        '—'),
    ('complianceService',   '80%',  '✅ Good',        '—'),
    ('payroll.routes',      '59%',  '⚠️ Below target','MEDIUM'),
    ('payrollEngine',       '49%',  '⚠️ Below target','HIGH — statutory logic'),
    ('auth.routes',         '48%',  '⚠️ Below target','HIGH'),
    ('attendance.routes',   '46%',  '⚠️ Below target','MEDIUM'),
    ('onboardingService',   '32%',  '❌ Low',         'HIGH — OTP + tenant creation'),
    ('hr.routes',           '18%',  '❌ Low',         'HIGH'),
    ('crm.routes',          '18%',  '❌ Low',         'HIGH'),
    ('billing.routes',      '13%',  '❌ Low',         'CRITICAL — revenue path'),
    ('sso.routes',          '15%',  '❌ Low',         'CRITICAL — auth path'),
    ('scim.routes',         '12%',  '❌ Low',         'HIGH — enterprise provisioning'),
]
for i, row in enumerate(cov):
    bg = 'FEF2F2' if '❌' in row[2] else ('FFFBEB' if '⚠️' in row[2] else ('ECFDF5' if '✅' in row[2] else 'FFFFFF'))
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [2.2, 1.0, 1.5, 2.5])
doc.add_paragraph()

# ── SECTION 6: WHAT'S MISSING ────────────────────────────────────────────────
doc.add_page_break()
heading(doc, '6. Outstanding Work — What Is Missing', 1, NAVY)

body(doc, 'The following items are identified as gaps against the full platform specification:')
doc.add_paragraph()

tbl = doc.add_table(rows=1, cols=4)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Item', 'Gap Type', 'Priority', 'Effort Estimate'])
missing = [
    ('CRM Leads Management component',        'Frontend missing',        '🔴 HIGH',     '1–2 days'),
    ('CRM Clients Dashboard component',       'Frontend missing',        '🔴 HIGH',     '1–2 days'),
    ('CRM Contracts — full implementation',   'Frontend stub only',      '🔴 HIGH',     '2–3 days'),
    ('Route-level integration tests (17)',    'No test coverage',        '🔴 HIGH',     '3–5 days'),
    ('Billing routes test coverage',          'Tests missing',           '🔴 CRITICAL', '2 days'),
    ('SSO / SCIM test coverage',              'Tests missing',           '🔴 CRITICAL', '2 days'),
    ('Transport / Fleet frontend',            'No UI for backend',       '🟡 MEDIUM',   '2–3 days'),
    ('Assets management frontend',           'No UI for backend',       '🟡 MEDIUM',   '1–2 days'),
    ('Vehicles frontend',                     'No UI for backend',       '🟡 MEDIUM',   '1–2 days'),
    ('Incidents frontend',                    'No UI for backend',       '🟡 MEDIUM',   '1–2 days'),
    ('Operations Non-IT Ops — routing',       'Built but not routed',    '🟡 MEDIUM',   '< 1 day'),
    ('Compliance Client Portal',              'Partially complete',      '🟡 MEDIUM',   '1–2 days'),
    ('Fly.io production deployment',          'Config present, not live','🟡 MEDIUM',   '1 day'),
    ('Payroll engine edge cases (TDS slabs)', 'Test coverage gap',       '🟡 MEDIUM',   '1–2 days'),
]
for i, row in enumerate(missing):
    bg = 'FEF2F2' if 'CRITICAL' in row[2] or ('HIGH' in row[2] and '🔴' in row[2]) else ('FFFBEB' if 'MEDIUM' in row[2] else 'FFFFFF')
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [2.6, 1.6, 1.2, 1.8])
doc.add_paragraph()

# ── SECTION 7: NEXT SPRINT PRIORITIES ────────────────────────────────────────
heading(doc, '7. Recommended Next Sprint Priorities', 1, NAVY)

body(doc, 'Based on the current status, the following items are recommended for the next development sprint:')
doc.add_paragraph()

priorities = [
    ('1', 'Build CRM Leads & Clients Dashboard',
     'These are the most-used CRM screens. The backend is fully ready; frontend components need to be built.'),
    ('2', 'Add integration tests for 17 untested route files',
     'Start with hr, crm, and payroll routes. These cover core business logic with currently 0% dedicated test coverage.'),
    ('3', 'Raise billing + SSO + SCIM coverage to 80%',
     'Revenue and enterprise authentication paths sitting at 12–15% are a high risk for production deployment.'),
    ('4', 'Wire Operations Non-IT Ops into routing',
     'The component is built (138 lines) but missing a routing entry. This is a < 1 day task.'),
    ('5', 'Expand CRM Contracts from stub to full feature',
     'Currently 34 lines — a placeholder. Contract lifecycle management is a key client requirement.'),
    ('6', 'Build Transport, Vehicles, Assets, Incidents frontend',
     'All four have backend routes mounted and operational. Frontend panels needed for operations staff.'),
    ('7', 'Execute Fly.io production deployment',
     'Config is committed. Deploy backend and frontend to production environments and verify end-to-end.'),
]

for num, title, detail in priorities:
    p = doc.add_paragraph(style='List Number')
    r = p.add_run(f'{title}  ')
    r.bold = True; r.font.size = Pt(10); r.font.color.rgb = NAVY
    r2 = p.add_run(f'— {detail}')
    r2.font.size = Pt(10)

doc.add_paragraph()

# ── SECTION 8: CODE QUALITY ───────────────────────────────────────────────────
doc.add_page_break()
heading(doc, '8. Code Quality & Security', 1, NAVY)

tbl = doc.add_table(rows=1, cols=3)
tbl.style = 'Table Grid'
add_table_header(tbl, ['Quality Check', 'Result', 'Detail'])
quality = [
    ('Secret scanning (gitleaks)',    '✅ PASS',   'Pre-commit hook active — 0 secrets detected in codebase'),
    ('npm audit — Backend',           '✅ PASS',   '0 vulnerabilities — all 16 Dependabot advisories resolved'),
    ('npm audit — Frontend',          '✅ PASS',   '0 vulnerabilities'),
    ('ESLint — Backend',              '✅ PASS',   'All 33 errors resolved'),
    ('ESLint — TypeScript/Angular',   '✅ PASS',   'All 35 errors resolved'),
    ('Angular build',                 '✅ PASS',   'Standalone component errors fixed — clean build'),
    ('Input validation',              '✅ Applied','Boundary validation on all public endpoints'),
    ('SQL/NoSQL injection',           '✅ Applied','mongo-sanitize + hpp middleware active'),
    ('Rate limiting',                 '✅ Applied','Applied to /api/ globally'),
    ('CSRF',                          '✅ Applied','JWT stateless — CSRF not applicable'),
    ('Security headers',              '✅ Applied','Helmet.js — HSTS, X-Frame, nosniff, CSP'),
    ('Sensitive field masking',       '✅ Applied','razorpayxKeySecret, SCIM tokens excluded from toJSON'),
    ('AES-256-GCM encryption',        '✅ Applied','API keys stored encrypted in database'),
    ('Overall test coverage',         '⚠️ 44%',    'Below 80% target — route-level tests are the gap'),
]
for i, row in enumerate(quality):
    bg = 'FFFBEB' if '⚠️' in row[1] else ('ECFDF5' if '✅' in row[1] else 'FFFFFF')
    add_row(tbl, row, bg=bg, bold_first=True)
set_col_widths(tbl, [2.2, 0.9, 4.1])
doc.add_paragraph()

# ── FOOTER NOTE ───────────────────────────────────────────────────────────────
doc.add_paragraph()
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('━' * 50)
r.font.color.rgb = NAVY
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run(f'NKAIZEN Platform  |  Status Report  |  {datetime.today().strftime("%B %d, %Y")}  |  Confidential')
r.font.size = Pt(9); r.font.color.rgb = GREY; r.italic = True

# ── SAVE ──────────────────────────────────────────────────────────────────────
out = f'/Users/whiskeycavalier/Desktop/NKAIZEN_Platform_Status_Report_{datetime.today().strftime("%Y-%m-%d")}.docx'
doc.save(out)
print(f'Saved: {out}')
