@echo off
title SPACE SMASH 3D - Launcher
cd /d "%~dp0"
echo Launching SPACE SMASH 3D...
python -c "import http.server, socketserver, webbrowser, threading, time; socketserver.TCPServer.allow_reuse_address=True; httpd=socketserver.TCPServer(('127.0.0.1', 0), http.server.SimpleHTTPRequestHandler); port=httpd.server_address[1]; url=f'http://127.0.0.1:{port}/index.html'; print(f'Game running at: {url}\nClose this window to stop the server.'); threading.Timer(0.6, lambda: webbrowser.open(url)).start(); httpd.serve_forever()"
pause
