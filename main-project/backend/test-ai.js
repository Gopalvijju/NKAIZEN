require('dotenv').config();
const aiService = require('./src/services/aiService');

// Mock DB queries so Mongoose doesn't hang forever
aiService.gatherPlatformData = async () => ({
  alerts: [], workforce: { total: 0, it: 0, nonIt: 0 }, pipeline: { totalDeals: 0, totalValue: 0, byStage: {} }, sites: { total: 0 }
});

async function runTest() {
  console.log('Starting AI Service Test...');
  console.log('Provider:', aiService.provider);
  console.log('Model Configured:', aiService.model);

  const testContext = {
    orgId: 'TEST-ORG-123',
    user: { name: 'Test Admin', role: 'admin' },
    systemPrompt: 'You are a concise AI assistant. Reply in one short sentence.'
  };

  try {
    console.log('\nSending test query: "What is 2 + 2?"');
    const result = await aiService.query('What is 2 + 2?', testContext);
    
    console.log('\n--- SUCCESS ---');
    console.log('Mode:', result.mode);
    console.log('Model Used:', result.model);
    console.log('Tokens Used:', JSON.stringify(result.tokensUsed));
    console.log('Response:', result.response);
  } catch (error) {
    console.log('\n--- FAILED ---');
    console.error('Error testing AI service:', error.message || error);
  } finally {
    process.exit(0);
  }
}

runTest();
