jest.mock('../../src/models/User.model');
jest.mock('../../src/models/Organization.model');
jest.mock('nodemailer');

const User = require('../../src/models/User.model');
const Organization = require('../../src/models/Organization.model');
const nodemailer = require('nodemailer');

const mockTransport = { sendMail: jest.fn().mockResolvedValue({}) };
nodemailer.createTransport = jest.fn().mockReturnValue(mockTransport);

const { createTenant, verifyEmail } = require('../../src/services/onboardingService');

describe('onboardingService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('createTenant', () => {
    it('creates user and org, returns userId and orgId', async () => {
      User.findOne = jest.fn().mockResolvedValue(null);
      User.hashPassword = jest.fn().mockResolvedValue('hashed');
      const mockUser = { _id: 'uid1', save: jest.fn().mockResolvedValue(true) };
      User.mockImplementation(() => mockUser);
      const mockOrg = { orgId: 'secureguard-001', save: jest.fn().mockResolvedValue(true) };
      Organization.mockImplementation(() => mockOrg);

      const result = await createTenant('Arvind', 'a@test.com', 'Pass@123', '9876543210', 'SecureGuard');
      expect(result).toHaveProperty('orgId');
      expect(mockTransport.sendMail).toHaveBeenCalledTimes(1);
    });

    it('throws if email already registered', async () => {
      User.findOne = jest.fn().mockResolvedValue({ _id: 'existing' });
      await expect(createTenant('A', 'dup@test.com', 'p', '9', 'Org'))
        .rejects.toThrow('Email already registered');
    });
  });

  describe('verifyEmail', () => {
    it('throws if OTP expired', async () => {
      const bcrypt = require('bcryptjs');
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true);
      User.findOne = jest.fn().mockResolvedValue({
        emailOtpExpiry: new Date(Date.now() - 1000),
        emailOtpHash: 'hash'
      });
      await expect(verifyEmail('a@test.com', '123456')).rejects.toThrow('OTP expired');
    });
  });
});
