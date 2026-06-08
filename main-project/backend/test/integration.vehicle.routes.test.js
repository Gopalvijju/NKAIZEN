// Integration tests for Vehicle/Fleet routes — list, register, trip, fuel, history
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testsecret';
process.env.JWT_REFRESH_SECRET = 'refreshsecret';

const request = require('supertest');
const express = require('express');

jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, res, next) => { req.user = { _id: 'u1', role: 'ops_mgr', employeeId: 'e1' }; req.orgId = 'ORG-001'; next(); },
  authorize: (..._roles) => (req, res, next) => next(),
  orgIsolation: (req, res, next) => next(),
}));

jest.mock('../src/models/Vehicle.model', () => ({
  find: jest.fn().mockResolvedValue([{ _id: 'v1', regNo: 'KA-01-AB-1234', model: 'Dzire', status: 'Available' }]),
  create: jest.fn().mockResolvedValue({ _id: 'v2', regNo: 'KA-02-CD-5678' }),
  findOneAndUpdate: jest.fn().mockResolvedValue({ _id: 'v1' }),
}));

jest.mock('../src/models/VehicleLog.model', () => ({
  create: jest.fn().mockImplementation((d) => Promise.resolve({ _id: 'log1', ...d })),
  find: jest.fn().mockReturnValue({ sort: jest.fn().mockReturnValue({ limit: jest.fn().mockResolvedValue([{ _id: 'log1', type: 'trip' }]) }) }),
}));

const vehicleRoutes = require('../src/routes/vehicle.routes');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/vehicles', vehicleRoutes);
  return app;
}

describe('Vehicle/Fleet routes', () => {
  afterEach(() => jest.clearAllMocks());

  test('GET /vehicles lists org vehicles', async () => {
    const res = await request(makeApp()).get('/api/v1/vehicles');
    expect(res.statusCode).toBe(200);
    expect(res.body.vehicles).toHaveLength(1);
    expect(res.body.vehicles[0].regNo).toBe('KA-01-AB-1234');
  });

  test('POST /vehicles registers a vehicle', async () => {
    const res = await request(makeApp()).post('/api/v1/vehicles').send({ regNo: 'KA-02-CD-5678', model: 'Ertiga', type: 'SUV' });
    expect(res.statusCode).toBe(201);
  });

  test('POST /vehicles/:id/trip logs a trip (org-scoped odometer update)', async () => {
    const res = await request(makeApp()).post('/api/v1/vehicles/v1/trip').send({ startOdometer: 1000, endOdometer: 1080, purpose: 'Site visit' });
    expect(res.statusCode).toBe(201);
    const Vehicle = require('../src/models/Vehicle.model');
    // IDOR fix: odometer update must be org-scoped
    expect(Vehicle.findOneAndUpdate).toHaveBeenCalledWith({ _id: 'v1', orgId: 'ORG-001' }, expect.any(Object));
  });

  test('POST /vehicles/:id/fuel logs fuel', async () => {
    const res = await request(makeApp()).post('/api/v1/vehicles/v1/fuel').send({ litres: 30, cost: 3000 });
    expect([200, 201]).toContain(res.statusCode);
  });

  test('GET /vehicles/:id/history returns logs', async () => {
    const res = await request(makeApp()).get('/api/v1/vehicles/v1/history');
    expect(res.statusCode).toBe(200);
  });
});
