const { AuditLog } = require('../database/postgres.models');
const logger = require('../utils/logger');

/**
 * Service to handle immutable audit logging for enterprise security.
 */
class AuditService {
  /**
   * Records an audit event.
   * @param {Object} data - Audit data.
   * @param {string} data.userId - ID of the user performing the action.
   * @param {string} data.orgId - Organization ID.
   * @param {string} data.action - Action performed (e.g., 'UPDATE_PAYROLL').
   * @param {string} data.module - Module affected.
   * @param {Object} data.details - JSON details of the change.
   * @param {string} data.ip - IP address of the requester.
   */
  async record(data) {
    try {
      await AuditLog.create({
        orgId: data.orgId,
        userId: data.userId,
        action: data.action,
        module: data.module,
        afterValue: typeof data.details === 'object' ? JSON.stringify(data.details) : data.details,
        ipAddress: data.ip,
        createdAt: new Date()
      });
      logger.info(`Audit Log: ${data.action} by ${data.userId} in ${data.module}`);
    } catch (err) {
      logger.error('Failed to record audit log:', err);
    }
  }
}

module.exports = new AuditService();
