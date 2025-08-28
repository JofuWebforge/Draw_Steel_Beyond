# Draw Steel Beyond

Digital compendium and character builder for MCDM's Draw Steel RPG.

## AI-Accelerated Development Timeline

This project leverages AI tools for rapid development:
- **Timeline**: 6 weeks (vs 16 weeks manual)
- **AI Tools**: Claude Code, Cursor, MCPs, GitHub Copilot
- **Team**: 1-2 developers with AI assistance

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.8+ (for data migration)
- Supabase account

### Setup
1. Clone/download this project structure
2. Install dependencies: `npm install`
3. Copy environment file: `cp .env.example .env.local`
4. Configure your Supabase credentials in `.env.local`
5. Run database migration: `npm run db:migrate`
6. Start development server: `npm run dev`

### AI-Generated Components

Most components in this project will be AI-generated using:
- **Cursor**: UI components and styling
- **Claude Code**: Business logic and calculations
- **MCPs**: Database operations and API calls

### Human Validation Points

Critical areas requiring human validation:
- Character calculation accuracy (Task 15)
- Game rule interpretation (Task 11-16)
- Security implementation (Task 26)
- User experience design (All UI tasks)

## Development Phases

### Phase 1: Foundation (Week 1)
- Database setup and data migration
- Project configuration and TypeScript setup

### Phase 2: Digital Compendium (Week 2)  
- Search functionality and content display
- Navigation and cross-reference system

### Phase 3: Character Builder (Weeks 3-4)
- 10-step character creation wizard
- Calculation engine and validation system

### Phase 4: Campaign Management (Week 5)
- Multi-user functionality for Directors
- Character linking and sharing system

### Phase 5: Testing & Launch (Week 6)
- Comprehensive testing and security audit
- Production deployment and beta testing

## License

MIT License - Built for the Draw Steel community