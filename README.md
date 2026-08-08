# SAT Spacing / Swiipo Vocab

Local-first, gamified SAT vocabulary practice.

## Web app

```bash
npm install
npm run extract:pdfs
npm run dev
```

## Mobile app (Expo)

```bash
cd mobile
npm install
npm start
```

Then scan the QR code with **Expo Go** on your phone (same Wi‑Fi), or press `i` for iOS simulator.

The phone app includes:
- Timed intro flash + deselect
- Swipe L/R definitions, swipe down = don’t know
- Cloze + starter nuance/SAT items
- SRS intervals + lesson cooldown
- Local notification when a lesson unlocks again

Progress is stored on-device (AsyncStorage). Cloud sync / paid unlocks come later.
