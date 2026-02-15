# 🚀 Local Development Setup (venv)

## Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL 15+ (running locally)
- Redis (optional, for caching)

## Backend Setup

### 1. Install System Dependencies (Ubuntu/Debian)
```bash
sudo apt-get update
sudo apt-get install -y tesseract-ocr libtesseract-dev libpq-dev python3-dev
```

### 2. Create Virtual Environment
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 3. Install Python Packages
```bash
pip install --upgrade pip
pip install -r requirements.txt --break-system-packages
```

### 4. Download spaCy Model
```bash
python -m spacy download en_core_web_sm
```

### 5. Setup PostgreSQL Database
```bash
# Create database
sudo -u postgres psql
CREATE DATABASE conflict_intelligence;
CREATE USER cip_user WITH PASSWORD 'cip_password';
GRANT ALL PRIVILEGES ON DATABASE conflict_intelligence TO cip_user;
\q
```

### 6. Configure Environment
```bash
cp ../.env.example .env
# Edit .env with your database credentials:
DATABASE_URL=postgresql://cip_user:cip_password@localhost:5432/conflict_intelligence
REDIS_URL=redis://localhost:6379/0
```

### 7. Run Backend
```bash
source venv/bin/activate
python main.py
# Or with uvicorn directly:
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be available at: **http://localhost:8000**

API Documentation: **http://localhost:8000/docs**

---

## Frontend Setup

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Configure Environment
```bash
# Create .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local
```

### 3. Run Frontend
```bash
npm run dev
```

Frontend will be available at: **http://localhost:3000**

---

## Quick Start Script

### Linux/Mac
```bash
#!/bin/bash
# start.sh

# Terminal 1: Start Backend
cd backend
source venv/bin/activate
python main.py &

# Terminal 2: Start Frontend
cd frontend
npm run dev &

echo "✅ Backend: http://localhost:8000"
echo "✅ Frontend: http://localhost:3000"
echo "✅ API Docs: http://localhost:8000/docs"
```

### Windows (PowerShell)
```powershell
# start.ps1

# Start Backend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; .\venv\Scripts\activate; python main.py"

# Start Frontend  
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Write-Host "✅ Backend: http://localhost:8000"
Write-Host "✅ Frontend: http://localhost:3000"
Write-Host "✅ API Docs: http://localhost:8000/docs"
```

Make executable:
```bash
chmod +x start.sh
./start.sh
```

---

## Troubleshooting

### Port Already in Use
```bash
# Kill process on port 8000
lsof -ti:8000 | xargs kill -9

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### PostgreSQL Connection Error
```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# Start PostgreSQL
sudo systemctl start postgresql
```

### Redis Connection Error (Optional)
```bash
# Redis is optional - comment out in code if not using
# Or install Redis:
sudo apt-get install redis-server
sudo systemctl start redis
```

### Module Not Found
```bash
# Reinstall backend dependencies
cd backend
source venv/bin/activate
pip install -r requirements.txt --force-reinstall

# Reinstall frontend dependencies
cd frontend
rm -rf node_modules package-lock.json
npm install
```

---

## Development Workflow

### Backend Only
```bash
cd backend
source venv/bin/activate
uvicorn main:app --reload
```

### Frontend Only
```bash
cd frontend
npm run dev
```

### Test API
```bash
curl http://localhost:8000/health
```

### Run with Auto-reload
Both backend (uvicorn --reload) and frontend (npm run dev) support hot reload automatically.

---

## Production Build

### Frontend
```bash
cd frontend
npm run build
npm start  # Runs on port 3000
```

### Backend (with gunicorn)
```bash
cd backend
source venv/bin/activate
pip install gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

---

## Stop Services

```bash
# Find and kill processes
ps aux | grep "main.py"
ps aux | grep "next"
kill -9 <PID>

# Or use pkill
pkill -f "main.py"
pkill -f "next"
```
