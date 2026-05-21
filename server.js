const express = require('express');
const cors = require('cors');
require('dotenv').config();

const routes = require('./routes');

const app = express();

// Enhanced middleware with error handling
app.use((req, res, next) => {
  console.log(`\n[SERVER] ${new Date().toISOString()} - ${req.method} ${req.path}`);
  console.log('[SERVER] Headers:', req.headers);
  next();
});

app.use(cors());

// More robust body parsing with error handling
app.use(express.json({ 
  limit: '2mb',
  verify: (req, res, buf, encoding) => {
    console.log('[SERVER] Raw body received:', buf.toString().substring(0, 200) + (buf.length > 200 ? '...' : ''));
  }
}));

// Error handling for JSON parsing
app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    console.error('[SERVER] Error parsing JSON:', error.message);
    return res.status(400).json({ 
      ok: false, 
      error: 'Invalid JSON format in request body',
      details: error.message
    });
  }
  next();
});

// Enhanced health check endpoint with detailed API key validation
app.get('/health', (req, res) => {
  const apiKeys = {
    gemini: process.env.GEMINI_API_KEY ? 'configured' : 'missing',
    groq: process.env.GROQ_API_KEY ? 'configured' : 'missing',
    mistral: process.env.MISTRAL_API_KEY ? 'configured' : 'missing'
  };
  
  const allConfigured = apiKeys.gemini === 'configured' && 
                       apiKeys.groq === 'configured' && 
                       apiKeys.mistral === 'configured';
  
  const response = { 
    ok: true,
    timestamp: new Date().toISOString(),
    apiKeys: apiKeys,
    status: allConfigured ? 'ready' : 'configuration_required',
    message: allConfigured ? 'All systems operational' : 'API keys missing - system will use fallback responses',
    endpoints: {
      chat: 'POST /chat',
      voice: 'POST /voice',
      health: 'GET /health'
    },
    version: '1.0.0'
  };
  
  console.log('[HEALTH] Health check requested', response);
  res.status(200).json(response);
});

// Log all incoming requests to routes
app.use('/', (req, res, next) => {
  console.log('[SERVER] Forwarding request to routes:', req.method, req.path);
  next();
}, routes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`\n[ASTRA.AI] Backend listening on port ${PORT}`);
  console.log('[ASTRA.AI] Health check available at: http://localhost:' + PORT + '/health');
  console.log('[ASTRA.AI] Chat endpoint: http://localhost:' + PORT + '/chat');
  console.log('[ASTRA.AI] Voice endpoint: http://localhost:' + PORT + '/voice');
  
  // Log API key status with detailed information
  const geminiStatus = process.env.GEMINI_API_KEY ? '✅ Configured' : '❌ Missing';
  const groqStatus = process.env.GROQ_API_KEY ? '✅ Configured' : '❌ Missing';
  const mistralStatus = process.env.MISTRAL_API_KEY ? '✅ Configured' : '❌ Missing';
  
  console.log('\n[ASTRA.AI] API Key Status:');
  console.log(`  - Gemini: ${geminiStatus} (${process.env.GEMINI_API_KEY ? 'KEY PRESENT' : 'KEY MISSING'})`);
  console.log(`  - Groq: ${groqStatus} (${process.env.GROQ_API_KEY ? 'KEY PRESENT' : 'KEY MISSING'})`);
  console.log(`  - Mistral: ${mistralStatus} (${process.env.MISTRAL_API_KEY ? 'KEY PRESENT' : 'KEY MISSING'})`);
  
  if (!process.env.GEMINI_API_KEY || !process.env.GROQ_API_KEY || !process.env.MISTRAL_API_KEY) {
    console.log('\n[ASTRA.AI] ⚠️  WARNING: One or more API keys are missing.');
    console.log('[ASTRA.AI]    Please add your API keys to the .env file in the root directory.');
    console.log('[ASTRA.AI]    Without valid API keys, the system will return fallback responses.');
    console.log('[ASTRA.AI]    Example .env file format:');
    console.log('[ASTRA.AI]    GEMINI_API_KEY=your_actual_gemini_key_here');
    console.log('[ASTRA.AI]    GROQ_API_KEY=your_actual_groq_key_here');
    console.log('[ASTRA.AI]    MISTRAL_API_KEY=your_actual_mistral_key_here');
  } else {
    console.log('\n[ASTRA.AI] ✅ All API keys are configured. System ready for AI requests.');
  }
  
  console.log('\n[ASTRA.AI] To test the system:');
  console.log('[ASTRA.AI] 1. Send a POST request to http://localhost:' + PORT + '/chat');
  console.log('[ASTRA.AI] 2. Or visit the frontend at http://localhost:5173');
  console.log('[ASTRA.AI] 3. Check health at http://localhost:' + PORT + '/health\n');
});

// Global error handler
process.on('unhandledRejection', (reason, promise) => {
  console.error('[SERVER] Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[SERVER] Uncaught Exception:', err);
  process.exit(1);
});