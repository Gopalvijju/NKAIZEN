const aiService = require('../../src/services/aiService');
const Employee = require('../../src/models/Employee.model');
const axios = require('axios');

jest.mock('../../src/models/Employee.model');
jest.mock('../../src/models/Contract.model');
jest.mock('../../src/models/Lead.model');
jest.mock('../../src/models/Site.model');
jest.mock('../../src/database/postgres.models', () => ({
  PayrollRegister: {},
  Invoice: {
    findAll: jest.fn().mockResolvedValue([])
  },
  ComplianceFiling: {
    findAll: jest.fn().mockResolvedValue([])
  }
}));
jest.mock('axios');

describe('AIService', () => {
  const orgId = 'ORG-123';
  const user = { role: 'admin' };

  afterEach(() => {
    jest.clearAllMocks();
    delete process.env.ANTHROPIC_API_KEY;
  });

  describe('query', () => {
    it('should use local intelligence when no API key is set', async () => {
      process.env.ANTHROPIC_API_KEY = 'your_api_key_here';
      Employee.countDocuments.mockResolvedValue(10);
      
      const result = await aiService.query('What is the deployment status?', { orgId, user });
      
      expect(result.mode).toBe('local');
      expect(result.response).toContain('Deployment Summary');
      expect(result.response).toContain('**Total Strength:** 10 staff');
    });

    it('should use Claude API when valid API key is set', async () => {
      process.env.ANTHROPIC_API_KEY = 'sk-ant-valid-key-long-enough';
      
      const mockResponse = {
        data: {
          content: [{ text: 'Hello from Claude' }],
          usage: { input_tokens: 10, output_tokens: 10 }
        }
      };
      axios.post.mockResolvedValue(mockResponse);

      const result = await aiService.query('Hi', { orgId, user });

      expect(result.mode).toBe('live');
      expect(result.response).toBe('Hello from Claude');
    });

    it('should fallback to local intelligence on API error', async () => {
      process.env.ANTHROPIC_API_KEY = 'sk-ant-valid-key-long-enough';
      axios.post.mockRejectedValue(new Error('API Timeout'));
      Employee.countDocuments.mockResolvedValue(10);

      const result = await aiService.query('What is the deployment status?', { orgId, user });

      expect(result.mode).toBe('local_fallback');
      expect(result.response).toContain('Deployment Summary');
    });

    it('should handle contract queries locally', async () => {
      const result = await aiService.query('Any contracts expiring?', { orgId, user });
      expect(result.response).toContain('NKAIZEN Local Intelligence');
      expect(result.response).toContain('contracts expiring');
    });

    it('should handle invoice queries locally', async () => {
      const result = await aiService.query('What about overdue invoices?', { orgId, user });
      expect(result.response).toContain('invoices are currently up to date');
    });

    it('should handle compliance queries locally', async () => {
      const result = await aiService.query('Check PF/ESI compliance', { orgId, user });
      expect(result.response).toContain('Payroll & Compliance Status');
    });

    it('should handle IT project queries locally', async () => {
      const result = await aiService.query('What is the status of IT projects?', { orgId, user });
      expect(result.response).toContain('IT Managed Services Insight');
    });

    it('should handle face recognition queries locally', async () => {
      const result = await aiService.query('How to enroll faces?', { orgId, user });
      expect(result.response).toContain('Face Recognition System');
    });
  });

  describe('checkTriggers', () => {
    it('should return triggers for multiple events', async () => {
      const events = ['deal_won', 'sla_breach', 'invoice_overdue_30', 'invoice_overdue_60', 'contract_expiring', 'attrition_threshold'];
      for (const type of events) {
        const triggers = await aiService.checkTriggers(orgId, { type, data: {} });
        expect(triggers.length).toBeGreaterThan(0);
      }
    });
  });

  describe('summarizePlatformData', () => {
    it('should correctly summarize workforce and pipeline', () => {
      const data = {
        workforce: { total: 100, it: 40, nonIt: 60 },
        sites: { total: 5 },
        pipeline: { totalDeals: 3, totalValue: 500000 },
        alerts: [{ type: 'contract_expiry', count: 2 }]
      };
      const summary = aiService.summarizePlatformData(data);
      expect(summary).toContain('Workforce:100');
      expect(summary).toContain('IT:40');
      expect(summary).toContain('CRM Pipeline:3 deals');
      expect(summary).toContain('2 contracts exp');
    });
  });
});
