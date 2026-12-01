# Project structure

```
uptime-tracker/
├── .env.example            # Example environment variables (copy to .env)
├── .gitignore              # Files ignored by Git
├── eslint.config.js        # Shared ESLint flat config
├── index.html              # Application entry point
├── package.json            # Dependencies and npm scripts
├── package-lock.json       # Locked dependency versions
├── tsconfig.json           # TypeScript configuration
├── vite.config.ts          # Vite configuration and /api proxy
├── docs/                   # Project documentation
│   ├── BRANCHING_STRATEGY.md
│   └── PROJECT_STRUCTURE.md
├── scripts/                # Demo seed helper for the backend
└── src/                    # Application source code
    ├── main.tsx            # React entry point
    ├── App.tsx             # Main application component
    └── index.css           # Global styles
```

## Key directories

| Path | Purpose |
|------|---------|
| `src/` | All application source code (components, hooks, pages, etc.) |
| `src/features/` | Feature modules with their own pages, components, hooks and services |
| `docs/` | Team documentation (branching, structure, etc.) |

## Conventions

- Keep source code under `src/` only.
- Place reusable components in `src/components/` as the app grows.
- Add new pages under `src/features/<feature>/pages/` and route entries in `src/App.tsx` or a feature router.
- Do not commit `.env`; only `.env.example` is tracked.