const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

// Mock Models
jest.mock('../../src/models/Attendance.model');
jest.mock('../../src/models/Employee.model');
jest.mock('../../src/models/Site.model');
jest.mock('../../src/models/User.model');

const Attendance = require('../../src/models/Attendance.model');
const Employee = require('../../src/models/Employee.model');
const Site = require('../../src/models/Site.model');
const User = require('../../src/models/User.model');

const { app } = require('../../src/app');

describe('Geofenced Attendance Unit Tests (Mocked)', () => {
  let token;
  let mockUser;

  beforeAll(() => {
    process.env.JWT_SECRET = 'testsecret';
    mockUser = { _id: new mongoose.Types.ObjectId().toString(), role: 'employee', orgId: 'ORG-001' };
    token = jwt.sign({ userId: mockUser._id, role: mockUser.role, orgId: mockUser.orgId }, process.env.JWT_SECRET);
    
    // Mock User.findById for authenticate middleware
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({ ...mockUser, isActive: true })
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should ALLOW check-in when WITHIN geofence', async () => {
    const siteId = new mongoose.Types.ObjectId().toString();
    const employeeId = new mongoose.Types.ObjectId().toString();

    Employee.findOne.mockResolvedValue({
      _id: employeeId,
      siteId: siteId,
      name: 'Test Guard'
    });

    Site.findOne.mockResolvedValue({
      _id: siteId,
      latitude: 12.9716,
      longitude: 77.5946,
      geofenceRadius: 500,
      siteName: 'Bangalore Office'
    });

    Attendance.findOne.mockResolvedValue(null);
    Attendance.prototype.save = jest.fn().mockResolvedValue(true);

    const res = await request(app)
      .post('/api/v1/attendance/check-in')
      .set('Authorization', `Bearer ${token}`)
      .send({
        employeeId: employeeId,
        latitude: 12.9717, // 11 meters away
        longitude: 77.5947
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Check-in recorded');
  });

  test('should REJECT check-in when OUTSIDE geofence', async () => {
    const siteId = new mongoose.Types.ObjectId().toString();
    const employeeId = new mongoose.Types.ObjectId().toString();

    Employee.findOne.mockResolvedValue({
      _id: employeeId,
      siteId: siteId
    });

    Site.findOne.mockResolvedValue({
      _id: siteId,
      latitude: 12.9716,
      longitude: 77.5946,
      geofenceRadius: 200
    });

    const res = await request(app)
      .post('/api/v1/attendance/check-in')
      .set('Authorization', `Bearer ${token}`)
      .send({
        employeeId: employeeId,
        latitude: 13.0827, // Chennai
        longitude: 80.2707
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Geofence violation');
  });
});
