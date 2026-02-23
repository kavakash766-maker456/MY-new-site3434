import express from 'express';
import http from 'http';
import { Server as IOServer } from 'socket.io';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import csurf from 'csurf';
import dotenv from 'dotenv';
import cors from 'cors';
import authRoutes from './routes/auth';
import verifyRoutes from './routes/verify';
import jobRoutes from './routes/jobs';
import escrowRoutes from './routes/escrow';
import adminRoutes from './routes/admin';
import twoFaRoutes from './routes/2fa';
import withdrawalRoutes from './routes/withdrawals';
import paymentsRoutes from './routes/payments';
import webhookRoutes from './routes/webhooks';
import { ipFraudMiddleware } from './utils/ipFraud';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new IOServer(server, { cors: { origin: process.env.FRONTEND_URL || '*' } });

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
// capture raw body for Stripe webhooks
app.use(express.json({ verify: (req: any, res, buf) => { req.rawBody = buf; } }));
app.use(cookieParser());
app.use(rateLimit({ windowMs: 60 * 1000, max: 300 }));
app.use(ipFraudMiddleware);
app.use(csurf({ cookie: true }));

app.use('/api/auth', authRoutes);
app.use('/api/verify', verifyRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/escrow', escrowRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/2fa', twoFaRoutes);
app.use('/api/withdrawals', withdrawalRoutes);
app.use('/api/payments', paymentsRoutes);
// stripe webhooks (must receive raw body)
app.use('/api/webhooks', webhookRoutes);
// expose io to routes for notifications
app.set('io', io);


io.on('connection', (socket) => {
  console.log('io connected', socket.id);
});

const PORT = process.env.PORT || 4000;
if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => console.log(`Server running on ${PORT}`));
}

export default app;
