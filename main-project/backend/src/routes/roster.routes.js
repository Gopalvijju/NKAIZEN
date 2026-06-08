const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const Roster = require('../models/Roster.model');
const Site = require('../models/Site.model');
const moment = require('moment');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/operations/roster
router.get('/', async (req, res, next) => {
  try {
    const { siteId, startDate, endDate } = req.query;
    const filter = { orgId: req.orgId };
    
    if (siteId) filter.siteId = siteId;
    if (startDate && endDate) {
      filter.date = { 
        $gte: moment(startDate).startOf('day').toDate(), 
        $lte: moment(endDate).endOf('day').toDate() 
      };
    }

    const roster = await Roster.find(filter)
      .populate('employeeId', 'name empCode designation')
      .populate('reliefEmployeeId', 'name empCode')
      .sort({ date: 1, shift: 1 });

    res.json({ roster });
  } catch (err) { next(err); }
});

// POST /api/v1/operations/roster/bulk
router.post('/bulk', async (req, res, next) => {
  try {
    const { siteId, schedules } = req.body; // schedules: [{ employeeId, date, shift, notes }]
    
    const operations = schedules.map(s => ({
      updateOne: {
        filter: { 
          orgId: req.orgId, 
          siteId, 
          employeeId: s.employeeId, 
          date: moment(s.date).startOf('day').toDate() 
        },
        update: { $set: { ...s, orgId: req.orgId, siteId, date: moment(s.date).startOf('day').toDate() } },
        upsert: true
      }
    }));

    const result = await Roster.bulkWrite(operations);
    res.json({ message: 'Roster updated', result });
  } catch (err) { next(err); }
});

// GET /api/v1/operations/roster/gaps
router.get('/gaps', async (req, res, next) => {
  try {
    const { date = new Date(), siteId } = req.query;
    const targetDate = moment(date).startOf('day').toDate();
    
    const rosterFilter = { orgId: req.orgId, date: targetDate, status: { $ne: 'cancelled' } };
    if (siteId) rosterFilter.siteId = siteId;

    const [planned, site] = await Promise.all([
      Roster.find(rosterFilter).populate('employeeId', 'name empCode'),
      siteId ? Site.findOne({ _id: siteId, orgId: req.orgId }) : null  // org-scoped (IDOR)
    ]);

    // This would ideally join with Attendance to find who hasn't checked in yet
    // For now, returning planned vs sanctioned
    const summary = {
      date: targetDate,
      sanctioned: site ? site.sanctionedStrength : 0,
      planned: planned.length,
      gap: site ? Math.max(0, site.sanctionedStrength - planned.length) : 0,
      details: planned
    };

    res.json(summary);
  } catch (err) { next(err); }
});

module.exports = router;
