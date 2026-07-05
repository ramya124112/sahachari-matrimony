import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import { csrfProtection, csrfTokenRoute } from './middleware/csrf';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import usersRoutes from './routes/users';
import profilesRoutes from './routes/profiles';
import searchRoutes from './routes/search';
import interestsRoutes from './routes/interests';
import chatRoutes from './routes/chat';
import paymentsRoutes from './routes/payments';
import subscriptionsRoutes from './routes/subscriptions';
import notificationsRoutes from './routes/notifications';
import adminRoutes from './routes/admin';
import reportsRoutes from './routes/reports';
import blocksRoutes from './routes/blocks';

dotenv.config();

const app: Application = express();

app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get('/api/csrf-token', csrfTokenRoute);

app.get('/api/health', (req: Request, res: Response) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/profiles', profilesRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/interests', interestsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/subscriptions', subscriptionsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/blocks', blocksRoutes);

app.use(csrfProtection);

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});
