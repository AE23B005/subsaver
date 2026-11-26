# SubSaver

A simple subscription manager. It spots subscriptions you may not need anymore, shows what they cost you, and helps you track cancelling them.

## Features
- Add any subscription with its name, price and billing cycle
- Weekly Sunday check-in to record real usage
- The Graveyard: subscriptions unused for two weeks in a row, with their yearly cost
- Spending overview, upcoming charges and estimated cost per use
- Penny, a guided tour for first-time users
- Installable on phones, works offline, no login

## Project structure
```
index.html      Page structure
css/style.css   Styles
js/app.js       App logic
manifest.json   App name and icons for installing
sw.js           Offline support
icons/          App icons
```

## Run locally
Open `index.html` in a browser. Install and offline mode need an https host such as Netlify.

## Data
All data is stored in the browser on the user's device. Nothing is sent to a server.
