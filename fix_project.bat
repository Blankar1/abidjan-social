@echo off
cd /d "C:\Users\Jordan Kouadio\OneDrive\Desktop\Portfolio\abidjan-social"
echo Nettoyage du cache npm...
call npm cache clean --force

echo Suppression des dossiers...
rmdir /s /q node_modules
del package-lock.json

echo Installation des dépendances...
call npm install

cd android
echo Nettoyage Gradle...
call gradlew clean

cd ..
echo Lancement de l'application...
call npx react-native run-android
pause
