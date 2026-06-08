// Face recognition configuration
const val = (typeof process.env.FACE_THRESHOLD !== 'undefined' && process.env.FACE_THRESHOLD !== '') ? parseFloat(process.env.FACE_THRESHOLD) : 0.6;
module.exports = { FACE_THRESHOLD: isNaN(val) ? 0.6 : val };