@echo off
rem Bugunun Parasiyla Ofisi - masaustu simgesi bunu calistirir.
rem Bilgisayarda kucuk bir yerel sunucu acar (aciksa tekrar acmaz) ve ofisi kendi penceresinde gosterir.
cd /d "%~dp0.."
powershell -NoProfile -WindowStyle Hidden -Command "$c=New-Object Net.Sockets.TcpClient; try{$c.Connect('127.0.0.1',5173);$c.Close()}catch{Start-Process python -ArgumentList '-m','http.server','5173','--bind','127.0.0.1' -WorkingDirectory '%CD%' -WindowStyle Hidden; Start-Sleep -Milliseconds 800}"
start "" msedge --app=http://localhost:5173/app/
