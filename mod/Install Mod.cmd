@echo off
rem Installs the mod loader in resources\app. The game only loads resources\app when there is no
rem resources\app.asar, so this renames the game's app.asar (and app.asar.unpacked) to vanilla.asar
rem (and vanilla.asar.unpacked); the mod loader starts the original game from there.
rem Run it again after a Steam update: Steam puts a new app.asar back, which turns the mod off.
cd /d "%~dp0"
if not exist "social_democracy_alternate_history.exe" (
  echo This file must be in the game's folder, next to social_democracy_alternate_history.exe.
  echo In Steam: right-click the game, Manage, Browse local files.
  pause
  exit /b 1
)
if not exist "resources\app\package.json" (
  echo resources\app is missing. Copy the mod's "resources" folder into the game's folder first.
  pause
  exit /b 1
)
if exist "resources\app.asar" (
  if exist "resources\vanilla.asar" del /q "resources\vanilla.asar"
  if exist "resources\vanilla.asar.unpacked" rmdir /s /q "resources\vanilla.asar.unpacked"
  move "resources\app.asar" "resources\vanilla.asar" >nul || goto failed
  if exist "resources\app.asar.unpacked" move "resources\app.asar.unpacked" "resources\vanilla.asar.unpacked" >nul || goto failed
)
if not exist "resources\vanilla.asar" goto failed
echo Mod installed. Start the game from Steam as usual; "Mods" in the top menu lists the loaded mods.
pause
exit /b 0

:failed
echo Install failed. Close the game and try again.
pause
exit /b 1
