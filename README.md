# SubSaver

**A simple subscription manager.** SubSaver spots the subscriptions you may not need anymore, shows what they cost you, and helps you keep track of cancelling them.

**Live app:** https://subsaver-app.netlify.app

![SubSaver home screen](docs/screenshots/1-home.png)

## Why

Small monthly charges hide big yearly bills. ₹149 here and ₹299 there feels like nothing, but together they can add up to thousands of rupees a year on things nobody uses. Most tracker apps ask for your bank account or email just to show a list. SubSaver needs neither.

## What makes it different

- **Real usage, not guesses.** A short weekly check-in records how much you actually use each subscription.
- **A clear rule.** Not used for two weeks in a row? It is flagged automatically.
- **Cost you can see.** Flagged subscriptions go to the Graveyard, where each tombstone shows its yearly cost.
- **Private by design.** No bank linking, no email access, no login. Data stays on your device.

## How to use

### 1. Add your subscriptions
Tap **+ Add** and type any subscription, its price and how often you are billed. Tap an example to fill it in faster.

![Adding a subscription](docs/screenshots/3-add.png)

### 2. Check in every Sunday
Each Sunday, SubSaver shows one flashcard per subscription and asks how many times you used it that week: **Not at all**, **Once** or **2 or more**. It takes about 30 seconds. Missed Sunday? The check-in stays open until Saturday.

![Weekly check-in flashcard](docs/screenshots/4-checkin.png)

New subscriptions join the check-in after a full week of tracking, so the data stays fair.

### 3. Watch the Graveyard
A subscription not used in two check-ins in a row moves to the Graveyard. Already know you stopped using something? Tap **Not using it** to send it there straight away, or **Still using it** to bring it back.

![Your subscription list](docs/screenshots/2-subscriptions.png)

### 4. See where the money goes
The Spending tab shows upcoming charges, cost by category, and what your wasted money could buy instead. Cards show an estimated cost per use, based on your check-in answers.

![Spending overview](docs/screenshots/5-spending.png)

### 5. Cancel and save
Cancelled one for real? Tap **I cancelled it**. The Cancelled tab adds up how much you save each year and explains how to cancel on Android, iPhone, UPI autopay and cards.

### Meet Penny
First time here? Penny the ghost walks you through every part of the app using example data. Tap **Guide** any time to see the tour again. Your own list always starts empty.

![Penny's guide](docs/screenshots/6-guide.png)

### Works on phones
Open the live link on your phone and tap **Install** to add SubSaver to your home screen. It opens like an app and works offline.

<img src="docs/screenshots/7-phone.png" alt="SubSaver on a phone" width="300">

## Your data

Everything is saved in your browser on your own device. Nothing is sent to a server. SubSaver asks the browser to keep its data, but browsers do not guarantee this everywhere, so the **Backup** section lets you copy your list and restore it on any device.

## Project structure

```
index.html            Page structure
css/style.css         Styles
js/app.js             App logic
manifest.json         App name and icons for installing
sw.js                 Offline support
icons/                App icons
docs/screenshots/     Images used in this README
```

## Run locally

Download the project and open `index.html` in a browser. Installing and offline mode need an https host such as Netlify.

To test weekly check-ins without waiting for Sundays, open the app with `?test` at the end of the link. A **Skip 1 week** button appears.

## What's next

- Optional account sync to back up data across devices
- Release on the Google Play Store
