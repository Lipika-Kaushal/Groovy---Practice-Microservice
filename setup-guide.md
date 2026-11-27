# Setup Guide

## Docker Compose

1. Copy `.env.example` to `.env` and replace sample secrets.
2. From this directory run `docker compose up --build -d`.
3. Open `http://localhost:5173`.
4. Gateway: `http://localhost:8080`.
5. RabbitMQ management: `http://localhost:15672`.

Stop with `docker compose down`. Remove the PostgreSQL volume with `docker compose down -v`.

## Local Python development

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pytest
```

Run services with the commands in [README.md](README.md).

## Local frontend

```powershell
cd frontend
npm install
npm run dev
```
