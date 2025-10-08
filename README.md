# Movies Diary

Search for movies and manage your favorites. Built with Next.js and NestJS.

## Features

- Search movies using OMDb API
- Add/remove favorites with pagination
- Space-themed UI with animated starfield
- TypeScript frontend and backend

## Setup

### 1. Get an API Key
Get a free API key from [OMDb API](https://www.omdbapi.com/apikey.aspx)

### 2. Backend
```bash
cd backend
npm install

# Create .env file
echo "PORT=3000" > .env
echo "CORS_ORIGIN=http://localhost:3001" >> .env
echo "OMDB_API_KEY=your_api_key_here" >> .env

npm run start:dev
```
Runs on http://localhost:3000

### 3. Frontend
```bash
cd frontend
npm install

# Create .env.local file
echo "NEXT_PUBLIC_API_BASE_URL=http://localhost:3000" > .env.local

npm run dev
```
Runs on http://localhost:3001

## Running Tests

### Backend Tests (NestJS)

```bash
cd backend

# Run all unit tests
npm test

# Run tests in watch mode (auto-rerun on file changes)
npm run test:watch

# Run tests with coverage report
npm run test:cov

# Run end-to-end (E2E) tests
npm run test:e2e

# Debug tests
npm run test:debug
```

**Test Files Location:**
- Unit tests: `backend/src/**/*.spec.ts`
- E2E tests: `backend/test/*.e2e-spec.ts`

### Frontend Tests (Next.js)

```bash
cd frontend

# Run all tests
npm test

# Run tests in watch mode (auto-rerun on file changes)
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

**Test Files Location:**
- Component tests: `frontend/src/app/**/__tests__/*.test.tsx`
- API tests: `frontend/src/lib/__tests__/*.test.ts`

### Run All Tests (Both Frontend & Backend)

From the project root directory:

```bash
# Run sequentially
(cd backend && npm test) && (cd frontend && npm test)

# Or run in separate terminals
# Terminal 1: cd backend && npm test
# Terminal 2: cd frontend && npm test
```

## Tech Stack

**Backend (NestJS)**
- TypeScript
- In-memory storage (Map)
- Axios for OMDb API calls
- RESTful endpoints

**Frontend (Next.js)**
- React 19
- TanStack Query for state management
- Tailwind CSS
- TypeScript

## API Endpoints

```
GET    /movies/search?q={query}&page={page}     # Search movies (paginated)
GET    /movies/favorites?page={page}&limit=12    # List favorites (paginated)
POST   /movies/favorites                         # Add favorite
DELETE /movies/favorites/:imdbID                 # Remove favorite
```

## Project Structure

```
MOVIES-DIARY/
├── backend/
│   └── src/
│       ├── main.ts
│       ├── app.module.ts
│       └── movies/
│           ├── movies.controller.ts    # API routes
│           └── movies.service.ts       # Business logic
│
└── frontend/
    └── src/
        ├── app/
        │   ├── page.tsx                # Search page
        │   └── favorites/page.tsx      # Favorites page
        ├── components/
        │   └── Starfield.tsx           # Background animation
        └── lib/
            └── api.ts                  # API client
```
### Deployment Checklist

Before going to production, ensure:

- [ ] All environment variables moved to secret manager
- [ ] HTTPS enabled with valid SSL certificate
- [ ] Rate limiting configured
- [ ] Authentication implemented (if multi-user)
- [ ] Database backups automated
- [ ] Error tracking (Sentry) configured
- [ ] Logging (Winston/CloudWatch) enabled
- [ ] Security headers (Helmet) added
- [ ] CORS properly configured (whitelist only)
- [ ] Input validation on all endpoints
- [ ] CI/CD pipeline tested
- [ ] Load testing performed
- [ ] Security scan passed (Snyk, Trivy)
- [ ] Monitoring dashboards created
- [ ] Health check endpoints added
- [ ] Database migrations strategy defined
- [ ] Rollback plan documented

## Notes

- Favorites are stored in-memory (resets on server restart)
- Free OMDb API has 1000 requests/day limit
- CORS enabled for development (configure for production)

## License

MIT
