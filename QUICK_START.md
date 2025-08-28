# Draw Steel Beyond - Quick Start After Restart

## 🚀 Resume Development in 3 Steps

### 1. Get Supabase Personal Access Token
- Visit: https://supabase.com/dashboard/account/tokens
- Create token named "Claude Code MCP"
- Copy token (starts with `sbp_...`)

### 2. Configure MCP Server
```bash
cd "E:\Projects\Draw_Steel"
claude mcp add supabase -s local -e SUPABASE_ACCESS_TOKEN=your_token_here -- npx -y @supabase/mcp-server-supabase@latest --project-ref=clsylvtmyxyffpwjemfm
```
*Replace `your_token_here` with actual token*

### 3. Import Game Data
```bash
cd scripts
venv\Scripts\activate
python migrate_data.py
```

## ✅ What's Already Done
- Project structure created
- 741 packages installed  
- Database schema deployed
- Draw Steel SRD data cloned
- All configuration files ready

## 📍 Your Project Location
`E:\Projects\Draw_Steel`

Ready to continue AI-accelerated development! 🎲