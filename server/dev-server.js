import 'dotenv/config';
import express from 'express';
import { analyzeProjectRequest } from '../src/lib/server/analysis.js';
import { checkRequest, validateRequestText } from '../src/lib/server/requestGuard.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'BriefReady API' }));
app.post('/api/analyze', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const guard = checkRequest(req.ip || req.socket.remoteAddress);
  if (!guard.allowed) {
    res.setHeader('Retry-After', String(guard.retryAfterSeconds));
    return res.status(429).json({ error: 'Too many analyses. Please wait a few minutes and retry.' });
  }
  const originalText = req.body?.text;
  const validationMessage = validateRequestText(originalText);
  if (validationMessage) return res.status(400).json({ error: validationMessage });
  try {
    return res.json(await analyzeProjectRequest(originalText.trim()));
  } catch (error) {
    console.error('[BriefReady] Analysis failed:', error?.message || 'Unknown error');
    return res.status(error?.statusCode || 502).json({ error: error?.message || 'Analysis failed. Please retry.' });
  }
});
const port = Number(process.env.PORT || 8787);
app.listen(port, '0.0.0.0', () => console.log(`BriefReady API ready on port ${port}`));
