const router = require('express').Router();
const { authenticate, orgIsolation } = require('../middleware/auth');
const aiService = require('../services/aiService');

router.use(authenticate);
router.use(orgIsolation);

// GET /api/v1/ai/status — Check AI engine status & mode
router.get('/status', (req, res) => {
  res.json({
    ok: true,
    mode: aiService.isLive ? 'live' : 'local',
    model: aiService.isLive ? aiService.model : 'NKAIZEN-LOCAL-INTEL-V2',
    features: {
      conversationHistory: true,
      crossModuleTriggers: true,
      contextInjection: true,
      streamingReady: false
    }
  });
});

// POST /api/v1/ai/query — Main query with optional history
router.post('/query', async (req, res, next) => {
  try {
    const { message, history } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required' });
    const context = { orgId: req.orgId, user: req.user, history };
    const result = await aiService.query(message, context);
    res.json({ response: result.response, tokensUsed: result.tokensUsed, model: result.model, mode: result.mode, error: result.error || false });
  } catch (err) { next(err); }
});

// POST /api/v1/ai/chatbot — Chatbot with custom system prompt + history
router.post('/chatbot', async (req, res, next) => {
  try {
    const { message, history } = req.body;
    const systemPrompt = `You are the NKAIZEN AI Assistant. You help employees and managers with HR, Payroll, and Operations.
Current User: ${req.user.name} (${req.user.role}).
Organization: ${req.orgId}.
If the user asks about payroll, mention taxes or deductions.
If they ask about site incidents, explain how to report them.
Keep answers concise and professional.`;
    const result = await aiService.query(message, { orgId: req.orgId, user: req.user, systemPrompt, history });
    res.json({ response: result.response, mode: result.mode });
  } catch (err) { next(err); }
});

// POST /api/v1/ai/triggers — Cross-module event triggers
router.post('/triggers', async (req, res, next) => {
  try {
    const { eventType, data } = req.body;
    const triggers = await aiService.checkTriggers(req.orgId, { type: eventType, data });
    res.json({ triggers });
  } catch (err) { next(err); }
});

module.exports = router;
