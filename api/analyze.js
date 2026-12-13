import { analyzeProjectRequest } from '../src/lib/server/analysis.js';
import { checkRequest, validateRequestText } from '../src/lib/server/requestGuard.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  const ip = req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || req.socket.remoteAddress;
  const guard = checkRequest(ip);
  if (!guard.allowed) {
    res.setHeader('Retry-After', String(guard.retryAfterSeconds));
    return res.status(429).json({ error: 'Too many analyses from this connection. Please wait a few minutes and try again.' });
  }
  const originalText = req.body?.text;
  const validationMessage = validateRequestText(originalText);
  if (validationMessage) return res.status(400).json({ error: validationMessage });
  try {
    const result = await analyzeProjectRequest(originalText.trim());
    return res.status(200).json(result);
  } catch (error) {
    const status = Number(error?.statusCode) || 502;
    console.error('[BriefReady] Analysis failed:', error?.message || 'Unknown error');
    return res.status(status).json({ error: error?.message || 'Analysis failed. Please retry.' });
  }
}
