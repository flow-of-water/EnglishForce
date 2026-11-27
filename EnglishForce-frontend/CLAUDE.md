# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start              # dev server (CRA, port 3000)
npm run build          # production build
npm test               # Jest (react-scripts test)
npm run lint           # ESLint check (.js/.jsx)
npm run lint:fix       # ESLint auto-fix
npm run format         # Prettier write (src/**/*.{js,jsx,json,css,md})
npm run format:check   # Prettier check
```

## Architecture

### Request / Auth Flow

All API calls go through `src/Api/axiosInstance.js`. It:

- Reads `REACT_APP_BACKEND_URL` from env and appends `/api` as the base URL.
- Automatically attaches `Authorization: Bearer <token>` from `localStorage` on every request (except cookie-based auth endpoints like `/auth/login`, `/auth/refresh-token`).
- Implements a queued token-refresh strategy on 401 responses — concurrent failed requests are queued and replayed after a single refresh; if refresh fails, the user is logged out and redirected to `/login`.
- Auth state (token, username, role, publicId, email) lives entirely in `localStorage` via keys defined in `src/Constants/local_storage.js`.

### Routing and Layouts

`src/App.js` composes two route groups from `src/Routes/`:

- `userRoutes.js` — public/user routes, all wrapped in `UserLayout` (Header + Chatbot + Footer, MUI Container).
- `adminRoutes.js` — admin routes nested under `<ProtectedRoute>`, which checks `localStorage.userRole === 'admin'` and redirects otherwise. All admin pages use `AdminLayout` (fixed AppBar + collapsible sidebar + Footer).

### i18n and Theming

`src/i18n/config.js` configures i18next with namespaces: `common`, `course`, `exam`, `program`, `user`, `unimportant`. Language is auto-detected from `localStorage` (`i18nextLng` key) then browser, with `en` as fallback.

`src/i18n/AppThemeProvider.js` wraps the app with an MUI `ThemeProvider` that rebuilds the theme whenever `i18n.language` changes, and dynamically injects Google Fonts per language.

### Key Conventions

- Pages live in `src/Pages/user/` or `src/Pages/admin/`, organized by feature (Course, Exam, Program, Blog, Feedback, etc.).
- Reusable components live in `src/Components/user/`, `src/Components/admin/`, or `src/Components/` for shared ones.
- API endpoint strings are defined in `src/Constants/api_endpoints.js`; localStorage keys in `src/Constants/local_storage.js`; both re-exported from `src/Constants/index.js`.
- UI is MUI v6 + Bootstrap 5. Use MUI `sx` prop for one-off styles; avoid mixing Bootstrap layout classes with MUI layout primitives.
- Polymorphic `ReactionButton` component (`src/Components/user/ReactionButton.js`) takes `reactableType` and `reactableId` props and calls `/reactions` endpoints — reuse this for any new likeable entity.

### Environment Variable

```
REACT_APP_BACKEND_URL   # e.g. http://localhost:5000
REACT_APP_STRIPE_PUBLISHABLE_KEY
```
