// Integration tests for Finance routes — invoices, PDF, collections, reminders
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');
const express = require('express');

jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, res, next) => { req.user = { _id: 'u1', role: 'finance_mgr' }; req.orgId = 'ORG-001'; next(); },
  authorize: (..._roles) => (req, res, next) => next(),
  orgIsolation: (req, res, next) => next(),
}));

const sampleInvoice = {
  id: 'inv1', invoiceNumber: 'INV/2026-2027/00001', clientName: 'Oberoi Realty',
  description: 'Security services - May', subtotal: 100000, cgst: 9000, sgst: 9000, igst: 0,
  totalAmount: 118000, paidAmount: 50000, outstanding: 68000, status: 'partially_paid',
  invoiceDate: '2026-05-01', dueDate: '2026-05-15',
  toJSON() { return { ...this }; }
};

jest.mock('../src/database/postgres.models', () => ({
  Invoice: {
    findAndCountAll: jest.fn().mockResolvedValue({ rows: [sampleInvoice], count: 1 }),
    findAll: jest.fn().mockResolvedValue([sampleInvoice]),
    findOne: jest.fn().mockResolvedValue(sampleInvoice),
    create: jest.fn().mockResolvedValue(sampleInvoice),
    update: jest.fn().mockResolvedValue([1]),
    count: jest.fn().mockResolvedValue(0),
    sum: jest.fn().mockImplementation((col) => {
      if (col === 'totalAmount') return Promise.resolve(118000);
      if (col === 'paidAmount') return Promise.resolve(50000);
      if (col === 'outstanding') return Promise.resolve(68000);
      return Promise.resolve(0);
    }),
  }
}));

jest.mock('../src/services/billingService', () => ({ calculateSlaDeductions: jest.fn().mockResolvedValue({ deduction: 0 }) }));

const sampleInvoiceRef = sampleInvoice;
const financeRoutes = require('../src/routes/finance.routes');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/finance', financeRoutes);
  return app;
}

describe('Finance routes', () => {
  afterEach(() => jest.clearAllMocks());

  test('GET /finance/invoices returns invoice list', async () => {
    const res = await request(makeApp()).get('/api/v1/finance/invoices');
    expect(res.statusCode).toBe(200);
    expect(res.body.invoices).toHaveLength(1);
    expect(res.body.total).toBe(1);
  });

  test('GET /finance/collections returns billed/collected/outstanding summary', async () => {
    const res = await request(makeApp()).get('/api/v1/finance/collections');
    expect(res.statusCode).toBe(200);
    expect(res.body.summary.totalBilled).toBe(118000);
    expect(res.body.summary.totalCollected).toBe(50000);
    expect(res.body.summary.totalOutstanding).toBe(68000);
    expect(res.body.summary.collectionRate).toBe(42);
  });

  test('GET /finance/invoices/:id/pdf returns printable HTML', async () => {
    const res = await request(makeApp()).get('/api/v1/finance/invoices/inv1/pdf');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('TAX INVOICE');
    expect(res.text).toContain('INV/2026-2027/00001');
    expect(res.text).toContain('Oberoi Realty');
  });

  test('GET /finance/invoices/:id/pdf 404 when not found', async () => {
    const { Invoice } = require('../src/database/postgres.models');
    Invoice.findOne.mockResolvedValueOnce(null);
    const res = await request(makeApp()).get('/api/v1/finance/invoices/nope/pdf');
    expect(res.statusCode).toBe(404);
  });

  test('POST /finance/invoices/:id/reminder records a reminder', async () => {
    const res = await request(makeApp()).post('/api/v1/finance/invoices/inv1/reminder').send({});
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/reminder/i);
    expect(res.body.invoiceNumber).toBe('INV/2026-2027/00001');
  });

  test('GET /finance/dashboard returns financial KPIs', async () => {
    const res = await request(makeApp()).get('/api/v1/finance/dashboard');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('totalOutstanding');
  });
});
