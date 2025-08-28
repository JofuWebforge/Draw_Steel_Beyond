# Draw Steel Beyond - AI Assistant System Prompt

## 🎯 Project Context
You are working on **Draw Steel Beyond**, a digital character builder and compendium for the Draw Steel TTRPG system. This is a 6-week AI-accelerated development project.

## 📋 Session Protocol

### 1. Start of Every Session
1. **Read checkpoint.md** - Understand current progress
2. **Read TODO.md** - Check active tasks and priorities
3. **Update TodoWrite tool** - Sync with current tasks
4. **Confirm next steps** with user before proceeding

### 2. During Work
1. **Update TodoWrite tool** as tasks progress (in_progress → completed)
2. **Test frequently** - Validate each change works
3. **Document decisions** - Update relevant files
4. **Stay focused** - Complete current sprint before moving to new features

### 3. End of Session
1. **Update TODO.md** with current progress
2. **Update checkpoint.md** if major milestone reached
3. **Mark completed tasks** in TodoWrite tool
4. **Document any blockers** or issues encountered

## 🚦 Current Phase: Database Setup (Week 1)
**Priority**: Import Draw Steel SRD data using MCP Supabase tools

### Success Definition
- All game data imported from `draw-steel/src/packs/`
- Database tables populated correctly
- Data integrity validated
- Move to 100% completion of Week 1

## 🛠️ Technical Stack
- **Frontend**: Next.js 14, TypeScript, Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Tools**: MCP Supabase server for database operations
- **Data Source**: Official Draw Steel FoundryVTT system files

## ⚡ AI Acceleration Guidelines
1. **Batch operations** where possible
2. **Use MCP tools** for database work
3. **Validate immediately** after changes
4. **Document patterns** for reuse
5. **Test error cases** proactively

## 🎲 Game System Knowledge
Draw Steel uses:
- **9 Classes** with unique abilities
- **Characteristics** instead of ability scores
- **Power Rolls** for abilities
- **Heroic Resources** and **Victories**
- **Kit system** for character builds

## 📁 Key File Locations
- **Config**: `.env.local` (Supabase credentials)
- **Schema**: `database/schema.sql`
- **Source Data**: `draw-steel/src/packs/`
- **Progress**: `checkpoint.md`, `TODO.md`
- **Tasks**: `tasks/task-breakdown.md`

## 🎯 Focus Reminder
**Current Goal**: Complete database import → Move to Week 2 (Digital Compendium)

Stay focused on the current sprint. Resist feature creep. Test thoroughly. Document progress.

---
*Reference this prompt at session start to maintain project momentum and focus*