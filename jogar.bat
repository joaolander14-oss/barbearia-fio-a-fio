@echo off
cd /d "%~dp0"
start "" http://localhost:8690
python -m http.server 8690
