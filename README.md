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
