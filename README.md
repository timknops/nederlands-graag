# Nederlands Graag

A full-stack application with Django backend and React Router frontend for learning Dutch.

## Prerequisites

Verify your installations:

```bash
python --version  # Should be 3.12+
node --version    # Should be 20+
npm --version
git --version
```

## Installation

### 1. Clone the Repository

```bash
git clone git@uva-hva.gitlab.host:se-specialization-2025-1-projects/tse2/nederlandsgraag_bugbusters.git
cd nederlands_graag
```

### 2. Back-end Setup (Django API)

#### Create and Activate Virtual Environment

**Linux/macOS:**

```bash
cd api
python -m venv venv
source venv/bin/activate
```

**Windows:**

```bash
cd api
python -m venv venv
venv\Scripts\activate
```

#### Install Python Dependencies

```bash
pip install -r requirements.txt
```

#### Run Database Migrations

```bash
python manage.py migrate
```

### 3. Front-end Setup (React Router)

Open a new terminal window (keep the backend terminal open):

```bash
cd web
npm install
```

### 4. Pre-commit Hooks Setup

From the project root directory:

```bash
pre-commit install
```

This sets up automatic code formatting and linting before each commit.

## Running the Application

You'll need **two terminal windows** - one for back-end, one for front-end.

### Terminal 1: Start Backend Server

```bash
cd api
# If you aren't yet in the virtual environment, activate it
source venv/bin/activate  # On Windows: venv\Scripts\activate
python manage.py runserver
```

Backend will be available at: **http://localhost:8000**

### Terminal 2: Start Front-end Server

```bash
cd web
npm run dev
```

Frontend will be available at: **http://localhost:5173**

## Verify Installation

1. Open your browser to **http://localhost:5173**
2. You should see the welcome page
3. The page should display a message from the backend API

## Project Structure

```
nederlands_graag/
├── api/                    # Django backend
│   ├── nederlands_graag/   # Django project settings
│   ├── manage.py
│   ├── requirements.txt
│   └── mypy.ini
├── web/                    # React Router frontend
│   ├── app/                # Application code
│   ├── public/             # Static assets
│   ├── package.json
│   ├── eslint.config.mjs
│   └── .prettierrc
├── .pre-commit-config.yaml # Pre-commit hooks configuration
└── README.md
```
