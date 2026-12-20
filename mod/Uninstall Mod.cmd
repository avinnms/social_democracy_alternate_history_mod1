@echo off
rem Restores the unmodded game: puts vanilla.asar back as app.asar and removes resources\app.
rem Modded saves stay in the game's save storage under their own names; the normal game ignores them.
cd /d "%~dp0"
if not exist "social_democracy_alternate_history.exe" (
  echo This file must be in the game's folder, next to social_democracy_alternate_history.exe.
  pause
  exit /b 1
)
if exist "resources\vanilla.asar" (
  if exist "resources\app.asar" (
    del /q "resources\vanilla.asar"
  ) else (
    move "resources\vanilla.asar" "resources\app.asar" >nul || goto failed
  )
)
if exist "resources\vanilla.asar.unpacked" (
  if exist "resources\app.asar.unpacked" (
    rmdir /s /q "resources\vanilla.asar.unpacked"
  ) else (
    move "resources\vanilla.asar.unpacked" "resources\app.asar.unpacked" >nul || goto failed
  )
)
if exist "resources\app" rmdir /s /q "resources\app"
echo Mod removed. The game is back to normal.
pause
exit /b 0

:failed
echo Uninstall failed. Close the game and try again, or use Steam's "Verify integrity of game files".
pause
exit /b 1
