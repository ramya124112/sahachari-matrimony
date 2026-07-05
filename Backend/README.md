# Matrimony Backend

Rural Caste-Based Matrimonial Platform Backend built with Node.js, Express, TypeScript, and PostgreSQL via Prisma ORM.

## Features
- User registration and authentication (JWT + OTP)
- Profile management with photos
- Partner preferences and search
- Interest, chat, and relationship flows
- Subscriptions and payments
- Admin dashboard and moderation
- Notifications and report/block management
- Role-based access control (RBAC)

## Prerequisites
- Node.js >= 18
- PostgreSQL >= 14
- npm >= 9

## Setup

1. Install dependencies:
```bash
cd C:\Users\Ramya\Documents\App\Matrimony\Backend
npm install
```

2. Copy `.env.example` to `.env` and fill in your configuration, especially `DATABASE_URL`.

3. Generate Prisma client and create the database:
```bash
npm run db:generate
npm run db:migrate
```

4. Seed the database with initial roles, permissions, plans, and templates:
```bash
npm run db:seed
```

5. Run the development server:
```bash
npm run dev
```

The API will be available at `http://localhost:5000/api`.

## API Endpoints (per SRS)

| Method | Path                  | Description                              |
|--------|----------------------|------------------------------------------|
| POST   | /api/auth/register   | Register new user                        |
| POST   | /api/auth/login      | Login with email/password                |
| POST   | /api/auth/refresh    | Refresh access token                     |
| POST   | /api/auth/logout     | Logout                                   |
| POST   | /api/auth/verify-email | Verify email OTP                      |
| POST   | /api/auth/verify-mobile | Verify mobile OTP                     |
| POST   | /api/auth/forgot-password | Request password reset              |
| POST   | /api/auth/reset-password | Reset password with token            |
| GET    | /api/users/me        | Get current user                         |
| PUT    | /api/users/me        | Update current user                      |
| POST   | /api/users/photos    | Upload profile photo                     |
| DELETE | /api/users/photos/:id | Delete profile photo                   |
| GET    | /api/profiles/me     | Get user profile                         |
| PUT    | /api/profiles/me     | Update user profile                      |
| PUT    | /api/profiles/me/visibility | Update profile visibility         |
| PUT    | /api/profiles/me/status | Update profile status               |
| GET    | /api/search/profiles | Search profiles with filters             |
| POST   | /api/interests       | Send interest                            |
| GET    | /api/interests       | List sent/received interests             |
| PUT    | /api/interests/:id/accept | Accept interest                    |
| PUT    | /api/interests/:id/reject | Reject interest                    |
| DELETE | /api/interests/:id   | Withdraw interest                        |
| GET    | /api/chat/conversations | List chat conversations               |
| GET    | /api/chat/conversations/:id/messages | Get chat messages     |
| POST   | /api/chat/messages   | Send message by receiverId               |
| POST   | /api/chat/conversations/:id/messages | Send message in existing chat |
| PUT    | /api/chat/messages/:id/read | Mark message as read              |
| POST   | /api/payments/checkout | Initiate payment                       |
| GET    | /api/payments        | List user payments                       |
| GET    | /api/subscriptions/plans | List subscription plans             |
| GET    | /api/subscriptions/me | Get my subscriptions                  |
| POST   | /api/subscriptions/me/cancel | Cancel subscription             |
| GET    | /api/notifications   | List notifications                       |
| PUT    | /api/notifications/:id/read | Mark single notification as read  |
| PUT    | /api/notifications/read-all | Mark all as read                 |
| POST   | /api/reports         | Report abuse                             |
| GET    | /api/blocks          | List blocked users                       |
| POST   | /api/blocks          | Block user                               |
| DELETE | /api/blocks/:id      | Unblock user                             |
| GET    | /api/admin/dashboard | Admin dashboard metrics                  |
| GET    | /api/admin/users     | Admin user list                          |
| PUT    | /api/admin/users/:id/status | Update user active status        |
| POST   | /api/admin/users/:id/verify-profile | Approve profile verification |
| GET    | /api/admin/reports   | Admin view reports                       |
| PUT    | /api/admin/reports/:id/resolve | Resolve report                 |
| GET    | /api/admin/kyc-requests | Admin view KYC requests             |
| PUT    | /api/admin/kyc-requests/:id/approve | Approve/reject KYC         |
| GET    | /api/admin/revenue   | Admin subscription revenue               |

## Environment Variables
See `.env.example` for required variables.

## Security
- Passwords hashed with bcrypt
- JWT access token (15m) + refresh token (7d) rotatable
- Rate limiting on auth, chat, and search endpoints
- Account lockout after 5 failed login attempts (15 min)
- RBAC via middleware permissions
