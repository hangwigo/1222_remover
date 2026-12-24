@echo off
setlocal
"%~dp0.venv\python.exe" -I "%~dp0separate.py" %*
