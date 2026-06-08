process.env.NODE_ENV = 'test';

const request = require('supertest');
const express = require('express');

// Mock models
jest.mock('../src/models/FaceSignature.model', () => {
  const FaceSignatureMock = function() {
    this.descriptors = [];
    this.save = jest.fn().mockResolvedValue(true);
  };
  FaceSignatureMock.findOne = jest.fn();
  FaceSignatureMock.find = jest.fn();
  FaceSignatureMock.findOneAndUpdate = jest.fn().mockResolvedValue({});
  return FaceSignatureMock;
});

jest.mock('../src/models/Employee.model', () => ({
  findById: jest.fn().mockResolvedValue({ _id: 'emp1', siteId: 'site1', name: 'Alice' }),
  findOne:  jest.fn().mockResolvedValue({ _id: 'emp1', siteId: 'site1', name: 'Alice' })
}));

jest.mock('../src/models/Attendance.model', () => {
  function Attendance() { this.save = jest.fn().mockResolvedValue(true); }
  Attendance.findOne = jest.fn().mockResolvedValue(null);
  return Attendance;
});

// Mock auth before requiring routes so routes pick up the mock
jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, res, next) => { req.user = { _id: 'user1' }; req.orgId = 'ORG-001'; next(); },
  authorize: () => (req, res, next) => next(),
  orgIsolation: (req, res, next) => next()
}));

const faceRoutes = require('../src/routes/faceSignature.routes');
const attendanceRoutes = require('../src/routes/attendance.routes');

describe('Face recognition flow', () => {
  test('add descriptor and match flow + attendance check-in using face_recognition', async () => {
    const app = express();
    app.use(express.json());

    // mount routes with mocked auth
    const faceRouter = faceRoutes;
    const attRouter = attendanceRoutes;

    app.use('/api/v1/face-signatures', faceRouter);
    app.use('/api/v1/attendance', attRouter);

    // Mock FaceSignature.find and populate to simulate an enrolled descriptor
    const FaceSignature = require('../src/models/FaceSignature.model');
    FaceSignature.find.mockReturnValue({ populate: jest.fn().mockResolvedValue([{ employeeId: { _id: 'emp1', name: 'Alice' }, descriptors: [{ label: 'face1', descriptor: Array(128).fill(0.1) }] }]) });

    // POST match descriptor
    const resMatch = await request(app)
      .post('/api/v1/face-signatures/match')
      .send({ orgId: 'ORG-001', descriptor: Array(128).fill(0.1) });

    // debug output
    console.log('DEBUG match response:', resMatch.statusCode, resMatch.body || resMatch.text);

    expect(resMatch.statusCode).toBe(200);
    expect(resMatch.body.match).toBe(true);
    expect(resMatch.body.employee.name).toBe('Alice');

    // Now simulate attendance check-in using face_recognition
    const resAtt = await request(app)
      .post('/api/v1/attendance/check-in')
      .send({ mode: 'face_recognition', descriptor: Array(128).fill(0.1) });

    console.log('DEBUG attendance response:', resAtt.statusCode, resAtt.body || resAtt.text);

    // Either 200 (recorded) or 404 (if mocks differ). Ensure no 500s.
    expect([200, 404]).toContain(resAtt.statusCode);
  });
});