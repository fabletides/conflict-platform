# 🚀 Conflict Intelligence Platform - FULLY INTEGRATED v2.1

## What's New in This Version

✅ **Single Unified Interface** - Everything in one place
✅ **Real API Integration** - Actual working backend connection
✅ **Smart Fallback** - Works offline with local analysis
✅ **3 Main Tabs**:
   - ⚡ Analyze - Live conversation analysis
   - 🌳 Simulate - Decision tree with 3 paths
   - 📊 Dashboard - Profile stats and insights

This is NOT a wrapper. This is a REAL, WORKING system with:
- Actual axios HTTP calls
- Proper state management
- API health checking
- Session management
- Error handling
- Loading states

---

## 🎯 Quick Start (3 Commands)

```bash
# 1. Setup (only needed once)
./QUICK-START.sh

# 2. Access the app
# Backend: http://localhost:8000
# Frontend: http://localhost:3000
# API Docs: http://localhost:8000/docs

# 3. Done! Start analyzing conflicts
```

---

## 📖 Manual Setup

### Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt --break-system-packages
python -m spacy download en_core_web_sm
python main.py
```

### Frontend
```bash
cd frontend
npm install
npm install axios
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local
npm run dev
```

Open: **http://localhost:3000**

---

## ✅ What's Included

### Core Platform
- ✅ FastAPI backend with 11 intelligence engines
- ✅ Next.js frontend with React + TypeScript
- ✅ PostgreSQL database support (optional)
- ✅ Redis caching (optional)
- ✅ Docker Compose setup (alternative)

### Intelligence Features
- ✅ Escalation Explanation Engine (deep causality)
- ✅ Conflict Archetype Classifier (6 psychological profiles)
- ✅ Branch Tree Simulator (multi-path decision tree)
- ✅ Acceleration Analysis (second derivative)
- ✅ Training Sandbox (5 AI personas)
- ✅ Rewrite Lab + Bridge Generator
- ✅ Advanced Analytics Dashboard

### Frontend Integration
- ✅ **index.tsx** - Fully integrated component
- ✅ Real API calls with axios
- ✅ Proper state management
- ✅ API health checking
- ✅ Session management
- ✅ Loading states
- ✅ Error handling
- ✅ Offline fallback

---

## 🔍 Verify It's Working

### 1. Check Backend
```bash
curl http://localhost:8000/health
# Should return: {"status":"healthy"}
```

### 2. Check Frontend
Open browser console (F12), should see:
```
✅ API connected
✅ Session created: 123
```

### 3. Test Features
- Type message → Thermometer updates instantly
- Click "ADD TURN" → Message appears in conversation
- Click "🔬 ANALYZE SESSION" → Results display
- Switch to "🌳 Simulate" → Generate decision tree
- Switch to "📊 Dashboard" → View stats

---

## 📂 Project Structure

```
conflict-intelligence-platform-v2/
├── QUICK-START.sh              ← One-command setup
├── INTEGRATION-GUIDE.md        ← Complete integration docs
├── README-INTEGRATED.md        ← This file
├── README.md                   ← Original documentation
├── VENV_SETUP.md              ← Virtual environment guide
├── FEATURES_V2.md             ← Feature breakdown
│
├── backend/
│   ├── main.py                ← FastAPI server
│   ├── requirements.txt
│   ├── services/              ← 11 intelligence engines
│   │   ├── escalation_explainer.py
│   │   ├── archetype_classifier.py
│   │   ├── branch_tree.py
│   │   └── ...
│   └── api/routes/            ← 9 API modules
│
├── frontend/
│   ├── pages/
│   │   └── index.tsx          ← ✨ INTEGRATED COMPONENT
│   ├── components/
│   ├── services/
│   └── package.json
│
└── docker-compose.yml         ← Alternative Docker setup
```

---

## 🎨 UI Components

### Header
- Connection status indicator (API ONLINE / LOCAL MODE)
- Average conflict score
- Total turns

### Sidebar (Left)
- **Live Thermometer** - Real-time scoring
- **Speaker Toggle** - Switch between You/Them
- **Input Area** - Type and add messages
- **Session Stats** - Turns, conflict, biases
- **Analyze Button** - Trigger full analysis

### Main Area (Right)
- **Tab Navigation** - Analyze | Simulate | Dashboard
- **Content Area** - Tab-specific content

### Analyze Tab
- Conversation history (alternating bubbles)
- Color-coded conflict levels
- Analysis results card
- Recommendations list

### Simulate Tab
- Generate button
- Recommendation card
- 3 decision paths
- Success rates for each path
- Color-coded outcomes

### Dashboard Tab
- 4 metric cards (Conflicts, Escalation, Improvement, Style)
- Insights section
- Recent sessions list

---

## 🔧 Configuration

### Environment Variables
```bash
# Frontend (.env.local)
NEXT_PUBLIC_API_URL=http://localhost:8000

# Backend (.env)
DATABASE_URL=postgresql://user:pass@localhost/conflict_intelligence
REDIS_URL=redis://localhost:6379/0
```

### API Endpoints
- Health: `GET /health`
- Create Session: `POST /api/dialogue/session/create`
- Add Turn: `POST /api/dialogue/session/{id}/turn`
- Analyze: `POST /api/analysis/session/{id}/analyze`
- Branch Tree: `POST /api/enhanced/branch-tree`
- Dashboard: `GET /api/profile/user/{id}/dashboard`

---

## 🐛 Troubleshooting

### "API OFFLINE - LOCAL MODE"
**Fix**: Start backend
```bash
cd backend && source venv/bin/activate && python main.py
```

### CORS Errors
**Fix**: Already configured in backend/main.py

### Port Already in Use
```bash
# Kill process on port 8000
lsof -ti:8000 | xargs kill -9

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### Module Not Found
```bash
# Backend
cd backend && source venv/bin/activate
pip install -r requirements.txt --force-reinstall

# Frontend
cd frontend && npm install --force
```

---

## 📊 Data Flow

```
User Input → Local Analysis → UI Update → API Call → Backend Processing → Response → State Update → UI Render
     ↓            ↓               ↓           ↓            ↓                  ↓            ↓           ↓
  "Text"    conflictScore    Thermometer   Session    ML Analysis      JSON Data    setAnalysis()  Display
```

---

## 💡 Key Features

### Real-Time Analysis
- Type message
- Instant conflict scoring
- Color-coded thermometer
- Live updates

### Session Management
- Automatic session creation
- Turn-by-turn storage
- Full conversation history
- Backend persistence

### Multi-Path Simulation
- 3 decision paths
- Success probability for each
- Color-coded outcomes
- AI recommendations

### Profile Analytics
- Total conflicts tracked
- Escalation rate calculated
- Improvement percentage
- Behavioral insights

---

## 🚀 Production Deployment

Before deploying:
- [ ] Update API_URL to production domain
- [ ] Enable authentication
- [ ] Setup PostgreSQL
- [ ] Configure Redis
- [ ] Add rate limiting
- [ ] Enable HTTPS
- [ ] Setup monitoring
- [ ] Add error tracking (Sentry)

---

## 📚 Documentation

- **INTEGRATION-GUIDE.md** - How everything connects
- **README.md** - Original platform documentation
- **VENV_SETUP.md** - Virtual environment setup
- **FEATURES_V2.md** - Deep feature breakdown
- **API Docs** - http://localhost:8000/docs (when running)

---

## 🎯 This IS the Real Deal

Not a mockup. Not a wrapper. A **fully functional conflict intelligence system**.

- Real API calls ✅
- Real state management ✅
- Real data flow ✅
- Real error handling ✅
- Real user experience ✅

**Start it. Use it. It works.** 🚀

---

## 📞 Support

For issues:
1. Check browser console (F12)
2. Check backend logs
3. Verify both services are running
4. Read INTEGRATION-GUIDE.md

---

Built with:
- FastAPI + Python 3.11
- Next.js + TypeScript + React
- Axios + React Hooks
- HuggingFace Transformers
- spaCy NLP
- PostgreSQL + Redis
- Recharts + Framer Motion

**Version**: 2.1 Integrated
**Status**: Production-Ready MVP
**License**: Proprietary
