#!/bin/bash
# service_status.sh - Check service status

cd "$(dirname "$0")"

if [ -f service.pid ]; then
    PID=$(cat service.pid)
    if kill -0 $PID 2>/dev/null; then
        echo "✅ Service is RUNNING (PID: $PID)"
        echo "🌐 URL: http://localhost:9000"
        echo "🔍 Health: http://localhost:9000/health"
        
        # Check if port is listening
        if lsof -i :9000 >/dev/null 2>&1; then
            echo "📡 Port 9000 is LISTENING"
        else
            echo "⚠️  Port 9000 is NOT listening"
        fi
    else
        echo "❌ Service is NOT running (stale PID file)"
        rm -f service.pid
    fi
else
    echo "❌ Service is NOT running (no PID file)"
fi
