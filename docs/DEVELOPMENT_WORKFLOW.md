# Draw Steel Beyond - Development Workflow

## Quick Start Checklist

### Prerequisites Verified ✅
- [x] Node.js 18+ installed
- [x] Python 3.8+ installed
- [x] npm dependencies installed
- [x] Python virtual environment created
- [x] TypeScript compilation passing
- [x] Next.js dev server working
- [x] Production build successful

### Next Steps Required (Using Supabase MCP)
- [ ] Get Supabase personal access token
- [ ] Configure Supabase MCP server
- [ ] Create Supabase project via MCP
- [ ] Deploy database schema via MCP
- [ ] Configure environment variables
- [ ] Test database connection
- [ ] Import game data (optional)

## Environment Setup

### 1. Supabase MCP Configuration
1. **Get Personal Access Token**:
   - Go to https://supabase.com/dashboard/account/tokens
   - Create a new personal access token
   - Copy the token

2. **Configure MCP Server**:
   ```bash
   # Add the Supabase MCP server with your token
   claude mcp add supabase -s local -e SUPABASE_ACCESS_TOKEN=your_token_here -- npx -y @supabase/mcp-server-supabase@latest
   ```
   
   Or edit the `.mcp.json` file and add your token:
   ```json
   {
     "mcpServers": {
       "supabase": {
         "command": "npx",
         "args": ["-y", "@supabase/mcp-server-supabase@latest"],
         "env": {
           "SUPABASE_ACCESS_TOKEN": "your_token_here"
         }
       }
     }
   }
   ```

3. **Create Supabase Project via MCP**:
   - The project can be created directly through Claude Code using MCP commands
   - No need to manually visit the Supabase dashboard

4. **Configure Environment Variables**:
   ```bash
   cp .env.example .env.local
   ```
   Fill in credentials after project creation via MCP.

### 2. Database Schema Deployment
Deploy the schema via MCP (much easier!):
- Claude Code will handle schema deployment automatically through MCP
- No need to manually copy/paste SQL into dashboard
- Schema from `database/schema.sql` can be deployed directly

### 3. Data Migration (Optional)
If you have FoundryVTT Draw Steel data to import:
```bash
# Windows
cd scripts
venv\Scripts\activate
python migrate_data.py

# Validate the import
python validate_data.py
```

## Development Commands

### Core Development
```bash
# Start development server
npm run dev

# Type checking
npm run type-check

# Build for production
npm run build

# Start production server
npm start

# Linting
npm run lint
```

### Database Operations
```bash
# Run data migration
npm run db:migrate

# Validate data integrity
npm run db:validate
```

### Testing
```bash
# Run unit tests
npm test

# Run tests in watch mode
npm run test:watch

# Run end-to-end tests
npm run test:e2e
```

## Project Structure

```
E:\Projects\Draw_Steel\
├── src/
│   ├── app/                    # Next.js app router pages
│   │   ├── globals.css         # Global styles
│   │   ├── layout.tsx          # Root layout
│   │   ├── page.tsx            # Home page
│   │   ├── compendium/         # Digital compendium pages
│   │   ├── character-builder/  # Character creation pages
│   │   └── campaigns/          # Campaign management pages
│   ├── components/             # Reusable React components
│   │   ├── ui/                 # Base UI components
│   │   ├── compendium/         # Compendium-specific components
│   │   ├── character/          # Character-related components
│   │   └── navigation/         # Navigation components
│   ├── lib/                    # Utility libraries
│   │   ├── supabase.ts         # Database client
│   │   └── utils.ts            # Helper functions
│   ├── hooks/                  # Custom React hooks
│   └── types/                  # TypeScript type definitions
├── database/
│   └── schema.sql              # PostgreSQL database schema
├── scripts/                    # Python migration scripts
│   ├── venv/                   # Python virtual environment
│   ├── requirements.txt        # Python dependencies
│   ├── migrate_data.py         # Data migration script
│   └── validate_data.py        # Data validation script
├── tasks/
│   └── task-breakdown.md       # Development task breakdown
└── docs/                       # Documentation
```

## Development Workflow

### Phase 1: Foundation Setup ✅
- [x] Project structure created
- [x] Dependencies installed
- [x] TypeScript configured
- [x] Basic Next.js app working
- [x] Database schema ready
- [x] Python migration tools ready

### Phase 2: Database & Environment (Next)
- [ ] Supabase project created
- [ ] Environment variables configured
- [ ] Database schema deployed
- [ ] Database connection tested

### Phase 3: Core Development
- [ ] TypeScript types refined
- [ ] Basic components created
- [ ] Navigation implemented
- [ ] Compendium search functionality
- [ ] Character builder wizard
- [ ] Campaign management

### Phase 4: Testing & Deployment
- [ ] Unit tests written
- [ ] E2E tests implemented
- [ ] Performance optimization
- [ ] Security audit
- [ ] Production deployment

## AI-Accelerated Development Strategy

### Tools Integration
- **Claude Code**: Business logic, calculations, API integrations
- **Cursor**: UI components, styling, responsive design
- **GitHub Copilot**: Code completion, test generation
- **MCPs**: Database operations, external API calls

### Human Validation Points
1. **Character Calculations**: Verify game rule accuracy
2. **Database Schema**: Ensure data integrity
3. **Security Implementation**: Review authentication/authorization
4. **User Experience**: Test usability and accessibility
5. **Performance**: Monitor load times and responsiveness

## Troubleshooting

### Common Issues

**Build Errors**
```bash
# Clear Next.js cache
rm -rf .next
npm run build
```

**TypeScript Errors**
```bash
# Check for type errors
npm run type-check

# Restart TypeScript server in VS Code
Ctrl+Shift+P → "TypeScript: Restart TS Server"
```

**Database Connection Issues**
```bash
# Test connection manually in Supabase dashboard
# Verify environment variables are loaded
# Check database URL format
```

**Python Migration Issues**
```bash
# Windows
cd scripts
venv\Scripts\activate
pip install -r requirements.txt

# Verify DATABASE_URL is set
python -c "import os; print(os.getenv('DATABASE_URL'))"
```

## Code Quality Standards

### TypeScript
- Strict mode enabled
- All functions must have return types
- No `any` types without justification
- Props interfaces for all components

### React
- Functional components with hooks
- TypeScript props interfaces
- Error boundaries for user-facing features
- Accessibility attributes (ARIA)

### Database
- All queries use parameterized statements
- Foreign key constraints enforced
- Proper indexing for search queries
- Row-level security enabled

### Security
- Environment variables for secrets
- Input validation on all forms
- XSS prevention in dynamic content
- CSRF protection enabled

## Next Steps

1. **Create Supabase Account**: Visit [supabase.com](https://supabase.com)
2. **Configure Environment**: Set up `.env.local` with your credentials
3. **Deploy Database Schema**: Run the SQL schema in Supabase
4. **Test Basic Functionality**: Ensure database connection works
5. **Begin Feature Development**: Start with digital compendium

The foundation is solid and ready for rapid AI-accelerated development! 🚀