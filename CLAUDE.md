# Claude Code Instructions

## Background Process Management
- **NEVER** create multiple background processes for the same service
- **ALWAYS** check if a service is already running before starting a new one
- **ALWAYS** kill existing processes before starting new ones
- Use `pkill -f "python app.py"` to kill Flask processes before starting new ones
- Use `lsof -i :PORT` to check if a port is in use before starting services
- Only run ONE Flask instance at a time

## Flask Development Server
- Default port: 4000 (to avoid conflicts with common services)
- Before starting: `pkill -f "python app.py" || true`
- Start command: `export SECRET_KEY="dev-secret" && export PORT=4000 && source venv/bin/activate && python app.py`
- Health check: `curl -s http://localhost:4000/health`

## Testing
- Use existing running server for manual testing
- Only start Playwright tests when specifically requested
- Kill existing processes before running tests

## Resource Management
- Clean up background processes when done
- Don't leave multiple Flask instances running
- Use KillShell tool to clean up when switching ports

## Key Commands
```bash
# Check running processes
ps aux | grep "python app.py" | grep -v grep

# Kill all Flask processes
pkill -f "python app.py" || true

# Check port usage
lsof -i :4000

# Start clean Flask instance
export SECRET_KEY="dev-secret" && export PORT=4000 && source venv/bin/activate && python app.py
```