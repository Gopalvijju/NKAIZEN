const crypto = require('crypto');
const Razorpay = require('razorpay');
const { decryptString } = require('../utils/crypto');
const Employee = require('../models/Employee.model');

function getClient(org) {
  let keyId, keySecret;
  if (org.payoutConfig && org.payoutConfig.mode === 'own_razorpayx') {
    keyId = decryptString(org.payoutConfig.razorpayxKeyId);
    keySecret = decryptString(org.payoutConfig.razorpayxKeySecret);
  } else {
    keyId = process.env.RAZORPAYX_KEY_ID;
    keySecret = process.env.RAZORPAYX_KEY_SECRET;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

async function ensureFundAccount(client, employee) {
  if (employee.razorpayFundAccountId) return employee.razorpayFundAccountId;

  const contact = await client.contacts.create({
    name: employee.name,
    email: employee.email || `${employee.empCode}@nkaizen.internal`,
    contact: employee.phone,
    type: 'employee',
    reference_id: employee.empCode
  });

  const fundAccount = await client.fundAccounts.create({
    contact_id: contact.id,
    account_type: 'bank_account',
    bank_account: {
      name: employee.name,
      ifsc: employee.bankDetails.ifscCode,
      account_number: employee.bankDetails.accountNumber
    }
  });

  await Employee.updateOne({ _id: employee._id }, { razorpayFundAccountId: fundAccount.id });
  return fundAccount.id;
}

async function createPayout(client, fundAccountId, amountPaise, narration) {
  const payout = await client.payouts.create({
    account_number: process.env.RAZORPAYX_ACCOUNT_NUMBER,
    fund_account_id: fundAccountId,
    amount: amountPaise,
    currency: 'INR',
    mode: 'IMPS',
    purpose: 'salary',
    queue_if_low_balance: true,
    narration
  });
  return { payoutId: payout.id, status: payout.status };
}

function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAYX_WEBHOOK_SECRET;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  if (expected !== signature) throw new Error('Invalid webhook signature');
}

module.exports = { getClient, ensureFundAccount, createPayout, verifyWebhookSignature };
