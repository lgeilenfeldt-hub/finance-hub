#!/bin/bash
# ─── Finance Hub — Git Push Setup ────────────────────────────────────────────
# Drag this file into your Terminal window and press Enter to run.

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║     Finance Hub — GitHub Push Setup      ║"
echo "╚══════════════════════════════════════════╝"
echo ""
echo "Working in: $SCRIPT_DIR"
echo ""

# ── 1. Initialize git ─────────────────────────────────────────────────────────
if [ ! -d ".git" ]; then
  echo "→ Initializing git..."
  git init
  git branch -M main
else
  echo "→ Git already initialized."
fi

# ── 2. Configure git identity ─────────────────────────────────────────────────
git config user.email "lgeilenfeldt@gmail.com"
git config user.name "Louis Geilenfeldt"

# ── 3. Stage and commit all files ─────────────────────────────────────────────
echo "→ Staging all files..."
git add .
echo "→ Creating initial commit..."
git commit -m "Initial commit: Finance Hub app" 2>/dev/null || echo "   (nothing new to commit)"

# ── 4. Add remote ─────────────────────────────────────────────────────────────
if ! git remote | grep -q "origin"; then
  echo "→ Adding GitHub remote..."
  git remote add origin https://github.com/lgeilenfeldt-hub/finance-hub.git
else
  git remote set-url origin https://github.com/lgeilenfeldt-hub/finance-hub.git
  echo "→ Remote already set."
fi

# ── 5. Push ───────────────────────────────────────────────────────────────────
echo ""
echo "→ Pushing to GitHub..."
echo "   (You'll be prompted for your GitHub username + Personal Access Token)"
echo "   Get a token at: https://github.com/settings/tokens/new?scopes=repo"
echo ""
git push -u origin main

echo ""
echo "✅ Done! Code is now on GitHub."
echo "   https://github.com/lgeilenfeldt-hub/finance-hub"
echo ""
