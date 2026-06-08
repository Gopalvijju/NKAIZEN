const router = require('express').Router();
const { authenticate, authorize, orgIsolation } = require('../middleware/auth');
const Vehicle = require('../models/Vehicle.model');
const VehicleLog = require('../models/VehicleLog.model');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/vehicles
router.get('/', async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find({ orgId: req.orgId });
    res.json({ vehicles });
  } catch (err) { next(err); }
});

// POST /api/v1/vehicles
router.post('/', authorize('super_admin', 'ops_mgr', 'fleet_mgr'), async (req, res, next) => {
  try {
    const vehicle = await Vehicle.create({ ...req.body, orgId: req.orgId });
    res.status(201).json({ vehicle });
  } catch (err) { next(err); }
});

// POST /api/v1/vehicles/:id/trip
router.post('/:id/trip', async (req, res, next) => {
  try {
    const { startOdometer, endOdometer, startLocation, endLocation, purpose } = req.body;
    const distanceKm = endOdometer - startOdometer;

    const log = await VehicleLog.create({
      orgId: req.orgId,
      vehicleId: req.params.id,
      driverId: req.user.employeeId,
      type: 'trip',
      trip: {
        startOdometer,
        endOdometer,
        distanceKm,
        startLocation,
        endLocation,
        purpose,
        startTime: new Date()
      }
    });

    // Update vehicle odometer — org-scoped to prevent cross-tenant writes (IDOR)
    await Vehicle.findOneAndUpdate({ _id: req.params.id, orgId: req.orgId }, { currentOdometer: endOdometer });

    res.status(201).json({ log });
  } catch (err) { next(err); }
});

// POST /api/v1/vehicles/:id/fuel
router.post('/:id/fuel', async (req, res, next) => {
  try {
    const { quantityLitres, cost, odometerReading, stationName } = req.body;

    const log = await VehicleLog.create({
      orgId: req.orgId,
      vehicleId: req.params.id,
      driverId: req.user.employeeId,
      type: 'fuel',
      fuel: {
        quantityLitres,
        cost,
        odometerReading,
        stationName
      }
    });

    res.status(201).json({ log });
  } catch (err) { next(err); }
});

// GET /api/v1/vehicles/:id/history
router.get('/:id/history', async (req, res, next) => {
  try {
    const history = await VehicleLog.find({ vehicleId: req.params.id, orgId: req.orgId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ history });
  } catch (err) { next(err); }
});

module.exports = router;
