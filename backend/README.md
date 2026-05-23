# Green Trade Backend

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set environment (config/.env.development is pre-configured)
# Check config/.env.development and update DB_URL and Cloudinary keys

# 3. Start development server
npm run dev

# Server runs on http://localhost:3000
```

## Environment Variables (config/.env.development)
All values are pre-filled. Update:
- `DB_URL` — your MongoDB URI
- `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET` — Cloudinary credentials
- `GOOGLE_CLIENT_ID` — if using Google OAuth

**DO NOT CHANGE** (already configured):
- `EMAIL_USER`, `EMAIL_PASS` — Gmail SMTP credentials
- `REDIS_URL` — Upstash Redis TLS URL
- `JWT_SECRET`, `ADMIN_COMMISSION_RATE`

## API Routes
| Method | Path                          | Description                     | Auth     |
|--------|-------------------------------|---------------------------------|----------|
| POST   | /users/signUp                 | Register new user               | Public   |
| PATCH  | /users/Confirme-Email         | Verify OTP (Gmail only)         | Public   |
| POST   | /users/resend-Otp             | Resend OTP to Gmail             | Public   |
| POST   | /users/signIn                 | Login                           | Public   |
| POST   | /users/logout                 | Logout                          | Auth     |
| PATCH  | /users/forget-password        | Send reset OTP to Gmail         | Public   |
| PATCH  | /users/reset-password         | Reset with Gmail OTP            | Public   |
| GET    | /crops                        | Browse farmer marketplace       | Public   |
| GET    | /crops/categories             | Get categories                  | Public   |
| GET    | /crops/:id                    | Get single crop                 | Public   |
| GET    | /admin-market                 | Official admin marketplace      | Public   |
| POST   | /admin-market                 | Create admin product            | Admin    |
| POST   | /farmer/crops                 | Farmer adds crop                | Farmer   |
| POST   | /orders                       | Trader places order (cash/visa) | Trader   |
| PATCH  | /orders/:id/accept            | Farmer accepts order            | Farmer   |
| PATCH  | /orders/:id/complete          | Complete with vehicle plate     | Auth     |
| GET    | /admin/dashboard              | Admin dashboard stats           | Admin    |
| GET    | /admin/payments               | Payment list with commission    | Admin    |
| GET    | /admin/earnings               | Admin earnings history          | Admin    |
| POST   | /chats                        | Start/get chat                  | Auth     |
| POST   | /messages                     | Send text/image/voice/bot msg   | Auth     |
| GET    | /notifications                | Get notifications               | Auth     |

## OTP Flow (Important)
- OTPs are sent **ONLY to Gmail** using the configured SMTP
- OTPs are stored **ONLY in Redis** (10 minute TTL)
- OTPs are **NEVER stored in MongoDB**
- After verification, OTP is deleted from Redis immediately

## Admin Commission
- Default: 5% per completed order (configurable via ADMIN_COMMISSION_RATE)
- Commission tracked in AdminEarnings collection
- Visible in /admin/payments and /admin/earnings
- Farmer receives `totalPrice - adminCommission`
