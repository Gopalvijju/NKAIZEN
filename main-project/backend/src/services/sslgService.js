const Contract = require('../models/Contract.model');
const Attendance = require('../models/Attendance.model');
const SSLGLog = require('../models/SSLG.model');
const moment = require('moment');
const logger = require('../utils/logger');

class SSLGService {
  /**
   * Calculate daily SSLG metrics for a specific contract or site
   */
  async calculateDailyMetrics(orgId, contractId, date = new Date()) {
    try {
      const today = moment(date).startOf('day').toDate();
      const contract = await Contract.findOne({ _id: contractId, orgId }).populate('siteIds');
      
      if (!contract) return null;

      let totalSanctioned = 0;
      let totalDeployed = 0;
      const breaches = [];

      for (const site of contract.siteIds) {
        // Sanctioned strength from Site model
        const sanctioned = site.sanctionedStrength || 0;
        totalSanctioned += sanctioned;

        // Actual deployment from Attendance (ERP)
        const deployed = await Attendance.countDocuments({
          orgId,
          siteId: site._id,
          date: today,
          status: { $in: ['present', 'on_duty'] }
        });
        totalDeployed += deployed;

        // Check for Deployment Breach
        if (sanctioned > 0 && deployed < sanctioned) {
          breaches.push({
            parameter: `Manpower Deployment - ${site.siteName}`,
            expected: sanctioned.toString(),
            actual: deployed.toString(),
            severity: (deployed / sanctioned < 0.8) ? 'critical' : 'medium',
            status: 'open'
          });
        }
      }

      // Peace of Mind Score Calculation
      // 100 base - (10 points per 10% deployment gap) - (5 points per breach)
      const deploymentRate = totalSanctioned > 0 ? (totalDeployed / totalSanctioned) : 1;
      let pomScore = deploymentRate * 100;
      
      // Additional penalties
      pomScore -= (breaches.length * 5);
      pomScore = Math.max(0, Math.min(100, Math.round(pomScore)));

      const sslgLog = await SSLGLog.findOneAndUpdate(
        { orgId, contractId, date: today },
        {
          sanctionedStrength: totalSanctioned,
          actualDeployment: totalDeployed,
          attendanceRate: deploymentRate * 100,
          peaceOfMindScore: pomScore,
          breaches,
          lastCalculated: new Date()
        },
        { upsert: true, new: true }
      );

      return sslgLog;
    } catch (err) {
      logger.error('SSLG Calculation Failed:', err);
      throw err;
    }
  }

  /**
   * Get historical SSLG data for a client/contract
   */
  async getContractHistory(orgId, contractId, days = 30) {
    const startDate = moment().subtract(days, 'days').startOf('day').toDate();
    return await SSLGLog.find({ 
      orgId, 
      contractId, 
      date: { $gte: startDate } 
    }).sort({ date: 1 });
  }

  /**
   * Trigger auto-credit logic for monthly billing
   */
  async calculateServiceCredits(orgId, contractId, month) {
    const startOfMonth = moment(month).startOf('month').toDate();
    const endOfMonth = moment(month).endOf('month').toDate();
    
    const logs = await SSLGLog.find({
      orgId,
      contractId,
      date: { $gte: startOfMonth, $lte: endOfMonth }
    });

    const averagePomScore = logs.reduce((acc, log) => acc + log.peaceOfMindScore, 0) / logs.length;
    let creditPercent = 0;

    if (averagePomScore < 95 && averagePomScore >= 90) creditPercent = 2; // 2% credit
    else if (averagePomScore < 90 && averagePomScore >= 80) creditPercent = 5;
    else if (averagePomScore < 80) creditPercent = 10;

    return { averagePomScore, creditPercent, logsAnalyzed: logs.length };
  }
}

module.exports = new SSLGService();
