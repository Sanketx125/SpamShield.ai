@echo off
title SpamShield Backend Server
echo Starting SpamShield...
cd "%~dp0"
call env\Scripts\activate
python start.py
