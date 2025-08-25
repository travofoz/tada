# TADA

**AI-Powered Project Management for Self-Hosting Teams**

TADA is a complete project lifecycle management platform designed for technical teams who want to self-host their project management infrastructure. Built with Next.js 15, it combines intelligent AI project planning with comprehensive task management, time tracking, and team collaboration tools.

## ✨ Core Features

### 🧠 AI Project Planner
- **Intelligent Project Breakdown**: Describe any project and get instant task decomposition, timeline estimates, and complexity analysis
- **Interactive Planning**: Edit AI responses, regenerate specific elements, and refine project scope iteratively
- **SWOT Analysis**: Automated strengths, weaknesses, opportunities, and threats assessment for projects
- **Smart Estimations**: Three-point estimates (best/likely/worst case) with confidence levels

### 🤖 AI Assistant
- **Native Integration**: AI assistant operates as a first-class user with full platform access
- **Tool Usage**: Can create tasks, update projects, analyze data, and perform actions through the same APIs
- **Contextual Help**: Persistent conversations tied to specific projects and tasks
- **Adaptive Responses**: Learns from project context and team patterns

### 📋 Unified Task Management  
- **Everything is a Task**: Projects, milestones, and todos all use the same flexible task system
- **Infinite Hierarchy**: Nested tasks with unlimited depth for complex project structures
- **Multiple Views**: Board (Kanban), list, timeline, and tree views
- **Smart Dependencies**: Task relationships with blocking, relating, and duplication types

### ⏱️ Time & Resource Tracking
- **Built-in Time Tracking**: Start/stop timers with task association
- **Billing Integration**: Hourly rates and automated invoice preparation
- **Resource Analytics**: Team workload balancing and capacity planning
- **Activity Feeds**: Comprehensive audit trails and progress tracking

### 👥 Team Collaboration
- **Real-time Updates**: Live collaboration with WebSocket connections
- **Comment Threading**: Discussions on any task with reply support
- **File Attachments**: Document management with task association
- **Team Workspaces**: Multi-project organization with role-based access

## 🏗️ Architecture

### Database Design
- **Multi-tenant SQLite**: Separate databases per user/organization for data isolation
- **Unified Schema**: Single table design where projects are tasks with `is_project = TRUE`
- **Performance Optimized**: Strategic indexing and query optimization for fast responses
- **Audit Logging**: Complete change history with rollback capabilities

### Technology Stack
- **Frontend**: Next.js 15 with React 19, Tailwind CSS, shadcn/ui components
- **Backend**: Next.js API routes with SQLite (better-sqlite3)
- **Authentication**: NextAuth.js with credential-based auth
- **Real-time**: WebSocket integration for live updates
- **AI Integration**: External AI service integration with fallback handling

### Key Components
```
├── app/                    # Next.js 15 app router
│   ├── api/               # API routes (tasks, projects, AI, etc.)
│   ├── dashboard/         # Main application interface  
│   ├── projects/          # Project management pages
│   └── auth/              # Authentication flows
├── components/            # React components
│   ├── tasks/            # Task management UI
│   ├── projects/         # Project dashboards
│   ├── ai/               # AI integration components
│   └── ui/               # Base UI components (shadcn/ui)
├── lib/                   # Core business logic
│   ├── database/         # Database layer and connections
│   ├── auth.js           # Authentication configuration
│   └── utils.js          # Shared utilities
└── scripts/               # Database schemas and migrations
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone and install dependencies**
```bash
git clone <repository-url>
cd tada
npm install
```

2. **Set up environment variables**
```bash
cp .env.example .env.local
# Edit .env.local with your configuration
```

3. **Initialize the database**
```bash
npm run setup
```

4. **Start development server**
```bash
npm run dev
```

5. **Open your browser**
```
http://localhost:3700
```

### First Steps
1. Register your admin account at `/auth/register`
2. Try the AI Project Planner on the homepage
3. Create your first project from an AI estimation
4. Explore the dashboard and task management features

## 📊 Database Schema

The unified task architecture means everything flows through a single `tasks` table:

```sql
-- Core entity: tasks (projects are tasks with is_project = TRUE)
tasks
├── Basic fields: title, description, status, priority
├── Hierarchy: parent_id for nested structure  
├── Project fields: slug, color, methodology (when is_project = TRUE)
├── Time: estimated_hours, actual_hours, due_date
└── Metadata: settings, metadata (JSON), tags

-- Supporting tables:
├── task_dependencies     # Task relationships
├── comments             # Threaded discussions
├── time_sessions        # Time tracking
├── files               # Attachments
├── ai_conversations    # AI assistant sessions
└── audit_log          # Change history
```

## 🔧 Configuration

### Environment Variables
```bash
# Authentication
NEXTAUTH_SECRET=your-secret-key
NEXTAUTH_URL=http://localhost:3700

# AI Integration (optional)
AI_API_URL=your-ai-service-url
AI_API_KEY=your-ai-api-key

# Database (auto-configured)
DATABASE_PATH=./databases
```

### Customization
- **Themes**: 35+ built-in themes via Tailwind CSS variables
- **Workflows**: Configurable task statuses and transitions  
- **AI Settings**: Adjustable creativity levels and response formats
- **Team Settings**: Role permissions and workspace configuration

## 🛠️ Development

### Key Scripts
```bash
npm run dev          # Development server with hot reload
npm run build        # Production build
npm run start        # Production server
npm run lint         # ESLint checking
npm run lint:fix     # Auto-fix linting issues
```

### API Structure
- **REST APIs**: `/api/tasks`, `/api/projects`, `/api/time`, etc.
- **AI Endpoints**: `/api/ai/estimate-task`, `/api/ai-conversations`
- **Real-time**: WebSocket connections for live updates
- **Health Check**: `/api/health` for monitoring

### Database Operations
All database operations use parameterized queries through the `tadaDb` interface:
```javascript
// User database operations
const userDb = tadaDb.user(userId);
const tasks = userDb.select('tasks', { where: { status: 'pending' } });

// System operations  
const users = tadaDb.system.select('users', { where: { active: true } });
```

## 🔐 Security

- **SQL Injection Protection**: Parameterized queries only, no string concatenation
- **Authentication**: Session-based auth with secure cookie handling
- **Data Isolation**: Per-user/organization database separation
- **Input Validation**: Comprehensive validation on all inputs
- **CORS Configuration**: Properly configured cross-origin policies

## 📈 Scalability

### Current Limits
- **SQLite**: Excellent for teams up to ~200 users
- **File Storage**: Local filesystem (easily extensible to cloud)
- **Concurrent Users**: Handles dozens of simultaneous users per instance

### Future Scaling
- **PostgreSQL**: Migration path planned for larger deployments
- **Microservices**: AI and storage services already externalized
- **Horizontal Scaling**: Database architecture supports sharding

## 🤝 Contributing

This is an active development project. Key areas for contribution:

1. **AI Integration**: Enhance the project planner and assistant capabilities
2. **Mobile Experience**: PWA improvements and mobile-specific features
3. **Integrations**: External tool connections (GitHub, Slack, etc.)
4. **Performance**: Query optimization and caching strategies
5. **Documentation**: User guides and API documentation

## 📝 License

[Add your license information here]

## 🆘 Support

- **Issues**: GitHub Issues for bug reports and feature requests
- **Discussions**: GitHub Discussions for questions and ideas
- **Documentation**: `/docs` folder (coming soon)

---

**Built for teams who want control over their project management data and infrastructure.**