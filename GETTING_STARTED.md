# 🚀 **Getting Started - Property Search**

## **⚡ TL;DR - Start in 30 seconds**

```bash
git clone <your-repo-url>
cd property_search
make install-dev
make serve
```

Open `http://localhost:5000` and you're done! 🎉

---

## **📋 What You Need**

✅ **Python 3.9+** (check: `python3 --version`)
✅ **Node.js 16+** (check: `node --version`)
✅ **Git** (check: `git --version`)

Don't have these? No problem:
- **macOS**: `brew install python node`
- **Ubuntu**: `sudo apt install python3 nodejs npm`
- **Windows**: Download from python.org and nodejs.org

---

## **🎯 Quick Start**

### **1. Get the Code**
```bash
git clone <your-repo-url>
cd property_search
```

### **2. Set Up Everything**
```bash
make install-dev
```
This command:
- ✅ Installs all Python dependencies
- ✅ Installs all Node.js dependencies
- ✅ Sets up development environment
- ✅ Configures code quality tools

### **3. Start the App**
```bash
make serve
```
- 🌐 Opens the app at `http://localhost:5000`
- 🔄 Auto-reloads when you make changes
- 📊 Monitoring at `http://localhost:5000/metrics`

---

## **🎮 Try It Out**

Once running, try these searches:
- *"no one living above me, NOT a fixer-upper"*
- *"high ceilings, natural light, modern kitchen"*
- *"quiet neighborhood, outdoor space, parking"*

---

## **🛠️ Development Commands**

```bash
make help                   # 📖 Show all commands
make test                   # 🧪 Run all tests
make lint                   # ✨ Check code quality
make format                 # 🎨 Format code
make security-scan          # 🔒 Security check
make clean                  # 🧹 Clean up files
```

---

## **❓ Having Issues?**

### **Common Problems & Solutions**

**🚨 "Command not found: make"**
```bash
# macOS: Install Xcode command line tools
xcode-select --install

# Ubuntu: Install build tools
sudo apt install build-essential

# Windows: Use individual commands from Makefile
```

**🚨 "Permission denied" errors**
```bash
# Use pip with --user flag
pip3 install --user -r requirements.txt
npm install
python3 app.py
```

**🚨 "Module not found" errors**
```bash
# Make sure you're in the right directory
cd property_search
python3 app.py
```

**🚨 "Port 5000 already in use"**
```bash
# Use a different port
PORT=8000 python3 app.py
```

---

## **📚 What's Next?**

### **For Users**
- ✅ Search for properties using natural language
- ✅ Explore the interactive map
- ✅ Check out the `/metrics` endpoint for app health

### **For Developers**
- ✅ Read the [full README.md](README.md) for detailed docs
- ✅ Check [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md) for architecture details
- ✅ Run `make test` to see all tests pass
- ✅ Open `src/` to explore the modular codebase

### **For DevOps**
- ✅ The app is production-ready with security and monitoring
- ✅ CI/CD pipeline configured in `.github/workflows/`
- ✅ Health check at `/health` and metrics at `/metrics`

---

## **🎉 Success!**

If you can see the Property Search interface at `http://localhost:5000`, you're all set!

The app includes:
- 🔒 **Security** - Rate limiting, input validation, security headers
- ⚡ **Performance** - Caching, monitoring, optimization
- 🧪 **Testing** - Unit tests, E2E tests, code quality checks
- 🚀 **Production Ready** - CI/CD, monitoring, error handling

**Need help?** Check the [full documentation](README.md) or open an issue!