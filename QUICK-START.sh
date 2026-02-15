#!/bin/bash

echo "🚀 Conflict Intelligence Platform - Quick Start"
echo "=============================================="
echo ""

# Check if we're in the right directory
if [ ! -d "backend" ] || [ ! -d "frontend" ]; then
    echo "❌ Error: Please run this script from the project root directory"
    echo "   (should contain 'backend' and 'frontend' folders)"
    exit 1
fi

# 1. Setup Backend
echo "📦 Setting up backend..."
cd backend

if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate
echo "Installing dependencies..."
pip install -q -r requirements.txt --break-system-packages
python -m spacy download en_core_web_sm

echo "✅ Backend ready!"
echo ""

# 2. Setup Frontend
echo "📦 Setting up frontend..."
cd ../frontend

if [ ! -d "node_modules" ]; then
    echo "Installing Node dependencies..."
    npm install
fi

# Install axios if not present
npm list axios > /dev/null 2>&1 || npm install axios

# Copy integrated component
if [ -f "../ConflictPlatform-WORKING.tsx" ]; then
    echo "Installing integrated component..."
    cp ../ConflictPlatform-WORKING.tsx pages/index.tsx
fi

# Setup env
if [ ! -f ".env.local" ]; then
    echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local
fi

echo "✅ Frontend ready!"
echo ""

# 3. Start services
echo "🚀 Starting services..."
echo ""
echo "Backend will start on: http://localhost:8000"
echo "Frontend will start on: http://localhost:3000"
echo ""
echo "Press Ctrl+C in each terminal to stop"
echo ""

# Start backend in new terminal
cd ../backend
if command -v gnome-terminal &> /dev/null; then
    gnome-terminal -- bash -c "source venv/bin/activate && python main.py; exec bash"
elif command -v xterm &> /dev/null; then
    xterm -e "cd $(pwd) && source venv/bin/activate && python main.py; bash" &
else
    echo "⚠️  Could not detect terminal. Start backend manually:"
    echo "   cd backend && source venv/bin/activate && python main.py"
fi

# Start frontend in new terminal
cd ../frontend
if command -v gnome-terminal &> /dev/null; then
    gnome-terminal -- bash -c "npm run dev; exec bash"
elif command -v xterm &> /dev/null; then
    xterm -e "cd $(pwd) && npm run dev; bash" &
else
    echo "   cd frontend && npm run dev"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "📖 Next steps:"
echo "   1. Wait for both services to start"
echo "   2. Open http://localhost:3000 in your browser"
echo "   3. Start analyzing conflicts!"
echo ""
