import { Request, Response, NextFunction } from 'express';
import redis from '../lib/redis';

// Very small IP-based fraud detection: track requests per minute and flag
export async function ipFraudMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const key = `ipreq:${ip}`;
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, 60);
    if (count > 200) {
      // flag suspicious
      await redis.set(`ipflag:${ip}`, '1', 'EX', 3600);
      return res.status(429).json({ error: 'Too many requests from this IP' });
    }
    const flagged = await redis.get(`ipflag:${ip}`);
    if (flagged) return res.status(403).json({ error: 'IP temporarily blocked' });
    next();
  } catch (err) {
    next();
  }
}
