#!/bin/bash
echo "=========================================="
echo "   SegmentAI - Setup Script (Mac/Linux)"
echo "=========================================="

# Check Python
if ! command -v python3 &>/dev/null; then
  echo "[ERROR] Python 3 not found! Install from https://python.org"
  exit 1
fi
echo "[OK] Python 3 found: $(python3 --version)"

# Check Node
if ! command -v node &>/dev/null; then
  echo "[ERROR] Node.js not found! Install from https://nodejs.org"
  exit 1
fi
echo "[OK] Node.js found: $(node --version)"

echo ""
echo "--- Setting up Backend ---"
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
echo "[OK] Backend ready"

echo ""
echo "--- Setting up Frontend ---"
cd ../frontend
npm install
echo "[OK] Frontend ready"

echo ""
echo "=========================================="
echo "   Setup Complete!"
echo "=========================================="
echo ""
echo "To start the project open 2 terminals:"
echo "  Terminal 1: cd backend && source venv/bin/activate && uvicorn main:app --reload --port 8000"
echo "  Terminal 2: cd frontend && npm run dev"
echo ""
echo "Then open: http://localhost:5173"
