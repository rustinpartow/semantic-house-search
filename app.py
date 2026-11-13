#!/usr/bin/env python3
"""app.py
Flask web application for Semantic House Search - Legacy entry point
"""

import os
import sys

# Add src to Python path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

from src.app import main

if __name__ == '__main__':
    main()