@echo off
rem ---------------------------------------------------------------------------
rem  La Pierre des Mots - banc de revue du parent.
rem  Montre tout ce qui n est pas valide (tableau des retours) aux formats de la
rem  tablette, avec un profil par stade de Gobi, et enregistre bon / pas bon.
rem  Le jeu de l enfant (demarrer.bat, port 8080) n est pas touche.
rem  ASCII pur, comme demarrer.bat. Le detail est dans scripts\revue\lancer.mjs.
rem ---------------------------------------------------------------------------
setlocal
cd /d "%~dp0"
node scripts\revue\lancer.mjs %*
pause
