const express = require('express');
const router = express.Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const controller = require('../controllers/faceSignature.controller');

// All face-signature routes require authentication + org isolation
router.use(authenticate);
router.use(orgIsolation);

// POST /api/v1/face-signatures  -> Enroll a facial descriptor for an employee
router.post('/', controller.addDescriptor);

// POST /api/v1/face-signatures/match -> Match a submitted descriptor against stored signatures
router.post('/match', controller.matchDescriptor);

// POST /api/v1/face-signatures/batch -> Batch enroll multiple descriptors
router.post('/batch', controller.batchEnroll);

// POST /api/v1/face-signatures/validate -> Validate descriptor format before enrollment
router.post('/validate', controller.validateDescriptor);

// GET /api/v1/face-signatures/stats/organization -> Organization-wide face signature statistics
router.get('/stats/organization', controller.getOrgStatistics);

// GET /api/v1/face-signatures/:employeeId -> Get all face signatures for a specific employee
router.get('/:employeeId', controller.getSignatures);

// POST /api/v1/face-signatures/:employeeId/consolidate -> Consolidate descriptors into average
router.post('/:employeeId/consolidate', controller.consolidateDescriptors);

// DELETE /api/v1/face-signatures/:employeeId/descriptors/:descriptorId -> Remove a specific descriptor
router.delete('/:employeeId/descriptors/:descriptorId', controller.deleteDescriptor);

// POST /api/v1/face-signatures/admin/purge-stale -> Purge stale descriptors (Admin only)
router.post('/admin/purge-stale', controller.purgeStaleDescriptors);

// DELETE /api/v1/face-signatures/admin/clear-all -> Clear all signatures (Admin only, requires confirmation)
router.delete('/admin/clear-all', controller.clearAllSignatures);

module.exports = router;
