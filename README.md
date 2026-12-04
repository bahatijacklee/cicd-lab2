# CI/CD Lab Starter

A small Express, TypeScript, React, and Vite app for learning CI/CD with GitHub Actions. The project includes a responsive documentation website, an API health endpoint, automated tests, and a production build served by Express.

The documentation site covers GitHub Actions fundamentals, CI/CD concepts, advanced workflows, guided learning paths, and hands-on labs. Educational content and curriculum data are kept separate from the shared layout and reusable learning components.

## Requirements

- Node.js 24 and npm
- Git
- GitHub and Render accounts for the deployment sections

## Get started

Clone the starter into a new folder:

```bash
git clone https://github.com/bradtraversy/cicd-lab-starter.git cicd-lab
cd cicd-lab
npm ci
```

Start the development API and documentation site together:

```bash
npm run dev
```

Open [localhost:5173](http://localhost:5173). The Vite development server proxies `/api` requests to Express on port 3000. The [health endpoint](http://localhost:3000/api/health) returns HTTP 200 with:

```json
{"status":"ok"}
```

The [greeting endpoint](http://localhost:3000/api/greeting) returns HTTP 200 with:

```json
{"message":"Hello, world!"}
```

Stop the server with Ctrl+C.

## Scripts

- `npm run dev`: start Express and Vite with automatic restarts.
- `npm run dev:server`: start only the Express API.
- `npm run dev:frontend`: start only the Vite documentation site.
- `npm run typecheck`: check backend and frontend TypeScript without generating output.
- `npm test`: run backend endpoint tests and Vitest/React Testing Library tests.
- `npm run test:backend`: run the existing Express endpoint tests.
- `npm run test:frontend`: run the documentation site tests.
- `npm run build`: compile the backend and bundle the frontend into `dist/client`.
- `npm start`: run the compiled Express app, including the built documentation site.
- `npm run verify`: run all type-checks, tests, and the production build.

## Learning curriculum and frontend structure

- `src/client/App.tsx`: accessible layout, routing, sidebar, search, TOC, theme, and page navigation.
- `src/client/content.ts`: 23 curriculum articles, section navigation, and lesson knowledge-check data.
- `src/client/learningPaths.ts`: Beginner, Intermediate, and Advanced lesson sequences.
- `src/client/labs.ts`: five guided labs with objectives, step-by-step exercises, verification, troubleshooting, and concealed solutions.
- `src/client/MarkdownContent.tsx`: Markdown/GFM rendering, heading anchors, syntax-styled fenced blocks, and block-only copy controls.
- `src/client/EducationalComponents.tsx` and `LearningInteractions.tsx`: shared callouts, checklists, quizzes, accessible solution disclosure, and locally persisted lesson completion.
- `src/client/styles.css`: light-green-and-white documentation design system, article styles, and responsive learning layouts.
- `test/frontend/`: navigation and user-journey, content-integrity, Markdown, code-copy, knowledge-check, and completion tests.

Routes include `/docs/:slug`, `/learning-paths`, `/learning-paths/:slug`, `/labs`, and `/labs/:slug`. Lesson completion is stored in this browser only; it is not synchronized to an account or backend.

Set `VITE_GITHUB_URL` to override the repository link shown in the top navigation.

## Start your own repository

From inside your newly cloned `cicd-lab` folder, remove the starter's Git history and remote connection, then initialize your own repository. This preserves the app files.

These commands use Bash or Zsh. On Windows, use Git Bash.

```bash
rm -rf .git
git init -b main
git add .
git commit -m "feat: add CI/CD lab starter"
```

Create an empty `cicd-lab` repository on GitHub without a README, license, or gitignore. Replace `YOUR_USERNAME` below with your GitHub username:

```bash
git remote add origin https://github.com/YOUR_USERNAME/cicd-lab.git
git push -u origin main
```

Continue with the course to add verification and deployment. Keep `package-lock.json` committed; dependencies, build output, and environment files are excluded by `.gitignore`.

## Configuration

The server uses port `3000` unless `PORT` is set. The home page displays `APP_VERSION`, defaulting to `development`. Neither variable is required to run the starter locally.
