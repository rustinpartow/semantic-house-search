#!/bin/bash
# home_server_setup.sh
# Setup script for running property search service on home server

set -e

echo "🏠 Setting up Property Search Home Server..."

# Check if we're on macOS
if [[ "$OSTYPE" != "darwin"* ]]; then
    echo "❌ This script is designed for macOS"
    exit 1
fi

# Create logs directory
mkdir -p logs
mkdir -p data

# Create launchd service file
cat > ~/Library/LaunchAgents/com.propertysearch.service.plist << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.propertysearch.service</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/bin/python3</string>
        <string>/Users/rustinpartow/price_per_sqft/property_search/app.py</string>
    </array>
    <key>WorkingDirectory</key>
    <string>/Users/rustinpartow/price_per_sqft/property_search</string>
    <key>EnvironmentVariables</key>
    <dict>
        <key>PORT</key>
        <string>5000</string>
        <key>FLASK_ENV</key>
        <string>production</string>
        <key>SECRET_KEY</key>
        <string>your-secret-key-change-this</string>
    </dict>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/Users/rustinpartow/price_per_sqft/property_search/logs/service.log</string>
    <key>StandardErrorPath</key>
    <string>/Users/rustinpartow/price_per_sqft/property_search/logs/service_error.log</string>
</dict>
</plist>
EOF

# Create systemd-style service file (alternative)
cat > property_search.service << 'EOF'
[Unit]
Description=Property Search Service
After=network.target

[Service]
Type=simple
User=rustinpartow
WorkingDirectory=/Users/rustinpartow/price_per_sqft/property_search
Environment=PORT=5000
Environment=FLASK_ENV=production
Environment=SECRET_KEY=your-secret-key-change-this
ExecStart=/usr/bin/python3 app.py
Restart=always
RestartSec=10
StandardOutput=append:/Users/rustinpartow/price_per_sqft/property_search/logs/service.log
StandardError=append:/Users/rustinpartow/price_per_sqft/property_search/logs/service_error.log

[Install]
WantedBy=multi-user.target
EOF

# Create startup script
cat > start_service.sh << 'EOF'
#!/bin/bash
# start_service.sh - Start the property search service

cd "$(dirname "$0")"

echo "🚀 Starting Property Search Service..."

# Activate virtual environment
source venv/bin/activate

# Set environment variables
export PORT=5000
export FLASK_ENV=production
export SECRET_KEY="your-secret-key-change-this"

# Start the service
nohup python app.py > logs/service.log 2>&1 &

# Save PID
echo $! > service.pid
echo "✅ Service started with PID: $(cat service.pid)"
echo "📝 Logs: logs/service.log"
echo "🌐 Service running on: http://localhost:5000"
echo "🔍 Health check: http://localhost:5000/health"
EOF

# Create stop script
cat > stop_service.sh << 'EOF'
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
EOF

# Create status script
cat > service_status.sh << 'EOF'
#!/bin/bash
# service_status.sh - Check service status

cd "$(dirname "$0")"

if [ -f service.pid ]; then
    PID=$(cat service.pid)
    if kill -0 $PID 2>/dev/null; then
        echo "✅ Service is RUNNING (PID: $PID)"
        echo "🌐 URL: http://localhost:5000"
        echo "🔍 Health: http://localhost:5000/health"
        
        # Check if port is listening
        if lsof -i :5000 >/dev/null 2>&1; then
            echo "📡 Port 5000 is LISTENING"
        else
            echo "⚠️  Port 5000 is NOT listening"
        fi
    else
        echo "❌ Service is NOT running (stale PID file)"
        rm -f service.pid
    fi
else
    echo "❌ Service is NOT running (no PID file)"
fi
EOF

# Create monitoring script
cat > monitor_service.sh << 'EOF'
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
EOF

# Make scripts executable
chmod +x start_service.sh stop_service.sh service_status.sh monitor_service.sh

# Create environment file
cat > .env.production << 'EOF'
# Production environment variables
FLASK_ENV=production
PORT=5000
SECRET_KEY=your-secret-key-change-this
OPENAI_API_KEY=your_openai_api_key_here
EOF

echo "✅ Home server setup complete!"
echo ""
echo "🚀 To start the service:"
echo "   ./start_service.sh"
echo ""
echo "🛑 To stop the service:"
echo "   ./stop_service.sh"
echo ""
echo "📊 To check status:"
echo "   ./service_status.sh"
echo ""
echo "👀 To monitor:"
echo "   ./monitor_service.sh"
echo ""
echo "📝 Edit .env.production with your actual API keys"
echo "🔐 Change the SECRET_KEY in all service files"
echo ""
echo "🌐 Service will run on: http://localhost:5000"
echo "🔍 Health endpoint: http://localhost:5000/health"
