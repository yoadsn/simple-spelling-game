# Agent Guidelines for Spelling Game

## Specs
- Game Design doc @specs/game_design.md
- System Architecture doc @spec/system_architecture.md

## Commands
- **Build**: `pnpm build` (TypeScript + Vite)
- **Lint**: `pnpm lint` (ESLint with TypeScript rules)
- **Test**: `pnpm test` (Vitest)
- **Test single file**: `pnpm test -- GameEngine.test.ts`
- **Dev server**: `pnpm dev` (Vite on port 8173)

## Code Style
- **Language**: TypeScript with strict mode enabled
- **Framework**: React 19 with JSX (react-jsx transform)
- **Imports**: Absolute paths from `src/`, use `import type` for type imports
- **Naming**: PascalCase for components/interfaces/types, camelCase for variables/functions
- **Types**: Strict typing required, define interfaces for all data structures
- **Error handling**: Use try/catch, log errors with `console.error`
- **Architecture**: Clean architecture (adapters/core/ui), Zustand for state management
- **Testing**: Vitest with describe/it/expect, mock with `vi`
- **Styling**: Tailwind CSS with clsx for conditional classes
- **Formatting**: ESLint auto-fixes, no semicolons, single quotes