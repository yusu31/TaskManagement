#!/usr/bin/env bash
# TaskManagement をローカルで起動するスクリプト
# 初回: ./start.sh --setup で依存インストール込みで起動
# 2回目以降: ./start.sh だけでOK
set -e
cd "$(dirname "$0")"

if [ "$1" = "--setup" ]; then
  (cd frontend && npm install)
fi

docker-compose up -d

(
  cd backend
  ./gradlew bootRun
) &

(
  cd frontend
  npm run dev
) &

echo ""
echo "起動しました: http://localhost:5173"
echo "(バックエンド API: http://localhost:8080)"
wait
