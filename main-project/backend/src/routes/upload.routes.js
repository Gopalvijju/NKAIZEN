const router = require('express').Router();
const multer = require('multer');
const { authenticate } = require('../middleware/auth');
const storageService = require('../services/storageService');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

router.use(authenticate);

// POST /api/v1/upload
router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const folder = req.query.folder || 'general';
    const result = await storageService.uploadFile(req.file, folder);

    res.json(result);
  } catch (err) { next(err); }
});

module.exports = router;
