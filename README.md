# Movies Diary

A full-stack Movie Search and Favorites application built with Next.js (frontend) and NestJS (backend). This app demonstrates modern web development practices with clean architecture, type safety, and efficient state management.

## Features

- **Movie Search**: Real-time search for movies by title using the OMDb API
- **Favorites Management**: Add and remove movies from a favorites list with instant UI updates
- **Responsive UI**: Modern, space-themed design with Tailwind CSS and animated starfield background
- **Optimistic Updates**: TanStack Query provides automatic caching and cache invalidation
- **Type Safety**: Full TypeScript implementation across frontend and backend

## Quick Start (Local Setup After Cloning)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd MOVIES-DIARY
```

**Note**: The repository includes comprehensive `.gitignore` files at root, backend, and frontend levels to prevent committing sensitive files (environment variables, node_modules, build artifacts, etc.).

### 2. Backend Setup
```bash
cd backend
npm install

# Create .env file with your configuration
cat > .env << EOF
PORT=3000
CORS_ORIGIN=http://localhost:3001
OMDB_API_KEY=your_omdb_api_key_here
EOF

# Start the backend server
npm run start:dev
```

The API will be available at `http://localhost:3000`.

### 3. Frontend Setup
Open a new terminal window:
```bash
cd frontend
npm install

# Create .env.local file
cat > .env.local << EOF
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
EOF

# Start the frontend development server
npm run dev
```

The app will be available at `http://localhost:3001`.

### 4. Get Your OMDb API Key
Visit [OMDb API](https://www.omdbapi.com/apikey.aspx) to get a free API key and replace `your_omdb_api_key_here` in the backend `.env` file.

## Architecture & Design Decisions

### Backend Architecture (NestJS)

#### Code Structure
The backend follows NestJS modular architecture with clear separation of concerns:

```
backend/src/
├── main.ts                 # Application entry point, CORS & port configuration
├── app.module.ts           # Root module, imports all feature modules
├── movies/
│   ├── movies.module.ts    # Movies feature module
│   ├── movies.controller.ts # HTTP endpoints & request/response handling
│   └── movies.service.ts   # Business logic & data management
```

#### Design Justifications

1. **Service Layer Pattern**
   - `MoviesService` encapsulates all business logic and data operations
   - Controller remains thin, only handling HTTP concerns
   - Makes testing easier by isolating business logic from HTTP layer
   - Example: Deduplication logic is in the service, not the controller

2. **In-Memory Storage with Map**
   ```typescript
   private readonly favorites = new Map<string, MovieSummary>();
   ```
   - **Why Map?** O(1) lookup, insertion, and deletion by `imdbID`
   - Prevents duplicate favorites automatically (Map keys are unique)
   - Easy to convert to database integration later (same interface)
   - Trade-off: Data is lost on server restart (acceptable for demo/prototype)

3. **RESTful API Design**
   - `GET /movies/search?q={query}` - Query parameter for filtering
   - `GET /movies/favorites` - List all favorites
   - `POST /movies/favorites` - Add favorite (idempotent, can be called multiple times safely)
   - `DELETE /movies/favorites/:imdbID` - Remove specific favorite
   - Uses appropriate HTTP methods and status codes

4. **Error Handling**
   ```typescript
   if (!this.favorites.has(imdbID)) {
     throw new NotFoundException('Favorite not found');
   }
   ```
   - NestJS automatically converts exceptions to appropriate HTTP responses
   - `NotFoundException` → 404 status code
   - Graceful handling of OMDb API failures (returns empty array instead of crashing)

5. **Type Safety**
   ```typescript
   export type MovieSummary = {
     imdbID: string;
     Title: string;
     Year: string;
     Poster: string;
   };
   ```
   - Shared type definition ensures contract between frontend and backend
   - TypeScript catches type errors at compile time

### Frontend Architecture (Next.js)

#### Code Structure
```
frontend/src/
├── app/
│   ├── layout.tsx          # Root layout, Starfield background, QueryClientProvider
│   ├── page.tsx            # Home page: search & results
│   ├── favorites/
│   │   └── page.tsx        # Favorites page: list favorites
│   └── providers.tsx       # TanStack Query setup
├── components/
│   └── Starfield.tsx       # Animated background component
└── lib/
    └── api.ts              # API client & data fetching functions
```

#### Design Justifications

1. **API Client Layer (`lib/api.ts`)**
   ```typescript
   export async function searchMovies(query: string): Promise<MovieSummary[]>
   export async function addFavorite(movie: MovieSummary): Promise<void>
   ```
   - **Separation of Concerns**: API logic separated from UI components
   - **Type Safety**: All functions have explicit return types
   - **Reusability**: Functions can be used by any component
   - **Testability**: Easy to mock for unit tests
   - **Maintainability**: API URL changes only affect this file

2. **Component Architecture**
   - **Client Components** (`"use client"`): Used for interactive components with hooks
   - **Server Components**: Layout and static parts (Next.js 13+ App Router)
   - **Single Responsibility**: Each page has one clear purpose
   - **No prop drilling**: TanStack Query manages server state globally

3. **Styling Approach**
   - Tailwind CSS utility classes for rapid development
   - Custom CSS variables for theme consistency (glass-card, gradients)
   - Mobile-first responsive design (grid adapts to screen size)
   - Modern glassmorphism effects with backdrop filters

### TanStack Query Implementation

#### Setup (`providers.tsx`)
```typescript
const [queryClient] = useState(() => new QueryClient());
return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
```
- **Why `useState`?** Ensures `QueryClient` is only created once per client-side session
- **Provider Pattern**: Makes query client available to all child components

#### Queries (Data Fetching)

1. **Search Query**
   ```typescript
   const { data: results = [], isFetching } = useQuery({
     queryKey: ["search", query],
     queryFn: () => searchMovies(query),
     enabled: query.trim().length > 0,
   });
   ```
   - **Query Key**: `["search", query]` - cache is keyed by search term
   - **Why this works**: Each unique query has its own cache entry
   - **`enabled` option**: Prevents unnecessary API calls when query is empty
   - **`isFetching` flag**: Shows loading state to user
   - **Default value**: Empty array prevents undefined errors
   - **Auto refetching**: TanStack Query refetches on window focus (stale data updates)

2. **Favorites Query**
   ```typescript
   const { data: favorites = [] } = useQuery({
     queryKey: ["favorites"],
     queryFn: () => listFavorites(),
   });
   ```
   - **Static Query Key**: `["favorites"]` - single cache entry for all favorites
   - **Shared Across Pages**: Both home and favorites page use same query key
   - **Automatic Sync**: When one page updates, other page sees the change

#### Mutations (Data Modification)

1. **Add Favorite Mutation**
   ```typescript
   const addMut = useMutation({
     mutationFn: (m: MovieSummary) => addFavorite(m),
     onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
   });
   ```
   - **`mutationFn`**: The async function that performs the API call
   - **`onSuccess` callback**: Runs after successful API response
   - **Cache Invalidation**: `invalidateQueries` marks favorites cache as stale
   - **Automatic Refetch**: TanStack Query automatically refetches invalidated queries
   - **Why invalidate?** Ensures UI shows latest data after adding favorite

2. **Remove Favorite Mutation**
   ```typescript
   const delMut = useMutation({
     mutationFn: (id: string) => removeFavorite(id),
     onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
   });
   ```
   - Same pattern as add mutation (consistency)
   - `isPending` flag used to disable buttons during operation
   - Prevents duplicate submissions

#### Benefits of TanStack Query

1. **Automatic Caching**
   - Search results are cached by query term
   - No need to manually manage cache state
   - Reduces unnecessary API calls

2. **Loading States**
   - `isFetching`, `isPending` flags automatically managed
   - No need for manual `useState` for loading indicators

3. **Error Handling**
   - Built-in error state management
   - Automatic retries on failure (configurable)

4. **Optimistic UI**
   - Can implement optimistic updates easily
   - User sees immediate feedback before server response

5. **Data Synchronization**
   - Cache invalidation ensures all components show same data
   - Refetches happen automatically when needed

6. **Developer Experience**
   - Less boilerplate than manual state management
   - DevTools available for debugging

## Detailed Project Structure

```
MOVIES-DIARY/
├── backend/                 # NestJS API Server
│   ├── src/
│   │   ├── main.ts          # Entry point: Bootstrap, CORS, port config
│   │   ├── app.module.ts    # Root module: Imports movies module
│   │   ├── app.controller.ts # Health check endpoint
│   │   ├── app.service.ts   # App-level services
│   │   └── movies/
│   │       ├── movies.module.ts     # Movies feature module
│   │       ├── movies.controller.ts # REST endpoints for movies
│   │       └── movies.service.ts    # Business logic & in-memory storage
│   ├── test/                # E2E tests
│   ├── .env                 # Environment variables (create this)
│   ├── package.json         # Dependencies & scripts
│   ├── tsconfig.json        # TypeScript configuration
│   └── nest-cli.json        # NestJS CLI configuration
│
└── frontend/                # Next.js Application
    ├── src/
    │   ├── app/
    │   │   ├── layout.tsx          # Root layout with Starfield
    │   │   ├── page.tsx            # Home: Search movies
    │   │   ├── providers.tsx       # TanStack Query provider
    │   │   ├── globals.css         # Global styles & custom CSS
    │   │   └── favorites/
    │   │       └── page.tsx        # Favorites page
    │   ├── components/
    │   │   └── Starfield.tsx       # Animated background
    │   └── lib/
    │       └── api.ts              # API client functions
    ├── public/              # Static assets
    ├── .env.local           # Environment variables (create this)
    ├── package.json         # Dependencies & scripts
    ├── tsconfig.json        # TypeScript configuration
    ├── tailwind.config.ts   # Tailwind CSS configuration
    └── next.config.ts       # Next.js configuration
```

## Key Design Patterns

### 1. Separation of Concerns
- **Backend**: Controller → Service → Data Layer
- **Frontend**: Component → API Client → Backend

### 2. Type Safety
- Shared `MovieSummary` type between frontend and backend
- Full TypeScript coverage with strict mode

### 3. State Management Strategy
- **Server State**: TanStack Query (API data, caching)
- **Local State**: React `useState` (UI state like search input)
- **No global state needed**: TanStack Query handles synchronization

### 4. Error Handling
- Backend: NestJS exception filters
- Frontend: TanStack Query error states
- Graceful degradation (e.g., empty results on API failure)

### 5. Performance Optimizations
- Query caching reduces redundant API calls
- Debouncing can be added to search input (future enhancement)
- Map data structure for O(1) favorite lookups

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- An OMDb API key (get one at [OMDb API](https://www.omdbapi.com/apikey.aspx))

## API Endpoints

### Search Movies
```
GET /movies/search?q={query}
```
- **Purpose**: Search for movies by title using OMDb API
- **Query Parameters**: `q` (required) - search query string
- **Response**: `{ results: MovieSummary[] }`
- **Example**: `GET /movies/search?q=inception`

### Get Favorites
```
GET /movies/favorites
```
- **Purpose**: Retrieve all favorite movies
- **Response**: `{ favorites: MovieSummary[] }`
- **Note**: In-memory storage, resets on server restart

### Add Favorite
```
POST /movies/favorites
```
- **Purpose**: Add a movie to favorites
- **Body**: `MovieSummary` object
- **Response**: `{ ok: true }`
- **Idempotent**: Safe to call multiple times with same movie

### Remove Favorite
```
DELETE /movies/favorites/:imdbID
```
- **Purpose**: Remove a movie from favorites
- **URL Parameter**: `imdbID` - IMDb identifier
- **Response**: `{ ok: true }`
- **Error**: Returns 404 if favorite not found

## Technology Stack

### Backend
- **Framework**: NestJS 10.x - Modular Node.js framework with TypeScript
- **Language**: TypeScript - Type safety and modern JavaScript features
- **HTTP Client**: Axios - Promise-based HTTP requests to OMDb API
- **Validation**: NestJS built-in pipes and decorators
- **Testing**: Jest - Unit and E2E testing framework

### Frontend
- **Framework**: Next.js 15.x - React framework with App Router
- **Language**: TypeScript
- **State Management**: TanStack Query v5 - Server state & caching
- **Styling**: Tailwind CSS - Utility-first CSS framework
- **HTTP Client**: Axios - API communication
- **UI**: React 19 with client/server components

### Development Tools
- **Linting**: ESLint - Code quality
- **Build Tools**: Next.js compiler, NestJS CLI
- **Package Manager**: npm

## Development Best Practices Used

1. **Type Safety**: Strict TypeScript configuration across the stack
2. **Code Organization**: Feature-based modules, clear separation of concerns
3. **Error Handling**: Graceful degradation, proper HTTP status codes
4. **Performance**: Query caching, efficient data structures (Map)
5. **Maintainability**: Consistent naming, single responsibility principle
6. **User Experience**: Loading states, instant feedback, responsive design

## Production Deployment: Required Tools & Frameworks

To safely and securely deploy this application to production, the following tools and frameworks are essential:

### 1. Security & Authentication

#### **Helmet.js** (Backend)
```typescript
import helmet from '@nestjs/platform-express';
app.use(helmet()); // Adds security headers
```
- **Purpose**: Protects against common vulnerabilities (XSS, clickjacking, MIME sniffing)
- **Why**: Sets HTTP security headers automatically
- **Configuration**: CSP, HSTS, X-Frame-Options, etc.

#### **Rate Limiting** (Backend)
```typescript
import { ThrottlerModule } from '@nestjs/throttler';
```
- **Tool**: `@nestjs/throttler` or `express-rate-limit`
- **Purpose**: Prevents DDoS attacks and API abuse
- **Configuration**: Limit requests per IP (e.g., 100 requests per 15 minutes)
- **Why**: Protects OMDb API quota and server resources

#### **Authentication & Authorization** (Backend)
```typescript
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
```
- **Tool**: Passport.js with JWT strategy
- **Alternative**: NextAuth.js for full-stack solution
- **Purpose**: User authentication and session management
- **Why**: Required for multi-user favorites (currently shared in-memory)
- **Implementation**: JWT tokens, refresh tokens, secure HTTP-only cookies

#### **Input Validation & Sanitization** (Backend)
```typescript
import { ValidationPipe } from '@nestjs/common';
import { class-validator, class-transformer } from 'class-validator';
```
- **Purpose**: Validate all incoming data, prevent injection attacks
- **Why**: Protects against SQL injection, NoSQL injection, XSS
- **Implementation**: DTOs with class-validator decorators

#### **CORS Configuration** (Backend)
```typescript
app.enableCors({
  origin: process.env.ALLOWED_ORIGINS.split(','),
  credentials: true,
  methods: ['GET', 'POST', 'DELETE'],
});
```
- **Current**: Basic CORS enabled
- **Production**: Strict origin whitelist, credentials handling
- **Why**: Prevents unauthorized cross-origin requests

### 2. Database & Persistence

#### **PostgreSQL with TypeORM** (Backend)
```typescript
import { TypeOrmModule } from '@nestjs/typeorm';
```
- **Purpose**: Replace in-memory storage with persistent database
- **Why**: Data survives server restarts, enables user-specific favorites
- **Features**: Transactions, migrations, relationships
- **Alternative**: Prisma (better DX, type safety)

#### **Redis** (Backend)
```typescript
import { CacheModule } from '@nestjs/cache-manager';
```
- **Purpose**: Cache OMDb API responses, session storage
- **Why**: Reduces external API calls, improves response times
- **Use Cases**: Query result caching, rate limiting counters

### 3. Containerization & Orchestration

#### **Docker** (Both)
```dockerfile
# Multi-stage builds for optimized images
FROM node:18-alpine AS builder
# ... build steps
FROM node:18-alpine AS production
```
- **Purpose**: Consistent environments across dev/staging/prod
- **Why**: Eliminates "works on my machine" issues
- **Files Needed**: `Dockerfile`, `.dockerignore`

#### **Docker Compose** (Development)
```yaml
version: '3.8'
services:
  backend:
    # ...
  frontend:
    # ...
  postgres:
    # ...
  redis:
    # ...
```
- **Purpose**: Local multi-container setup
- **Why**: Mirrors production architecture locally

#### **Kubernetes** or **AWS ECS** (Production)
- **Purpose**: Container orchestration, auto-scaling, self-healing
- **Why**: High availability, load distribution
- **Features**: Rolling updates, health checks, secret management
- **Alternative**: AWS ECS Fargate (serverless containers)

### 4. CI/CD Pipeline

#### **GitHub Actions** (Recommended)
```yaml
name: CI/CD Pipeline
on: [push, pull_request]
jobs:
  test:
    # Run tests
  build:
    # Build Docker images
  deploy:
    # Deploy to staging/production
```
- **Purpose**: Automated testing, building, and deployment
- **Stages**:
  1. Lint code (ESLint)
  2. Run unit tests (Jest)
  3. Run E2E tests (Playwright)
  4. Build Docker images
  5. Security scanning (Snyk, Trivy)
  6. Deploy to staging
  7. Deploy to production (manual approval)
- **Alternatives**: Jenkins, GitLab CI, CircleCI

### 5. Monitoring & Logging

#### **Sentry** (Both)
```typescript
import * as Sentry from '@sentry/nextjs';
Sentry.init({ dsn: process.env.SENTRY_DSN });
```
- **Purpose**: Real-time error tracking and alerting
- **Why**: Catch production errors before users report them
- **Features**: Stack traces, user context, performance monitoring

#### **Winston or Pino** (Backend)
```typescript
import { WinstonModule } from 'nest-winston';
```
- **Purpose**: Structured logging for debugging
- **Why**: Centralized logs, searchable, with context
- **Configuration**: Different log levels per environment

#### **Prometheus + Grafana** (Metrics)
```typescript
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
```
- **Purpose**: Application metrics (request rate, latency, errors)
- **Why**: Identify performance bottlenecks, set up alerts
- **Metrics**: Response time, memory usage, active connections

#### **AWS CloudWatch** or **Datadog** (Alternative)
- **Purpose**: All-in-one monitoring, logs, and metrics
- **Why**: Integrated with AWS services
- **Features**: Custom dashboards, alerts, log insights

### 6. Testing Frameworks

#### **Jest** (Both) - Already Set Up
```typescript
// Unit tests
describe('MoviesService', () => {
  it('should add favorite', () => { /* ... */ });
});
```
- **Current**: Basic setup exists
- **Add**: Comprehensive test coverage (>80%)

#### **Playwright** or **Cypress** (E2E)
```typescript
test('should search and add favorite', async ({ page }) => {
  await page.goto('/');
  await page.fill('input', 'inception');
  await page.click('button:has-text("Add to Favorites")');
});
```
- **Purpose**: End-to-end testing of user workflows
- **Why**: Catches integration issues before deployment

#### **Supertest** (Backend Integration Tests)
```typescript
import * as request from 'supertest';
it('GET /movies/search', () => {
  return request(app.getHttpServer())
    .get('/movies/search?q=test')
    .expect(200);
});
```
- **Purpose**: API endpoint testing
- **Why**: Ensures API contracts are maintained

### 7. Security Scanning

#### **Snyk** or **Dependabot**
```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
```
- **Purpose**: Scan dependencies for vulnerabilities
- **Why**: Automatic alerts for security issues in packages

#### **Trivy** or **Grype** (Container Scanning)
```bash
trivy image my-app:latest
```
- **Purpose**: Scan Docker images for vulnerabilities
- **Why**: Ensures base images and dependencies are secure

#### **OWASP ZAP** or **Burp Suite**
- **Purpose**: Dynamic security testing (penetration testing)
- **Why**: Finds runtime vulnerabilities (OWASP Top 10)

### 8. SSL/TLS & HTTPS

#### **Let's Encrypt** with **Certbot**
```bash
certbot --nginx -d yourdomain.com
```
- **Purpose**: Free SSL certificates
- **Why**: HTTPS is mandatory for production (security, SEO)
- **Alternative**: AWS Certificate Manager (ACM)

#### **NGINX** or **Traefik** (Reverse Proxy)
```nginx
server {
  listen 443 ssl http2;
  ssl_certificate /path/to/cert.pem;
  ssl_certificate_key /path/to/key.pem;
  location / {
    proxy_pass http://backend:3000;
  }
}
```
- **Purpose**: SSL termination, load balancing, rate limiting
- **Why**: Better performance, security, and flexibility

### 9. Environment & Secrets Management

#### **AWS Secrets Manager** or **HashiCorp Vault**
```typescript
const apiKey = await secretsManager.getSecretValue('OMDB_API_KEY');
```
- **Purpose**: Secure storage of API keys, database credentials
- **Why**: Never hardcode secrets or commit to Git
- **Current Issue**: `.env` files are not secure for production

#### **dotenv-vault** or **AWS Parameter Store**
- **Purpose**: Encrypted environment variables
- **Why**: Safe secret distribution across teams

### 10. CDN & Static Asset Delivery

#### **Cloudflare** or **AWS CloudFront**
- **Purpose**: Cache static assets, DDoS protection
- **Why**: Faster load times, reduced server load
- **Features**: Image optimization, edge caching, WAF

### 11. Database Backups & Disaster Recovery

#### **AWS RDS Automated Backups** or **pg_dump**
```bash
pg_dump -U user -h host dbname > backup.sql
```
- **Purpose**: Regular database backups
- **Why**: Recover from data loss or corruption
- **Strategy**: Daily backups, point-in-time recovery

### 12. API Gateway (Optional)

#### **AWS API Gateway** or **Kong**
- **Purpose**: Centralized API management
- **Features**: Rate limiting, caching, authentication, monitoring
- **Why**: Single entry point for all API requests

### Production Architecture Example

```
                    ┌─────────────┐
                    │  Cloudflare │ (CDN, DDoS Protection)
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │   NGINX     │ (SSL, Load Balancer)
                    └──────┬──────┘
                           │
         ┌─────────────────┴─────────────────┐
         │                                   │
    ┌────▼────┐                        ┌────▼────┐
    │ Next.js │                        │ NestJS  │
    │ (SSG)   │                        │ Backend │
    └─────────┘                        └────┬────┘
                                            │
                               ┌────────────┼────────────┐
                               │            │            │
                          ┌────▼───┐   ┌───▼────┐  ┌───▼────┐
                          │PostgreSQL│ │ Redis  │  │ Sentry │
                          └─────────┘   └────────┘  └────────┘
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

### Estimated Costs (AWS Example)

**Minimal Setup (~$20-50/month):**
- AWS EC2 t3.small (2 instances): $15-20
- AWS RDS PostgreSQL t3.micro: $15
- Cloudflare Free Tier: $0
- Sentry Developer Tier: $0
- Total: ~$30-35/month

**Production-Ready (~$100-200/month):**
- AWS ECS Fargate: $40-60
- AWS RDS (with backups): $30-50
- Redis ElastiCache: $15-20
- CloudFront: $10-20
- AWS ALB: $20-25
- Sentry Team: $26
- Total: ~$140-200/month

## Future Enhancements

1. **Backend**
   - Add database persistence (PostgreSQL/MongoDB)
   - Implement user authentication with JWT
   - Add rate limiting with Redis
   - API versioning (v1, v2)
   - Advanced search filters (genre, year range)
   - Pagination for large result sets
   - Movie details endpoint with caching

2. **Frontend**
   - Search debouncing (reduce API calls)
   - Pagination for search results
   - Optimistic UI updates (instant feedback)
   - Error boundaries for graceful error handling
   - Dark/light mode toggle with persistence
   - Movie detail modal with ratings and cast
   - PWA support (offline functionality)
   - Image lazy loading and optimization

3. **DevOps**
   - Docker containerization with multi-stage builds
   - CI/CD pipeline (GitHub Actions)
   - Monitoring and logging (Sentry, Winston)
   - E2E tests (Playwright)
   - Load testing (k6, Artillery)
   - Infrastructure as Code (Terraform)

## Troubleshooting

### Backend won't start
- Verify `.env` file exists with valid `OMDB_API_KEY`
- Check port 3000 is not in use: `lsof -i :3000`
- Run `npm install` to ensure dependencies are installed

### Frontend can't connect to backend
- Ensure backend is running on `http://localhost:3000`
- Verify `.env.local` has correct `NEXT_PUBLIC_API_BASE_URL`
- Check browser console for CORS errors

### Search returns no results
- Verify your OMDb API key is valid
- Check OMDb API daily limit (1000 requests for free tier)
- Look at backend logs for API errors

## License

This project is unlicensed and free to use for educational purposes.

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Make your changes following the existing code style
4. Add tests if applicable
5. Commit your changes: `git commit -m "Add your feature"`
6. Push to your fork: `git push origin feature/your-feature-name`
7. Submit a pull request

## Additional Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [TanStack Query Documentation](https://tanstack.com/query/latest)
- [OMDb API Documentation](https://www.omdbapi.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
