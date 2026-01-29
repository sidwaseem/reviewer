# Reviewer - AI-Powered CV Review Application

Reviewer is a comprehensive platform connecting job seekers and employers, featuring AI-powered CV analysis, job matching, and streamlined application management.

## Features

- **Job Board**: Search and filter jobs by keywords, location, and type.
- **User Profiles**: Manage personal details, professional headlines, and bios.
- **Company Management**: Create and manage company profiles.
- **CV Analysis**: AI-driven insights for CV improvement (integration with OpenAI).
- **Notifications**: Real-time updates for job applications and matches.

## Prerequisites

Ensure you have the following installed on your machine:

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [Python](https://www.python.org/) (v3.10 or higher) for AI Microservice
- [Docker](https://www.docker.com/) & Docker Compose (for the database)
- npm, yarn, or pnpm

## Getting Started

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Reviewer
```

### 2. Environment Setup

Copy the example environment file (or create one) based on the configuration below:

```bash
# Create .env file
touch .env
```

Add the following variables to your `.env` file:

```env
# Database Configuration (PostgreSQL)
POSTGRES_USER=user
POSTGRES_PASSWORD=password
POSTGRES_DB=reviewer
DATABASE_URL="postgresql://user:password@localhost:5432/reviewer?schema=public"

# NextAuth / Authentication
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"

# AI Configuration
OPENAI_API_KEY="your-openai-api-key"
OPENAI_MODEL="gemini-3-flash-preview"

# Local LLM Configuration (Optional)
LOCAL_LLM_ENABLED=false
LOCAL_LLM_ENDPOINT="http://localhost:1234/v1"
LOCAL_LLM_MODEL="mistralai/devstral-small-2-2512"

dummy data
npx prisma db seed
dymmy users password: password123

```

### 3. Database Setup (Docker)

We use Docker to run the PostgreSQL database.

**Start the Database:**

```bash
docker compose up -d
```

This will start a PostgreSQL container listening on port `5432`.

**Check Container Status:**

```bash
docker ps
```

**Stop the Database:**

```bash
docker compose down
```

**View Database Logs:**

```bash
docker compose logs -f
```

### 4. Install Dependencies & Setup Prisma

Once the database is running, install the project dependencies and set up the database schema.

```bash
# Install dependencies
npm install

# Generate Prisma Client
npx prisma generate

# Push schema to the database
npx prisma db push

# Add sample data in to the database
npx prisma db seed

# Backup
sample data stored in database/sample-db.zip
```

To visualize and manage your data, you can use Prisma Studio:

```bash
npx prisma studio
```

### 5. AI Microservice Setup (Python)

The project includes a Python microservice for heavy AI tasks.

**1. Create a virtual environment:**

```bash
cd ai-service
python -m venv venv
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate
```

**2. Install Dependencies:**

```bash
pip install -r requirements.txt
```

**3. Run the Service:**

```bash
uvicorn app.main:app --reload
```

The service will run at `http://localhost:8000`.

## Running the Application

### Development Mode

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Production Build

To build and start the application for production:

```bash
npm run build
npm start
```

## Project Structure

- `src/app`: Next.js App Router pages and API routes.
- `src/components`: Reusable UI components.
- `src/lib`: Utility functions, Prisma client, and configurations.
- `prisma`: Database schema and migrations.
- `docs`: Project documentation.

## Common Commands Summary

| Command                | Description               |
| ---------------------- | ------------------------- |
| `npm run dev`          | Start development server  |
| `docker compose up -d` | Start PostgreSQL database |
| `npx prisma db push`   | Sync schema with database |
| `npx prisma studio`    | Open database GUI         |
| `npm run lint`         | Run code linter           |
| `uvicorn app.main:app` | Start AI Service (Python) |

| `npx prisma migrate dev --name init 2>&1` | Modify tables and seeds database |
