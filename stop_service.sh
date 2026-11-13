#!/bin/bash
# stop_service.sh - Stop the property search service

cd "$(dirname "$0")"

if [ -f service.pid ]; then
    PID=$(cat service.pid)
    echo "🛑 Stopping service with PID: $PID"
    
    if kill -0 $PID 2>/dev/null; then
        kill $PID
        echo "✅ Service stopped"
    else
        echo "⚠️  Service not running"
    fi
    
    rm -f service.pid
else
    echo "⚠️  No service PID file found"
fi
