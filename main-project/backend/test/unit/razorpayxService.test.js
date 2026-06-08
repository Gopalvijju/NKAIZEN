jest.mock('razorpay');
jest.mock('../../src/models/Employee.model');

const Razorpay = require('razorpay');
const Employee = require('../../src/models/Employee.model');
const crypto = require('crypto');

process.env.RAZORPAYX_KEY_ID = 'rzp_test_key';
process.env.RAZORPAYX_KEY_SECRET = 'test_secret';
process.env.ENCRYPTION_KEY = 'a'.repeat(64);

const { encryptString } = require('../../src/utils/crypto');
const { getClient, ensureFundAccount, createPayout, verifyWebhookSignature } = require('../../src/services/razorpayxService');

describe('razorpayxService', () => {
  describe('getClient', () => {
    it('returns Razorpay instance with env keys for nkaizen_managed mode', () => {
      const mockRazorpay = {};
      Razorpay.mockImplementation(() => mockRazorpay);
      const client = getClient({ payoutConfig: { mode: 'nkaizen_managed' } });
      expect(Razorpay).toHaveBeenCalledWith({ key_id: 'rzp_test_key', key_secret: 'test_secret' });
      expect(client).toBe(mockRazorpay);
    });

    it('uses decrypted keys for own_razorpayx mode', () => {
      const mockRazorpay = {};
      Razorpay.mockImplementation(() => mockRazorpay);
      const client = getClient({
        payoutConfig: {
          mode: 'own_razorpayx',
          razorpayxKeyId: encryptString('rzp_live_mykey'),
          razorpayxKeySecret: encryptString('my_live_secret')
        }
      });
      expect(Razorpay).toHaveBeenCalledWith({ key_id: 'rzp_live_mykey', key_secret: 'my_live_secret' });
      expect(client).toBe(mockRazorpay);
    });
  });

  describe('ensureFundAccount', () => {
    it('returns existing razorpayFundAccountId without API calls', async () => {
      const mockClient = { contacts: { create: jest.fn() }, fundAccounts: { create: jest.fn() } };
      const employee = { razorpayFundAccountId: 'fa_existing123', _id: 'emp1' };
      const result = await ensureFundAccount(mockClient, employee);
      expect(result).toBe('fa_existing123');
      expect(mockClient.contacts.create).not.toHaveBeenCalled();
      expect(mockClient.fundAccounts.create).not.toHaveBeenCalled();
    });

    it('creates contact + fund account and saves ID when none exists', async () => {
      Employee.updateOne = jest.fn().mockResolvedValue({});
      const mockClient = {
        contacts: { create: jest.fn().mockResolvedValue({ id: 'cont_001' }) },
        fundAccounts: { create: jest.fn().mockResolvedValue({ id: 'fa_001' }) }
      };
      const employee = {
        _id: 'emp2', name: 'Test User', empCode: 'EMP001', email: 'emp@test.com', phone: '9999',
        bankDetails: { ifscCode: 'HDFC0001', accountNumber: '12345' }
      };
      const result = await ensureFundAccount(mockClient, employee);
      expect(result).toBe('fa_001');
      expect(mockClient.contacts.create).toHaveBeenCalledTimes(1);
      expect(mockClient.fundAccounts.create).toHaveBeenCalledTimes(1);
      expect(Employee.updateOne).toHaveBeenCalledWith({ _id: 'emp2' }, { razorpayFundAccountId: 'fa_001' });
    });
  });

  describe('createPayout', () => {
    it('calls payouts.create with correct args and returns payoutId + status', async () => {
      process.env.RAZORPAYX_ACCOUNT_NUMBER = 'ACC123';
      const mockClient = {
        payouts: { create: jest.fn().mockResolvedValue({ id: 'pout_001', status: 'processing' }) }
      };
      const result = await createPayout(mockClient, 'fa_001', 100000, 'EMP001 May-2026');
      expect(mockClient.payouts.create).toHaveBeenCalledWith(expect.objectContaining({
        fund_account_id: 'fa_001',
        amount: 100000,
        currency: 'INR',
        mode: 'IMPS',
        purpose: 'salary'
      }));
      expect(result).toEqual({ payoutId: 'pout_001', status: 'processing' });
    });
  });

  describe('verifyWebhookSignature', () => {
    it('throws on invalid signature', () => {
      process.env.RAZORPAYX_WEBHOOK_SECRET = 'webhook_secret';
      expect(() => verifyWebhookSignature('body', 'bad_sig')).toThrow();
    });

    it('does not throw on valid HMAC signature', () => {
      const secret = 'webhook_secret';
      process.env.RAZORPAYX_WEBHOOK_SECRET = secret;
      const body = '{"event":"payout.processed"}';
      const sig = crypto.createHmac('sha256', secret).update(body).digest('hex');
      expect(() => verifyWebhookSignature(body, sig)).not.toThrow();
    });
  });
});
