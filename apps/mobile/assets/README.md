# Placeholder

These PNG placeholders should be replaced before submitting to the App
Store / Google Play. The build will fail without them.

Recommended tools:
- `npx expo-asset` to extract default placeholders, or
- https://www.appicon.co/ for batch icon generation

Required files:
- `icon.png` (1024x1024, no alpha)
- `splash.png` (1242x2436, status bar + home indicator safe areas)
- `adaptive-icon.png` (1024x1024, foreground only — the background
  colour comes from `app.json`'s `splash.backgroundColor`)
