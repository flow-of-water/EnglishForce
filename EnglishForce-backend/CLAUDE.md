# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start               # production
npm run dev             # nodemon watch mode
npm run lint             # ESLint check
npm run lint:fix         # ESLint auto-fix
npm run format           # Prettier write
npm run format:check     # Prettier check

# Tests (Jest, run under --experimental-vm-modules for native ESM support)
npm test                                                             # full suite
npm run test:watch
npm run test:coverage                                                # coverage report for services/controllers/utils
npm test -- tests/unit/services/feedback/feedback.service.test.js    # single file
npm test -- -t "createFeedback"                                      # by test name

# Sequelize
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npx sequelize-cli db:seed:undo:all
```

## Architecture

### Structure

Express app with domain-driven layering:

- `src/routes/` → thin route definitions, map HTTP verbs to controllers
- `src/controllers/` → request/response handling, delegates to services
- `src/services/` → business logic (course, exam, program, feedback, etc.)
- `src/sequelize/models/` → Sequelize ORM models for PostgreSQL
- `src/sequelize/migrations/` — schema migrations
- `src/sequelize/seeders/` — seed data
- `src/middleware/` → JWT auth (`verifyToken`), role guards, rate limiting
- `src/utils/` → JWT helpers, bcrypt hashing, Redis cache, nodemailer
- `src/config/` → Cloudinary, Redis, Swagger setup
- `src/docs/` → Swagger YAML/JS documentation
- `src/constants/` → shared enums and constants
- `src/*/_polymorphic/` → cross-cutting features attached to multiple domain models via a `reactable_type`/`reactable_id` pattern (e.g. `Reaction` on courses, comments, and blogs), mirrored across `controllers/_polymorphic/`, `routes/_polymorphic/`, and `services/_polymorphic/`
- Entry: `server.js` → `src/app.js`

API docs served at `/api-docs` (Swagger UI).

The package is ESM (`"type": "module"` in `package.json`); Sequelize migration files use the `.cjs` extension since sequelize-cli requires CommonJS.

### Key Domain Models

User, Course, CourseSection, Lesson, Exercise, ExerciseAnswer, Exam, ExamPart, Question, Answer, ExamAttempt, UserCourse, UserProgress, Program, Unit, Blog, BlogCategory, Feedback, FeedbackReply, Reaction, OTPCode, Interaction.

### Auth Flow

- JWT-based auth with access + refresh tokens
- OTP codes for email verification and email updates
- OAuth via Passport.js (Google, Facebook)
- Role-based access: `admin` vs `user`

### Testing

- `tests/unit/` mirrors `src/` structure (e.g. `tests/unit/services/feedback/feedback.service.test.js`)
- Because the project is ESM, Sequelize models can't be mocked with `jest.mock()`. Instead, declare mock functions first, register them via `jest.unstable_mockModule('../../../../src/sequelize/models/index.js', () => ({ default: { ModelName: { findAll: mockFn, ... } } }))`, then load the module under test with a dynamic `await import(...)` _after_ the mock registration — static top-level imports run before mocks are applied and will use the real module.

### External Services

- **PostgreSQL** — primary database (Sequelize ORM)
- **Redis** — caching layer
- **Cloudinary** — media/image storage
- **Stripe** — payment processing
- **Nodemailer/SMTP** — transactional email

## Environment Setup

Copy `.env.example` to `.env`. Required variables:

- `DB_*` — PostgreSQL connection
- `JWT_ACCESS_TOKEN_SECRET` (refresh tokens are opaque DB-stored strings, so there is no refresh secret)
- `STRIPE_SECRET_KEY`
- `GOOGLE_CLIENT_ID/SECRET`, `FACEBOOK_APP_ID/SECRET`
- `CLOUDINARY_*`
- `REDIS_URL`
- `SMTP_*`
