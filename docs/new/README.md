# TADA - Multi-Database Architecture Documentation

This directory contains the comprehensive documentation for TADA's new multi-database architecture. These documents serve as the source of truth for the system design and implementation.

## Documentation Structure

- **`architecture.md`** - Core system architecture and database design
- **`database-schemas.md`** - Complete schema documentation for all databases
- **`configuration-system.md`** - Configurable enum system and settings
- **`methodologies.md`** - Project methodology support (kanban, scrum, waterfall)
- **`hierarchical-tasks.md`** - Task hierarchy replacing the old todos/lists model
- **`webhooks.md`** - Comprehensive webhook system design
- **`notifications.md`** - Multi-level notification system
- **`support-system.md`** - Built-in support ticket system
- **`time-tracking.md`** - Time tracking and analytics
- **`api-reference.md`** - API endpoints and @tool documentation
- **`migration-guide.md`** - Migration from old architecture

## Quick Start

1. Bootstrap system: `node scripts/bootstrap.js`
2. Start development: `npm run dev`
3. Access demo accounts (see bootstrap script for credentials)

## Key Features

- **Multi-Database Architecture**: Separate databases for system, teams, users, and organizations
- **Hierarchical Tasks**: No more todos/lists - everything is hierarchical tasks
- **Configurable Enums**: Status values, priorities, and categories are configurable
- **Comprehensive Webhooks**: Full incoming/outgoing webhook system with logging
- **Real-time Collaboration**: WebSocket-based live updates
- **Built-in Support**: Integrated support ticket system for admins
- **Time Tracking**: Detailed time tracking with analytics
- **Project Methodologies**: Native support for kanban, waterfall, and custom workflows