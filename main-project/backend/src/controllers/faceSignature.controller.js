/**
 * Face Signature Controller — COMPLETE IMPLEMENTATION
 * Handles all HTTP endpoints for face signature operations including
 * enrollment, matching, batch enrollment, consolidation, and purge.
 */
const faceSignatureService = require('../services/faceSignatureService');
const FaceSignature = require('../models/FaceSignature.model');
const logger = require('../utils/logger');

/** POST /api/v1/face-signatures — Enroll a facial descriptor */
exports.addDescriptor = async (req, res, next) => {
  try {
    const orgId = req.orgId;
    const { employeeId, descriptor, label, source } = req.body;
    if (!employeeId || !descriptor) return res.status(400).json({ error: 'Missing required fields', required: ['employeeId','descriptor'] });
    const result = await faceSignatureService.addDescriptor({ orgId, employeeId, descriptor, label, source: source||'enrollment' });
    res.status(201).json({ ok: true, message: 'Descriptor enrolled', faceSignatureId: result._id, employeeId, totalDescriptors: result.descriptors.length, quality: result.descriptors[result.descriptors.length-1]?.confidence });
  } catch (err) { logger.error(`addDescriptor: ${err.message}`); next(err); }
};

/** POST /api/v1/face-signatures/match — Match against stored signatures */
exports.matchDescriptor = async (req, res, next) => {
  try {
    const orgId = req.orgId;
    const { descriptor, threshold } = req.body;
    if (!descriptor) return res.status(400).json({ error: 'descriptor required' });
    const result = await faceSignatureService.matchDescriptor({ orgId, descriptor, threshold });
    if (result.match) {
      await FaceSignature.findOneAndUpdate({ orgId, employeeId: result.employee._id },{ $set:{ lastMatchedAt:new Date(), lastMatchedBy:req.user?._id?.toString() }});
      res.json({ match:true, employee:{ _id:result.employee._id, empCode:result.employee.empCode, name:result.employee.name, designation:result.employee.designation }, label:result.label, distance:parseFloat(result.distance.toFixed(6)), cosine:parseFloat(result.cosine.toFixed(4)), confidence:result.confidence, source:result.source, matchMethod:result.matchMethod, effectiveThreshold:result.effectiveThreshold });
    } else {
      res.json({ match:false, reason:result.reason, distance:result.distance===Infinity?null:parseFloat(result.distance.toFixed(6)), cosine:result.cosine, effectiveThreshold:result.effectiveThreshold });
    }
  } catch (err) { logger.error(`matchDescriptor: ${err.message}`); next(err); }
};

/** POST /api/v1/face-signatures/batch — Batch enroll multiple descriptors */
exports.batchEnroll = async (req, res, next) => {
  try {
    const { entries } = req.body;
    if (!Array.isArray(entries)||entries.length===0) return res.status(400).json({ error:'entries array required' });
    const result = await faceSignatureService.batchEnroll({ orgId:req.orgId, entries });
    res.status(201).json({ ok:true, ...result });
  } catch (err) { logger.error(`batchEnroll: ${err.message}`); next(err); }
};

/** POST /api/v1/face-signatures/:employeeId/consolidate — Merge descriptors */
exports.consolidateDescriptors = async (req, res, next) => {
  try {
    const result = await faceSignatureService.consolidateDescriptors(req.orgId, req.params.employeeId);
    if (!result) return res.status(404).json({ error:'No signatures found' });
    res.json({ ok:true, message:'Descriptors consolidated', totalDescriptors:result.descriptors.length });
  } catch (err) { logger.error(`consolidate: ${err.message}`); next(err); }
};

/** POST /api/v1/face-signatures/validate — Validate descriptor format */
exports.validateDescriptor = async (req, res, next) => {
  try {
    const { descriptor } = req.body;
    if (!descriptor) return res.status(400).json({ error:'descriptor required' });
    const isValid = faceSignatureService.validateDescriptor(descriptor);
    const quality = isValid ? faceSignatureService.computeQualityScore(descriptor) : 0;
    res.json({ ok:true, isValid, length:Array.isArray(descriptor)?descriptor.length:0, quality, ...(isValid?{}:{ errors:['Descriptor must be a numeric array with 1-1024 elements'] }) });
  } catch (err) { logger.error(`validate: ${err.message}`); next(err); }
};

/** GET /api/v1/face-signatures/:employeeId — Get signatures for employee */
exports.getSignatures = async (req, res, next) => {
  try {
    const result = await faceSignatureService.getSignaturesByEmployee(req.orgId, req.params.employeeId);
    if (!result) return res.status(404).json({ error:'No face signatures found' });
    res.json({ ok:true, faceSignatureId:result._id, employee:{ _id:result.employeeId._id, empCode:result.employeeId.empCode, name:result.employeeId.name, designation:result.employeeId.designation }, totalDescriptors:result.descriptors.length, descriptors:result.descriptors.map(d=>({ _id:d._id, label:d.label, source:d.source, confidence:d.confidence, createdAt:d.createdAt })), status:result.status, lastMatchedAt:result.lastMatchedAt, createdAt:result.createdAt, updatedAt:result.updatedAt });
  } catch (err) { logger.error(`getSignatures: ${err.message}`); next(err); }
};

/** DELETE /api/v1/face-signatures/:employeeId/descriptors/:descriptorId */
exports.deleteDescriptor = async (req, res, next) => {
  try {
    const result = await faceSignatureService.deleteDescriptor(req.orgId, req.params.employeeId, req.params.descriptorId);
    res.json({ ok:true, message:'Descriptor deleted', totalDescriptorsRemaining:result.descriptors.length });
  } catch (err) { logger.error(`deleteDescriptor: ${err.message}`); next(err); }
};

/** GET /api/v1/face-signatures/stats/organization — Org-wide stats */
exports.getOrgStatistics = async (req, res, next) => {
  try {
    const stats = await faceSignatureService.getOrgStatistics(req.orgId);
    res.json({ ok:true, orgId:req.orgId, statistics:stats });
  } catch (err) { logger.error(`getOrgStatistics: ${err.message}`); next(err); }
};

/** POST /api/v1/face-signatures/admin/purge-stale — Purge old descriptors */
exports.purgeStaleDescriptors = async (req, res, next) => {
  try {
    if (!['admin','super_admin'].includes(req.user?.role)) return res.status(403).json({ error:'Forbidden' });
    const { maxAgeDays } = req.body;
    const result = await faceSignatureService.purgeStaleDescriptors(req.orgId, maxAgeDays||365);
    res.json({ ok:true, ...result });
  } catch (err) { logger.error(`purge: ${err.message}`); next(err); }
};

/** DELETE /api/v1/face-signatures/admin/clear-all — Clear all (ADMIN) */
exports.clearAllSignatures = async (req, res, next) => {
  try {
    if (!['admin','super_admin'].includes(req.user?.role)) return res.status(403).json({ error:'Forbidden' });
    const { confirm } = req.body;
    if (!confirm) return res.status(400).json({ error:'Set confirm: true to proceed' });
    const result = await faceSignatureService.clearAllSignatures(req.orgId, true);
    res.json({ ok:true, message:'All signatures cleared', deletedCount:result.deletedCount });
  } catch (err) { logger.error(`clearAll: ${err.message}`); next(err); }
};
