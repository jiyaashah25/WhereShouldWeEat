# Where Should We Eat?

A full-stack web application for discovering restaurants, filtering by preferences, and deciding where to eat with a random picker and interactive spinning wheel.

## Tech Stack

- **Frontend:** React, Vite, JavaScript, CSS, React Router, Axios
- **Backend:** Python, FastAPI, Pydantic
- **Database:** MongoDB, PyMongo

## Project Structure

```
WhereShouldWeEat/
  frontend/
  backend/
    main.py
    database.py
    models/
    routes/
    requirements.txt
  README.md
```

## Setup

### Backend
1. `cd backend`
2. Create a virtual environment: `python -m venv venv`
3. Activate it and install dependencies: `pip install -r requirements.txt`
4. Copy `.env.example` to `.env` and configure `MONGODB_URI`
5. Run: `uvicorn main:app --reload`

### Frontend
1. `cd frontend`
2. Copy `.env.example` to `.env`
3. Install dependencies: `npm install`
4. Run: `npm run dev`
