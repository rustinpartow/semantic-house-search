#!/bin/bash
# monitor_service.sh - Monitor service health

cd "$(dirname "$0")"

while true; do
    clear
    echo "📊 Property Search Service Monitor"
    echo "=================================="
    date
    echo ""
    
    # Check service status
    ./service_status.sh
    
    echo ""
    echo "📝 Recent logs (last 10 lines):"
    echo "--------------------------------"
    if [ -f logs/service.log ]; then
        tail -10 logs/service.log
    else
        echo "No log file found"
    fi
    
    echo ""
    echo "⏰ Refreshing in 30 seconds... (Ctrl+C to exit)"
    sleep 30
done
