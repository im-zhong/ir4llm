# IR4LLM Next.js

Information Retrieval via LLM - TypeScript/Next.js implementation

## Overview

This is a complete migration of the IR4LLM system from Python/Streamlit to TypeScript/Next.js with React UI. The system converts natural language requests into structured execution plans and executes them with full checkpointing and debugging capabilities.

## Features

- **Natural Language Processing**: Convert user requests into structured execution plans using Claude AI
- **Step-by-Step Execution**: Execute plans through 6 operation types (SEARCH, READ, VERIFY, SUMMARIZE, OUTPUT, HALT)
- **Checkpointing**: Save execution state at each step for resumability
- **Real-time Updates**: SSE streaming for live execution monitoring
- **Full Debugging**: Inspect tasks, view plans, check checkpoints, and analyze event logs
- **Shared Database**: Uses the same SQLite database as the Python version for parity

## Tech Stack

- **Runtime**: Node.js with Next.js 16 (App Router)
- **Language**: TypeScript
- **UI**: React with shadcn/ui components and Tailwind CSS
- **Database**: SQLite with Drizzle ORM and better-sqlite3
- **AI**: Anthropic Claude API for plan generation
- **Testing**: Vitest

## Project Structure

```
ir4llm-nextjs/
├── app/                      # Next.js App Router pages
│   ├── api/                 # API routes
│   ├── dashboard/             # Task management page
│   ├── pipeline/              # Pipeline visualization
│   ├── debug/                # Task inspection page
│   └── page.tsx              # Landing page
├── components/
│   ├── ui/                  # shadcn/ui components
│   ├── StatusBadge.tsx
│   ├── TaskCard.tsx
│   ├── CreateTaskForm.tsx
│   └── EventLog.tsx
├── lib/
│   ├── models/              # TypeScript domain models
│   ├── db/                 # Database schema and connection
│   ├── repositories/        # Data access layer
│   ├── validators/          # Plan and runtime validation
│   ├── llm/                # Anthropic API client
│   ├── planner/             # Plan compiler
│   ├── operations/          # Runtime operations
│   ├── engine/              # Execution engine
│   └── services/            # Business logic
├── data/                   # Shared SQLite database (symlink)
└── __tests__/              # Unit tests
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- ANTHROPIC_AUTH_TOKEN environment variable

### Installation

```bash
cd /home/zhangzhong/src/ir4llm-nextjs
npm install
```

### Environment Variables

Create a `.env.local` file:

```env
ANTHROPIC_AUTH_TOKEN=your_api_key_here
ANTHROPIC_BASE_URL=https://api.anthropic.com
```

### Development

```bash
npm run dev
```

Visit http://localhost:3000

### Build

```bash
npm run build
```

### Testing

```bash
npm test              # Run tests
npm run test:ui       # Run tests with UI
```

## API Endpoints

### Tasks

- `POST /api/tasks` - Create a new task
- `GET /api/tasks` - List all tasks
- `GET /api/tasks/[taskId]` - Get task details

### Task Execution

- `POST /api/tasks/[taskId]/run` - Execute a task
- `POST /api/tasks/[taskId]/pause` - Pause a running task
- `POST /api/tasks/[taskId]/resume` - Resume from checkpoint
- `GET /api/tasks/[taskId]/inspect` - Get detailed inspection
- `GET /api/tasks/[taskId]/stream` - SSE stream of events

### Checkpoints & Events

- `GET /api/tasks/[taskId]/checkpoints` - List checkpoints
- `GET /api/tasks/[taskId]/events` - Get event log

## Operations

The system supports 6 operation types:

1. **SEARCH** - Search for information (mocked)
2. **READ** - Read from search results
3. **VERIFY** - Verify minimum source count
4. **SUMMARIZE** - Summarize findings
5. **OUTPUT** - Return final result
6. **HALT** - Stop execution

## Database Schema

The system uses SQLite with the following tables:

- `tasks` - Task definitions
- `task_states` - Task execution states
- `plans` - Execution plans
- `events` - Execution event log
- `checkpoints` - Execution checkpoints
- `contexts` - Execution contexts

The database is shared with the Python version at `/home/zhangzhong/src/ir4llm/data/ir4llm.db`.

## Testing

Run the unit tests:

```bash
npm test
```

All 28 unit tests currently pass, covering:
- Model serialization/deserialization
- Plan validation
- Operation execution
- State management

## Comparison with Python Version

This implementation maintains functional parity with the Python/Streamlit version:

| Feature | Python | TypeScript |
|---------|--------|------------|
| Plan Generation | ✅ Claude API | ✅ Claude API |
| Plan Validation | ✅ Pydantic | ✅ Custom validator |
| Execution Engine | ✅ Async | ✅ Async |
| Checkpointing | ✅ SQLite | ✅ SQLite |
| Real-time Updates | ✅ Streamlit rerun | ✅ SSE |
| UI | ✅ Streamlit | ✅ React + shadcn/ui |
| Database | ✅ SQLite | ✅ SQLite (shared) |

## Future Enhancements

- [ ] Integrate real search API (Tavily, Serper)
- [ ] Add E2E tests with Playwright
- [ ] Implement WebSocket for bidirectional communication
- [ ] Add authentication and authorization
- [ ] Support for multiple users
- [ ] Export execution reports
- [ ] Plan templates for common tasks
