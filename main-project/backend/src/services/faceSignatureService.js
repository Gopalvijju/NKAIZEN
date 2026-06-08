/**
 * Face Signature Service — COMPLETE IMPLEMENTATION
 * Multi-descriptor enrollment with quality scoring, dual-metric matching,
 * auto-threshold tuning, batch enrollment, and descriptor consolidation.
 */
const FaceSignature = require('../models/FaceSignature.model');
const Employee = require('../models/Employee.model');
const { FACE_THRESHOLD } = require('../config/faceConfig');
const logger = require('../utils/logger');

function euclideanDistance(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) throw new Error('Invalid descriptors');
  let sum = 0;
  for (let i = 0; i < a.length; i++) { const d = (a[i]||0)-(b[i]||0); sum += d*d; }
  return Math.sqrt(sum);
}

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) throw new Error('Invalid descriptors');
  let dot=0, nA=0, nB=0;
  for (let i=0;i<a.length;i++) { dot+=(a[i]||0)*(b[i]||0); nA+=(a[i]||0)**2; nB+=(b[i]||0)**2; }
  const d = Math.sqrt(nA)*Math.sqrt(nB);
  return d===0?0:dot/d;
}

function computeQualityScore(descriptor) {
  if (!Array.isArray(descriptor)||descriptor.length===0) return 0;
  const mean = descriptor.reduce((s,v)=>s+v,0)/descriptor.length;
  const variance = descriptor.reduce((s,v)=>s+Math.pow(v-mean,2),0)/descriptor.length;
  return parseFloat(Math.min(variance/0.02,1).toFixed(4));
}

function averageDescriptors(descriptors) {
  if (!descriptors||descriptors.length===0) return [];
  if (descriptors.length===1) return [...descriptors[0]];
  const len = descriptors[0].length;
  const avg = new Array(len).fill(0);
  for (const d of descriptors) for (let i=0;i<len;i++) avg[i]+=(d[i]||0);
  for (let i=0;i<len;i++) avg[i]/=descriptors.length;
  return avg;
}

function validateDescriptor(descriptor) {
  if (!Array.isArray(descriptor)) return false;
  if (descriptor.length<1||descriptor.length>1024) return false;
  return descriptor.every(v=>typeof v==='number'&&!isNaN(v));
}

function autoTuneThreshold(enrolledCount, base) {
  if (enrolledCount<=10) return base;
  if (enrolledCount<=50) return base*0.92;
  if (enrolledCount<=200) return base*0.85;
  return base*0.78;
}

async function addDescriptor({ orgId, employeeId, descriptor, label, source='enrollment' }) {
  if (!orgId||!employeeId) throw new Error('orgId and employeeId are required');
  if (!validateDescriptor(descriptor)) throw new Error('Invalid descriptor');
  const employee = await Employee.findById(employeeId);
  if (!employee) throw new Error('Employee not found');
  const quality = computeQualityScore(descriptor);
  let doc = await FaceSignature.findOne({ orgId, employeeId });
  if (doc&&doc.descriptors&&doc.descriptors.length>0) {
    for (const ex of doc.descriptors) {
      if (euclideanDistance(descriptor, ex.descriptor)<0.15) {
        logger.info(`Skipping duplicate descriptor for ${employeeId}`);
        return doc;
      }
    }
  }
  const entry = { label: label||`descriptor-${Date.now()}`, descriptor, source, confidence: quality, createdAt: new Date() };
  if (!doc) {
    doc = new FaceSignature({ orgId, employeeId, descriptors: [entry] });
    logger.info(`Created FaceSignature for ${employeeId} (quality=${quality})`);
  } else {
    doc.descriptors.push(entry);
    logger.info(`Added descriptor for ${employeeId} (quality=${quality}, total=${doc.descriptors.length})`);
  }
  await doc.save();
  return doc;
}

async function batchEnroll({ orgId, entries }) {
  if (!orgId) throw new Error('orgId is required');
  if (!Array.isArray(entries)||entries.length===0) throw new Error('entries required');
  const results = { success:0, errors:[], total:entries.length };
  for (const e of entries) {
    try { await addDescriptor({ orgId, employeeId:e.employeeId, descriptor:e.descriptor, label:e.label, source:e.source||'import' }); results.success++; }
    catch (err) { results.errors.push({ employeeId:e.employeeId, error:err.message }); }
  }
  logger.info(`Batch enrollment: ${results.success}/${results.total} ok`);
  return results;
}

async function consolidateDescriptors(orgId, employeeId) {
  if (!orgId||!employeeId) throw new Error('orgId and employeeId required');
  const doc = await FaceSignature.findOne({ orgId, employeeId });
  if (!doc||!doc.descriptors||doc.descriptors.length<=1) return doc;
  const avg = averageDescriptors(doc.descriptors.map(d=>d.descriptor));
  doc.descriptors = [{ label:`consolidated-${Date.now()}`, descriptor:avg, source:'consolidation', confidence:computeQualityScore(avg), createdAt:new Date() }];
  await doc.save();
  logger.info(`Consolidated descriptors for ${employeeId}`);
  return doc;
}

async function matchDescriptor({ orgId, descriptor, threshold }) {
  if (!orgId) throw new Error('orgId is required');
  if (!validateDescriptor(descriptor)) throw new Error('Invalid descriptor');
  const docs = await FaceSignature.find({ orgId, status:'active' }).populate('employeeId','empCode name designation');
  if (!docs||docs.length===0) return { match:false, reason:'no_signatures_found', distance:Infinity };
  const effectiveThreshold = threshold || autoTuneThreshold(docs.length, FACE_THRESHOLD);
  let best = { distance:Infinity, cosine:-1, employee:null, label:null, descriptorId:null, confidence:0, source:null };
  for (const doc of docs) {
    if (!doc.descriptors||doc.descriptors.length===0) continue;
    for (const entry of doc.descriptors) {
      try {
        const dist = euclideanDistance(descriptor, entry.descriptor);
        const cos = cosineSimilarity(descriptor, entry.descriptor);
        if (dist<best.distance) best = { distance:dist, cosine:cos, employee:doc.employeeId, label:entry.label, descriptorId:entry._id, source:entry.source, confidence:parseFloat((1/(1+dist)).toFixed(4)) };
      } catch(_e) { continue; }
    }
  }
  const eucPass = best.distance<=effectiveThreshold;
  const cosPass = best.cosine>=0.75;
  if (eucPass&&cosPass&&best.employee) {
    logger.info(`Face match: emp=${best.employee._id}, dist=${best.distance.toFixed(4)}, cos=${best.cosine.toFixed(4)}`);
    return { match:true, ...best, effectiveThreshold, matchMethod:'euclidean+cosine' };
  }
  return { match:false, distance:best.distance, cosine:best.cosine, effectiveThreshold, reason:eucPass?'cosine_gate_failed':'threshold_exceeded' };
}

async function getSignaturesByEmployee(orgId, employeeId) {
  if (!orgId||!employeeId) throw new Error('orgId and employeeId required');
  return await FaceSignature.findOne({ orgId, employeeId }).populate('employeeId','empCode name designation');
}

async function deleteDescriptor(orgId, employeeId, descriptorId) {
  if (!orgId||!employeeId||!descriptorId) throw new Error('All params required');
  const doc = await FaceSignature.findOneAndUpdate({ orgId, employeeId },{ $pull:{ descriptors:{ _id:descriptorId } } },{ new:true });
  if (!doc) throw new Error('Not found');
  logger.info(`Deleted descriptor ${descriptorId} for ${employeeId}`);
  return doc;
}

async function purgeStaleDescriptors(orgId, maxAgeDays=365) {
  if (!orgId) throw new Error('orgId required');
  const cutoff = new Date(Date.now()-maxAgeDays*86400*1000);
  const docs = await FaceSignature.find({ orgId });
  let purged = 0;
  for (const doc of docs) {
    const before = doc.descriptors.length;
    doc.descriptors = doc.descriptors.filter(d=>!d.createdAt||d.createdAt>=cutoff);
    const removed = before-doc.descriptors.length;
    if (removed>0) { await doc.save(); purged+=removed; }
  }
  logger.info(`Purged ${purged} stale descriptors for org ${orgId}`);
  return { purgedCount:purged, maxAgeDays, cutoffDate:cutoff };
}

async function getOrgStatistics(orgId) {
  if (!orgId) throw new Error('orgId required');
  const docs = await FaceSignature.find({ orgId });
  const stats = { totalEmployeesWithSignatures:docs.length, totalDescriptors:0, descriptorsBySource:{}, averageDescriptorsPerEmployee:0, averageQuality:0, byStatus:{active:0,inactive:0,archived:0}, effectiveThreshold:autoTuneThreshold(docs.length,FACE_THRESHOLD), lastEnrollment:null };
  let tQ=0, qC=0;
  for (const doc of docs) {
    stats.byStatus[doc.status||'active']=(stats.byStatus[doc.status||'active']||0)+1;
    if (doc.descriptors) {
      stats.totalDescriptors+=doc.descriptors.length;
      for (const d of doc.descriptors) {
        stats.descriptorsBySource[d.source||'unknown']=(stats.descriptorsBySource[d.source||'unknown']||0)+1;
        if (typeof d.confidence==='number') { tQ+=d.confidence; qC++; }
        if (!stats.lastEnrollment||d.createdAt>stats.lastEnrollment) stats.lastEnrollment=d.createdAt;
      }
    }
  }
  if (stats.totalEmployeesWithSignatures>0) stats.averageDescriptorsPerEmployee=parseFloat((stats.totalDescriptors/stats.totalEmployeesWithSignatures).toFixed(2));
  if (qC>0) stats.averageQuality=parseFloat((tQ/qC).toFixed(4));
  return stats;
}

async function clearAllSignatures(orgId, confirm=false) {
  if (!confirm) throw new Error('Confirmation required');
  if (!orgId) throw new Error('orgId required');
  const result = await FaceSignature.deleteMany({ orgId });
  logger.warn(`Cleared ${result.deletedCount} face signatures for org ${orgId}`);
  return { deletedCount:result.deletedCount };
}

module.exports = { addDescriptor, batchEnroll, consolidateDescriptors, matchDescriptor, getSignaturesByEmployee, deleteDescriptor, purgeStaleDescriptors, getOrgStatistics, clearAllSignatures, validateDescriptor, euclideanDistance, cosineSimilarity, computeQualityScore, averageDescriptors, autoTuneThreshold };
