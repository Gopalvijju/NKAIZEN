const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const Attendance = require('../models/Attendance.model');
const Employee = require('../models/Employee.model');
const faceSignatureService = require('../services/faceSignatureService');
const Site = require('../models/Site.model');
const moment = require('moment');

/**
 * Helper to calculate distance between two points in meters (Haversine formula)
 */
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

router.use(authenticate);
router.use(orgIsolation);

// POST /api/v1/attendance/check-in
router.post('/check-in', async (req, res, next) => {
  try {
    let { employeeId, mode, latitude, longitude, siteId: manualSiteId, descriptor } = req.body;
    const today = moment().startOf('day').toDate();

    // If using face recognition mode, delegate to the full-featured faceSignatureService
    if (mode === 'face_recognition') {
      if (!descriptor || !Array.isArray(descriptor)) {
        return res.status(400).json({ error: 'Invalid payload: descriptor(array) is required for face_recognition' });
      }

      const matchResult = await faceSignatureService.matchDescriptor({
        orgId: req.orgId,
        descriptor
      });

      if (matchResult.match && matchResult.employee) {
        employeeId = matchResult.employee._id;
      } else {
        return res.status(404).json({
          error: 'Face not recognized',
          distance: matchResult.distance === Infinity ? null : matchResult.distance,
          reason: matchResult.reason,
          effectiveThreshold: matchResult.effectiveThreshold
        });
      }
    }

    let record = await Attendance.findOne({ orgId: req.orgId, employeeId, date: today });
    if (record && record.checkIn && record.checkIn.time) {
      return res.status(409).json({ error: 'Already checked in today' });
    }

    // Geofencing Validation — org-scoped to prevent cross-tenant access (IDOR)
    const employee = await Employee.findOne({ _id: employeeId, orgId: req.orgId });
    if (!employee) return res.status(404).json({ error: 'Employee not found' });

    const siteId = manualSiteId || employee.siteId;
    let isGeofenced = false;
    let distance = null;

    if (siteId && latitude && longitude) {
      const site = await Site.findOne({ _id: siteId, orgId: req.orgId });
      if (site && site.latitude && site.longitude) {
        distance = getDistance(latitude, longitude, site.latitude, site.longitude);
        const radius = site.geofenceRadius || 200;
        
        if (distance > radius) {
          return res.status(403).json({ 
            error: 'Geofence violation', 
            message: `You are ${Math.round(distance)}m away from the site. Allowed: ${radius}m`,
            details: { distance, allowedRadius: radius, siteName: site.siteName }
          });
        }
        isGeofenced = true;
      }
    }

    if (!record) {
      record = new Attendance({ 
        orgId: req.orgId, 
        employeeId, 
        siteId,
        date: today, 
        status: 'present' 
      });
    }

    record.checkIn = { 
      time: new Date(), 
      mode: mode || 'mobile_gps', 
      latitude, 
      longitude, 
      markedBy: req.user._id 
    };
    record.status = 'present';
    record.remarks = isGeofenced ? `Geofenced check-in (${Math.round(distance)}m)` : 'Check-in without geofence';
    
    await record.save();

    res.json({ message: 'Check-in recorded', attendance: record });
  } catch (err) { next(err); }
});

// POST /api/v1/attendance/check-out
router.post('/check-out', async (req, res, next) => {
  try {
    const { employeeId, mode, latitude, longitude } = req.body;
    const today = moment().startOf('day').toDate();

    const record = await Attendance.findOne({ orgId: req.orgId, employeeId, date: today });
    if (!record) return res.status(404).json({ error: 'No check-in found for today' });

    record.checkOut = { time: new Date(), mode: mode || 'mobile_gps', latitude, longitude };
    if (record.checkIn.time) {
      record.workedHours = (new Date() - new Date(record.checkIn.time)) / (1000 * 60 * 60);
      if (record.workedHours > 8) record.overtimeHours = record.workedHours - 8;
    }
    await record.save();

    res.json({ message: 'Check-out recorded', attendance: record });
  } catch (err) { next(err); }
});

// GET /api/v1/attendance/daily
router.get('/daily', async (req, res, next) => {
  try {
    const { date, siteId } = req.query;
    const queryDate = date ? moment(date).startOf('day').toDate() : moment().startOf('day').toDate();
    const filter = { orgId: req.orgId, date: queryDate };
    if (siteId) filter.siteId = siteId;

    const records = await Attendance.find(filter).populate('employeeId', 'name empCode designation');
    const summary = { present: 0, absent: 0, leave: 0, halfDay: 0, wfh: 0 };
    records.forEach(r => { summary[r.status] = (summary[r.status] || 0) + 1; });

    res.json({ date: queryDate, records, summary, total: records.length });
  } catch (err) { next(err); }
});

// GET /api/v1/attendance/monthly/:employeeId
router.get('/monthly/:employeeId', async (req, res, next) => {
  try {
    const { month } = req.query;
    const start = moment(month).startOf('month').toDate();
    const end = moment(month).endOf('month').toDate();

    const records = await Attendance.find({
      orgId: req.orgId, employeeId: req.params.employeeId, date: { $gte: start, $lte: end }
    }).sort({ date: 1 });

    let present = 0, absent = 0, leave = 0, otHours = 0;
    records.forEach(r => {
      if (['present', 'on_duty', 'wfh'].includes(r.status)) present++;
      else if (r.status === 'absent') absent++;
      else if (r.status === 'leave') leave++;
      otHours += r.overtimeHours || 0;
    });

    res.json({ records, summary: { present, absent, leave, otHours, totalDays: records.length } });
  } catch (err) { next(err); }
});

// POST /api/v1/attendance/bulk-mark
router.post('/bulk-mark', async (req, res, next) => {
  try {
    const { records } = req.body;
    const results = { success: 0, errors: 0 };

    for (const rec of records) {
      try {
        await Attendance.findOneAndUpdate(
          { orgId: req.orgId, employeeId: rec.employeeId, date: rec.date },
          { $set: { status: rec.status, shiftName: rec.shiftName, nightShift: rec.nightShift, remarks: rec.remarks, isBilled: rec.isBilled } },
          { upsert: true, new: true }
        );
        results.success++;
      } catch { results.errors++; }
    }

    res.json({ message: 'Bulk attendance marked', results });
  } catch (err) { next(err); }
});

module.exports = router;
