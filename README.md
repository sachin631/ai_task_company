# AI Real-Time Chat Application

A full-stack, production-ready AI-powered real-time chat app built with **Next.js**, **Node.js + Express**, **Socket.IO**, **Google OAuth**, **Gemini AI**, and **Razorpay**.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 16 + Tailwind CSS |
| Backend | Node.js + Express (TypeScript) |
| Real-Time | Socket.IO (WebSockets) |
| Auth | Google OAuth 2.0 → JWT |
| AI | Google Gemini 1.5 Flash |
| Payments | Razorpay |
| Deploy | Vercel (FE) + Render (BE) |

---

## 📁 Project Structure

```
task/
├── backend/          # Node.js + Express + Socket.IO
│   ├── src/
│   │   ├── config/   # Config singleton
│   │   ├── handlers/ # Route handler classes
│   │   ├── middleware/
│   │   ├── routes/   # Express routers
│   │   ├── services/ # GeminiService, RazorpayService
│   │   ├── socket/   # SocketManager
│   │   ├── store/    # In-memory MessageStore
│   │   └── types/
│   └── render.yaml
└── frontend/         # Next.js App Router
    ├── app/
    │   ├── page.tsx              # Landing / Login
    │   ├── auth/callback/page.tsx # OAuth callback
    │   └── chat/page.tsx         # Chat room
    ├── components/
    │   ├── ai/                   # AI feature components
    │   └── payment/              # Razorpay checkout
    ├── context/AuthContext.tsx
    ├── lib/api.ts
    └── lib/socket.ts
```

---

## ⚙️ Environment Setup

### Backend (`backend/.env`)

Copy `.env.example` → `.env` and fill in:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/auth/google/callback

JWT_SECRET=your_jwt_secret_min_32_chars
SESSION_SECRET=your_session_secret

GEMINI_API_KEY=your_gemini_api_key
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
PREMIUM_AMOUNT=9900
```

### Frontend (`frontend/.env.local`)

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
NEXT_PUBLIC_RAZORPAY_KEY_ID=your_razorpay_key_id
```

---

## 🛠️ Local Development

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env    # Fill in your credentials
npm run dev             # Starts on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local    # Fill in your credentials
npm run dev                   # Starts on http://localhost:3000
```

---

## 🔑 Getting API Keys

| Service | URL |
|---------|-----|
| Google OAuth | [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials |
| Gemini API | [Google AI Studio](https://makersuite.google.com/app/apikey) |
| Razorpay | [Razorpay Dashboard](https://dashboard.razorpay.com/) → Settings → API Keys |

**Google OAuth Setup:**
- Authorized redirect URIs: `http://localhost:5000/auth/google/callback`
- For production: `https://your-backend.onrender.com/auth/google/callback`

---

## 🌐 Deployment

### Backend → Render

1. Push backend code to GitHub
2. Create a new **Web Service** on [Render](https://render.com)
3. Connect your GitHub repo
4. Set environment variables in Render dashboard
5. Build: `npm install && npm run build` | Start: `npm start`

### Frontend → Vercel

1. Push frontend code to GitHub
2. Import project on [Vercel](https://vercel.com)
3. Set environment variables:
   - `NEXT_PUBLIC_BACKEND_URL` = your Render URL
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID` = your Razorpay key

### Update Google OAuth Callback

After deploying backend, update your Google Cloud Console redirect URI to:
```
https://your-backend.onrender.com/auth/google/callback
```

And update backend env:
```
GOOGLE_CALLBACK_URL=https://your-backend.onrender.com/auth/google/callback
CLIENT_URL=https://your-frontend.vercel.app
```

---

## ✨ Features

- 🔐 **Google OAuth** — one-click sign in
- 💬 **Real-Time Chat** — Socket.IO with typing indicators & online users
- 🤖 **AI Suggest Reply** — Gemini AI suggests a reply based on chat context (free)
- ✨ **AI Summarize Chat** — Gemini AI summarizes the conversation (premium)
- 👑 **Razorpay Payment** — ₹99 one-time payment unlocks premium
- ⚡ **Real-Time Premium Unlock** — WebSocket event instantly unlocks UI after payment

---

## 🏛️ Architecture Notes

- **Class-based structure** throughout backend
- **async/await** for all async operations
- **JWT auth** for both REST API and Socket.IO connections
- **In-memory MessageStore** (ring buffer, last 100 msgs per room)
- Payment verification uses **HMAC-SHA256** signature check
- Premium unlock uses **Socket.IO** to push to specific user sockets
