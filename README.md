# Thum.ai - Thumbnail Generator SaaS

AI-powered thumbnail generation platform that creates multiple stylized thumbnails from a headshot image and creative brief.

## Features

- Generate up to 10 thumbnail variants in different styles
- Real-time streaming updates via Server-Sent Events (SSE)
- Image storage via ImageKit
- User authentication and credit-based usage system
- Stripe integration for subscriptions (Pro and Max plans)

## Tech Stack

### Backend
- **FastAPI** - Python web framework
- **SQLModel** - Database ORM (PostgreSQL)
- **OpenAI API** - GPT Image models for thumbnail generation
- **ImageKit** - Image storage and CDN
- **Stripe** - Payment processing

### Frontend
- **Next.js 16** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Radix UI** - Component primitives

## Project Structure

backend/
  - main.py       # Application entry point
  - routes.py     # API endpoints
  - models.py     # Database models
  - config.py     # Configuration
  - auth.py       # Authentication
  - services/
    - generator.py    # Thumbnail generation
    - openai_service.py
    - imagekit_service.py

frontend/
  - src/
    - app/       # Pages and routes
    - components/
    - lib/       # Utilities and API client
  - package.json

## Setup

### Backend

1. Create a virtual environment:
   python -m venv .venv
   source .venv/bin/activate  # Windows: .venv\\Scripts\\activate\n
2. Install dependencies:
   pip install -r backend/requirements.txt

3. Configure environment variables:
   cp backend/.env.example backend/.env

Required environment variables (see backend/.env.example):
- OPENAI_API_KEY - OpenAI API key
- IMAGEKIT_PRIVATE_KEY, IMAGEKIT_PUBLIC_KEY, IMAGEKIT_URL_ENDPOINT - ImageKit credentials
- STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRO_PRICE_ID, STRIPE_MAX_PRICE_ID - Stripe credentials
- SECRET_KEY - JWT signing key
- DATABASE_URL - PostgreSQL connection string

4. Run server:
   uvicorn backend.main:app --reload --port 8001

### Frontend

1. cd frontend && yarn install
2. NEXT_PUBLIC_API_URL=http://localhost:8001
3. yarn dev

## API Endpoints

- POST /api/upload-headshot - Upload headshot image
- POST /api/jobs - Create thumbnail generation job
- GET /api/jobs/{job_id} - Get job status and thumbnails
- GET /api/jobs/{job_id}/stream - Stream job progress (SSE)
- DELETE /api/jobs/{job_id} - Delete a job

## Development

- Backend: uvicorn backend.main:app --reload --port 8001
- Frontend: yarn dev (in frontend directory)
- Frontend lint: yarn lint (in frontend directory)
