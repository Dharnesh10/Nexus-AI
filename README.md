# 🚀 Nexus AI — Full-Stack AI Chat Application

> A production-grade AI chat application inspired by Claude, Gemini, and ChatGPT. Built with MERN Stack + Gemini API + Razorpay. Architected using patterns from the Claude Code source leak (three-layer memory, context compression, modular tool system).

---

## ✨ Features

| Feature | Details |
|---|---|
| 🤖 AI Chat | Gemini 2.0 Flash Exp with full conversation memory |
| 🎨 Image Generation | Gemini image generation (plan-gated) |
| 🧠 Persistent Memory | AI remembers preferences across chats |
| 📁 File Uploads | Image + PDF upload via Cloudinary |
| 🔐 Auth | JWT + Google OAuth (email/password + Google) |
| 💳 Payments | Razorpay integration (INR, monthly/yearly) |
| 📋 Plan Limits | Rate limiting per plan (Free/Go/Plus/Pro) |
| 🌗 Themes | Dark/Light mode with localStorage persistence |
| 🔗 Share Chats | Shareable public links for any conversation |
| 📅 Chat History | Grouped by date (Today/Yesterday/7 Days/30 Days) |
| 🔍 Search | Search through chat history in sidebar |
| 📌 Pin Chats | Pin important conversations to top |
| 🛠️ Dev Plan | Free premium plan for local development |

---

## 🏗️ Architecture (Claude Code Inspired)

This project borrows key patterns from the Claude Code architecture:

1. **Three-Layer Memory System**
   - Working memory: active chat messages (last 20)
   - Session context: `contextBuffer` (compressed every 20 msgs)
   - Persistent memory: `memoryContext` per user (key facts)

2. **AutoCompact Context Compression**
   - When a chat reaches 20 messages, old messages are summarized via Gemini 1.5 Flash
   - The compressed summary is stored as `contextBuffer` on the Chat model

3. **Modular Service Architecture**
   - `aiService.js`: All Gemini calls isolated (chat, image, title, compression, memory)
   - `paymentController.js`: All Razorpay logic isolated
   - Clean separation between routes → controllers → services → models

4. **Rate Limiting via Plan Gates**
   - Per-user, per-hour sliding window
   - Plan config is single source of truth (`server/config/plans.js`)

---

## 📁 Project Structure

```
nexus-ai/
├── server/                         # Express.js Backend
│   ├── config/
│   │   ├── db.js                   # MongoDB connection
│   │   └── plans.js                # Plan definitions (single source of truth)
│   ├── controllers/
│   │   ├── authController.js       # Register, login, Google OAuth, JWT
│   │   ├── chatController.js       # Chat CRUD, share, pin, date grouping
│   │   ├── messageController.js    # AI messaging, image gen, rate limit
│   │   └── paymentController.js    # Razorpay orders, verify, plans API
│   ├── middleware/
│   │   └── auth.js                 # JWT protect, optionalAuth, checkRateLimit
│   ├── models/
│   │   ├── User.js                 # User schema with plan, rateLimit, memory
│   │   ├── Chat.js                 # Chat schema with context buffer, share
│   │   ├── Message.js              # Message schema with attachments, tokens
│   │   └── Payment.js              # Payment schema for Razorpay history
│   ├── routes/
│   │   ├── auth.js                 # /api/auth/*
│   │   ├── chat.js                 # /api/chats/*
│   │   ├── message.js              # /api/messages/*
│   │   ├── plan.js                 # /api/plans
│   │   ├── payment.js              # /api/payments/*
│   │   ├── user.js                 # /api/users/*
│   │   └── upload.js               # /api/upload
│   ├── services/
│   │   └── aiService.js            # Gemini API: chat, image, title, compress, memory
│   ├── .env.example                # Environment variables template
│   ├── index.js                    # Express app entry point
│   └── package.json
│
├── client/                         # React + Vite Frontend
│   ├── src/
│   │   ├── api/
│   │   │   └── api.js              # Axios instance + all API functions
│   │   ├── components/
│   │   │   ├── chat/
│   │   │   │   ├── ChatWindow.jsx  # Main chat area + welcome screen
│   │   │   │   ├── ChatInput.jsx   # Textarea, file upload, image mode
│   │   │   │   ├── MessageBubble.jsx # Markdown render, code highlight, images
│   │   │   │   └── RateLimitBanner.jsx # Countdown timer when limit hit
│   │   │   └── layout/
│   │   │       ├── Sidebar.jsx     # Chat list, date groups, actions, user menu
│   │   │       └── ChatLayout.jsx  # Layout wrapper (sidebar + main)
│   │   ├── context/
│   │   │   ├── authStore.js        # Zustand auth state
│   │   │   └── chatStore.js        # Zustand chat/message state
│   │   ├── pages/
│   │   │   ├── AuthPage.jsx        # Login + Register + Google OAuth
│   │   │   ├── PlansPage.jsx       # Plan cards + Razorpay checkout
│   │   │   └── SharedChatPage.jsx  # Public shared chat viewer
│   │   ├── utils/
│   │   │   └── planLimits.js       # Frontend plan feature gates
│   │   ├── App.jsx                 # Router + protected routes
│   │   ├── main.jsx
│   │   └── index.css               # Tailwind + custom components
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── package.json                    # Root (concurrently dev server)
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- Gemini API key (free at [aistudio.google.com](https://aistudio.google.com))
- Razorpay test account (free at [razorpay.com](https://razorpay.com))

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/nexus-ai.git
cd nexus-ai

# Install all dependencies (root + server + client)
npm run install:all
```

### 2. Configure Environment Variables

**Server** — copy and fill in `server/.env.example` → `server/.env`:

```bash
cp server/.env.example server/.env
```

Minimum required variables:
```env
MONGODB_URI=mongodb://localhost:27017/nexus-ai
JWT_SECRET=your_random_32_char_string
JWT_REFRESH_SECRET=another_random_32_char_string
GEMINI_API_KEY=your_gemini_api_key
RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret
CLIENT_URL=http://localhost:5173
```

Optional (for Google OAuth):
```env
GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_secret
```

Optional (for file uploads via Cloudinary):
```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

**Client** — copy `client/.env.example` → `client/.env`:
```bash
cp client/.env.example client/.env
```
```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
VITE_RAZORPAY_KEY_ID=rzp_test_xxxxx
```

### 3. Run Development Server

```bash
# From root directory — starts both server and client
npm run dev

# Or run separately:
npm run server   # Backend on http://localhost:5000
npm run client   # Frontend on http://localhost:5173
```

### 4. Activate Developer Plan (recommended for testing)

After creating an account, go to `/plans` page → Click **"Activate Dev Plan"** at the bottom to unlock all features for free. This only works in development mode (`NODE_ENV=development`).

---

## 🔑 Getting API Keys

### Gemini API Key (Free)
1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Click "Get API Key" → Create a new key
3. Copy the key to `GEMINI_API_KEY` in `server/.env`

### Razorpay Test Keys
1. Sign up at [dashboard.razorpay.com](https://dashboard.razorpay.com)
2. Go to Settings → API Keys → Generate Test Key
3. Copy `Key ID` and `Key Secret` to your `.env` files

**Test Payment Details:**
- Card: `4111 1111 1111 1111` | Expiry: any future | CVV: `123`
- UPI: `success@razorpay` (instant success)
- NetBanking: Select any bank → Use test credentials shown

### Google OAuth (Optional)
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a project → APIs & Services → Credentials
3. Create OAuth 2.0 Client ID (Web Application)
4. Add `http://localhost:5173` to Authorized JS Origins
5. Copy Client ID and Secret to `.env` files

### Cloudinary (Optional — for file uploads)
1. Sign up at [cloudinary.com](https://cloudinary.com) (free tier is generous)
2. Get your Cloud Name, API Key, and Secret from the Dashboard
3. Add to `server/.env`

---

## 📡 API Reference

### Auth
| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/auth/register` | `{name, email, password}` | Create account |
| POST | `/api/auth/login` | `{email, password}` | Login |
| POST | `/api/auth/google` | `{credential}` | Google OAuth |
| POST | `/api/auth/logout` | — | Logout |
| GET | `/api/auth/me` | — | Get current user |

### Chats
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/chats` | Get all chats (grouped by date) |
| POST | `/api/chats` | Create new chat |
| GET | `/api/chats/:id` | Get chat + messages |
| DELETE | `/api/chats/:id` | Delete chat |
| DELETE | `/api/chats` | Delete all chats |
| PATCH | `/api/chats/:id/rename` | Rename chat |
| PATCH | `/api/chats/:id/pin` | Toggle pin |
| POST | `/api/chats/:id/share` | Generate share link |
| GET | `/api/chats/shared/:shareId` | View shared chat (public) |

### Messages
| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/messages/:chatId` | `{content, attachments}` | Send message + get AI reply |
| POST | `/api/messages/:chatId/generate-image` | `{prompt}` | Generate image |
| GET | `/api/messages/:chatId` | — | Get messages (paginated) |

### Payments
| Method | Endpoint | Body | Description |
|---|---|---|---|
| GET | `/api/plans` | — | Get all plans (public) |
| POST | `/api/payments/create-order` | `{plan, billing}` | Create Razorpay order |
| POST | `/api/payments/verify` | `{razorpay_*}` | Verify payment |

---

## 🎨 UI Customization

The design uses a custom color palette defined in `tailwind.config.js`:

- **Primary**: `nexus-600` (#6272f3) — buttons, accents
- **Surface**: `surface` (#0f0f13) — main background
- **Border**: `border` (#2a2a38) — cards, inputs

To change the brand color, update the `nexus` color scale in `tailwind.config.js`.

Fonts used:
- **Display**: Sora (headings, logo)
- **Body**: DM Sans (UI text)
- **Code**: JetBrains Mono (code blocks)

---

## 🔧 Production Deployment

### Backend (Railway / Render / VPS)

```bash
cd server
npm install
npm start
```

Set all environment variables in your hosting platform's dashboard. Set `NODE_ENV=production`.

### Frontend (Vercel / Netlify)

```bash
cd client
npm run build
# Deploy the `dist/` folder
```

Add environment variables on your hosting platform:
```
VITE_API_URL=https://your-backend-url.com/api
VITE_GOOGLE_CLIENT_ID=...
VITE_RAZORPAY_KEY_ID=rzp_live_... (switch to live keys for production)
```

### MongoDB Atlas

Replace your `MONGODB_URI` with your Atlas connection string. Enable IP whitelisting for your server's IP address.

---

## 🧪 Testing Guide

1. **Register** an account at `/auth`
2. Activate **Dev Plan** at `/plans` (for full access in dev)
3. **Start a chat** — try the starter prompts on welcome screen
4. **Upload a file** — click the paperclip icon (requires Go+ plan or Dev plan)
5. **Generate an image** — click the image icon in input bar (requires Go+ or Dev)
6. **Test rate limiting** — set `FREE_MESSAGES_PER_HOUR=2` in `.env` and send 2 messages
7. **Share a chat** — hover a chat in sidebar → `⋯` menu → Share → copy link
8. **Test payment** — go to `/plans` → Upgrade to Plus → use `success@razorpay`
9. **Test Google OAuth** — requires `GOOGLE_CLIENT_ID` in both `.env` files

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📝 License

MIT License — feel free to use this for personal or commercial projects.

---

## 🙏 Acknowledgements

- [Google Gemini](https://deepmind.google/technologies/gemini/) — AI backbone
- [Razorpay](https://razorpay.com) — Payment processing
- [Tailwind CSS](https://tailwindcss.com) — Styling
- [Framer Motion](https://framer.com/motion) — Animations
- Claude Code architecture patterns (public analysis) — system design inspiration

---

> **Built with ❤️ using MERN Stack + Gemini API**