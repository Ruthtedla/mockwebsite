#!/bin/bash
set -e
cd "$(dirname "$0")/.."

echo "=== Maleda Dairy Setup ==="

if ! docker info > /dev/null 2>&1; then
  echo ""
  echo "ERROR: Docker is not running."
  echo "Please start Docker Desktop, then run this script again."
  echo ""
  exit 1
fi

echo "Starting PostgreSQL..."
docker compose up -d
sleep 3

echo "Running migrations..."
npm run db:migrate

echo "Seeding demo data..."
npm run db:seed

echo ""
echo "Setup complete!"
echo ""
echo "  npm run dev"
echo ""
echo "Dev:  npm run dev     → http://localhost:5173"
echo "Prod: docker compose up app -d → http://localhost:4000"
echo "Login: owner@maleda.et / password123"
echo ""
