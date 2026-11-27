# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

EnglishForce is an online English learning platform (graduation project) with a monorepo structure:

- `EnglishForce-backend/` — Node.js + Express REST API — see `EnglishForce-backend/CLAUDE.md`
- `EnglishForce-frontend/` — React 19 SPA — see `EnglishForce-frontend/CLAUDE.md`
- `EnglishForce-AI/AIServer/` — FastAPI Python AI service (chatbot + recommendations)
- `EnglishForce-general/` — Shared docs and DB design

## Commands

Two ways to run the stack — pick one:

### Option A: Docker (all services)

```bash
docker-compose up -d   # spin up backend, frontend, AI service, and Postgres together
```

### Option B: Without Docker (run each service manually)

Requires a local PostgreSQL instance (create a database named `englishforce`) and Redis. Start each service in its own terminal:

- Backend — see commands in `EnglishForce-backend/CLAUDE.md` (`npm run dev`, plus `npx sequelize-cli db:migrate` / `db:seed:all` against the local DB first)
- Frontend — see commands in `EnglishForce-frontend/CLAUDE.md` (`npm start`)
- AI service (optional):
    ```bash
    cd EnglishForce-AI/AIServer
    pip install -r requirements.txt
    python server.py
    ```

## Architecture

### System Overview

- Frontend SPA calls the backend REST API directly (JWT-based auth).
- Backend (Express + Sequelize) persists to PostgreSQL, caches via Redis, stores media via Cloudinary, and processes payments via Stripe.
- The AI service is a separate FastAPI process for chatbot Q&A and course recommendations; it reads from the same PostgreSQL database rather than going through the backend API.

### AI Service Structure

- `chatbot/` → intent-based chatbot using TensorFlow/Keras neural network
- `recommended_system/` → hybrid recommendation engine (collaborative filtering + content-based) using scikit-learn
- `db_utils.py`, `config.py` → DB connection and configuration utilities
- FastAPI app in `server.py`

## Environment Setup

Each service has its own `.env.example` — copy it to `.env` in that service's directory. Backend and frontend variables are documented in their respective `CLAUDE.md` files.

**AI Service:**

- `DATABASE_URL`
- Server host/port settings
