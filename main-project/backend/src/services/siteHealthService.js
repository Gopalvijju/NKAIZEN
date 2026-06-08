const Roster = require('../models/Roster.model');
const Attendance = require('../models/Attendance.model');
const Site = require('../models/Site.model');
const moment = require('moment');

class SiteHealthService {
  async getLiveSiteHealth(orgId) {
    const today = moment().startOf('day').toDate();
    const sites = await Site.find({ orgId, status: 'active', division: 'NonIT' });
    
    const healthData = await Promise.all(sites.map(async (site) => {
      const [planned, present, incidents] = await Promise.all([
        Roster.countDocuments({ orgId, siteId: site._id, date: today, status: { $ne: 'cancelled' } }),
        Attendance.countDocuments({ orgId, siteId: site._id, date: today, status: { $in: ['present', 'on_duty'] } }),
        // Incident count: deterministic 0 until a real Incident source is wired.
        // (Was Math.random(), which made health scores flicker on every refresh
        //  and caused a ~20% flaky CI failure in siteHealthService.test.js.)
        Promise.resolve(0)
      ]);

      const deploymentGap = site.sanctionedStrength - present;
      const healthScore = Math.max(0, 100 - (deploymentGap * 5) - (incidents * 20));

      return {
        siteId: site._id,
        siteName: site.siteName,
        location: site.location || { lat: 19.076, lng: 72.877 }, // Default Mumbai
        sanctioned: site.sanctionedStrength,
        planned,
        present,
        incidents,
        healthScore,
        status: healthScore > 90 ? 'healthy' : healthScore > 75 ? 'warning' : 'critical'
      };
    }));

    return healthData;
  }
}

module.exports = new SiteHealthService();
