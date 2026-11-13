# 🏠 Home Server Setup Guide

## 🎯 Why Home Server is the Best Solution

**Residential IP = No Blocking!** Zillow and other sites rarely block residential IPs because:
- They look like real users browsing from home
- No cloud provider patterns that trigger anti-bot measures
- Natural request patterns that mimic human behavior
- Your MacBook becomes a reliable, always-on data source

## 🚀 Quick Setup (5 minutes)

### 1. Run the Setup Script
```bash
cd /Users/rustinpartow/price_per_sqft/property_search
chmod +x home_server_setup.sh
./home_server_setup.sh
```

### 2. Update Environment Variables
Edit `.env.production`:
```bash
# Change these values
SECRET_KEY=your-actual-secret-key-here
OPENAI_API_KEY=your-actual-openai-key-here
```

### 3. Start the Service
```bash
./start_service.sh
```

### 4. Test It
```bash
curl http://localhost:5000/health
```

## 🔧 How It Works

### **Service Architecture**
```
Your MacBook (Home Server)
├── Flask App (Port 5000)
├── Zillow Scraper (Residential IP)
├── Semantic AI (OpenAI)
├── Persistent Process (Auto-restart)
└── Logs & Monitoring
```

### **Data Flow**
1. **User Request** → Your home server
2. **Zillow Scrape** → Using residential IP (no blocking)
3. **AI Analysis** → Semantic scoring with GPT
4. **Results** → Ranked properties with explanations

## 📱 Remote Access Options

### **Option 1: Port Forwarding (Recommended)**
1. **Router Setup**: Forward port 5000 to your MacBook
2. **Dynamic DNS**: Use a service like No-IP for changing IP addresses
3. **Access URL**: `http://your-dynamic-dns.com:5000`

### **Option 2: VPN Access**
1. **Set up VPN** on your router or MacBook
2. **Connect from anywhere** to your home network
3. **Access locally**: `http://192.168.1.XXX:5000`

### **Option 3: Cloudflare Tunnel (Advanced)**
1. **Install cloudflared** on your MacBook
2. **Create tunnel** to localhost:5000
3. **Public URL**: `https://your-app.cloudflare.com`

## 🛠️ Management Commands

### **Start/Stop Service**
```bash
./start_service.sh    # Start the service
./stop_service.sh     # Stop the service
./service_status.sh   # Check if running
./monitor_service.sh  # Live monitoring
```

### **View Logs**
```bash
# Real-time logs
tail -f logs/service.log

# Error logs
tail -f logs/service_error.log

# Search logs
grep "search" logs/service.log
```

### **Restart Service**
```bash
./stop_service.sh
sleep 2
./start_service.sh
```

## 🔒 Security & Reliability

### **Firewall Setup**
```bash
# Allow incoming connections on port 5000
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --add /usr/bin/python3
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --unblock /usr/bin/python3
```

### **Auto-Restart on Failure**
- Service automatically restarts if it crashes
- Logs all errors for debugging
- Health check endpoint for monitoring

### **Rate Limiting**
- Built-in API rate limiting (60 requests/minute)
- Zillow rate limiting (20 requests/minute)
- Cooldown periods to avoid detection

## 📊 Monitoring & Maintenance

### **Health Checks**
```bash
# Check service health
curl http://localhost:5000/health

# Check if port is listening
lsof -i :5000

# Check process status
ps aux | grep "python app.py"
```

### **Performance Monitoring**
```bash
# Monitor resource usage
top -pid $(cat service.pid)

# Check disk space
df -h

# Check memory usage
vm_stat
```

### **Log Rotation**
- Logs automatically rotate when they get large
- Old logs are compressed and archived
- Configurable log size limits

## 🚨 Troubleshooting

### **Service Won't Start**
```bash
# Check Python environment
source venv/bin/activate
python -c "import flask; print('Flask OK')"

# Check port availability
lsof -i :5000

# Check permissions
ls -la start_service.sh
```

### **Service Crashes**
```bash
# Check error logs
tail -20 logs/service_error.log

# Check system resources
top -l 1 | head -10

# Restart service
./stop_service.sh && ./start_service.sh
```

### **Can't Access Remotely**
```bash
# Check firewall
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate

# Check router port forwarding
# (This varies by router - check your router's admin panel)

# Test local access first
curl http://localhost:5000/health
```

## 🔄 Updates & Maintenance

### **Update the Service**
```bash
# Stop service
./stop_service.sh

# Pull latest code
git pull origin main

# Restart service
./start_service.sh
```

### **Backup Configuration**
```bash
# Backup config files
cp config_home_server.json config_backup.json
cp .env.production .env.backup

# Backup logs
tar -czf logs_backup_$(date +%Y%m%d).tar.gz logs/
```

### **System Updates**
```bash
# Update macOS (when convenient)
softwareupdate -i -a

# Update Python packages
source venv/bin/activate
pip install --upgrade -r requirements.txt
```

## 💰 Cost Comparison

| Solution | Monthly Cost | Reliability | Setup Time |
|----------|--------------|-------------|------------|
| **Home Server** | $0 | ⭐⭐⭐⭐⭐ | 5 minutes |
| MLS Access | $150-400 | ⭐⭐⭐⭐⭐ | 2-4 weeks |
| Cloud Hosting | $20-100 | ⭐⭐ | 1 hour |
| Datafiniti | $50-200 | ⭐⭐⭐ | 30 minutes |

## 🎉 Benefits of Home Server

✅ **No IP blocking** - Residential IPs are trusted  
✅ **Always available** - 24/7 uptime  
✅ **Zero monthly cost** - Just your existing internet  
✅ **Full control** - Customize everything  
✅ **Reliable** - No cloud provider issues  
✅ **Fast** - Local processing, no network latency  
✅ **Private** - Your data stays on your network  

## 🚀 Next Steps

1. **Run the setup script** - `./home_server_setup.sh`
2. **Configure environment** - Edit `.env.production`
3. **Start the service** - `./start_service.sh`
4. **Test locally** - `curl http://localhost:5000/health`
5. **Set up remote access** - Choose your preferred method
6. **Monitor and maintain** - Use the provided scripts

---

**🎯 Your MacBook is now a professional-grade real estate data server that will never get blocked!**
