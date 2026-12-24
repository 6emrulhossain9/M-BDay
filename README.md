# A Lantern Night for Feng Meng

A static, client-side 3D Lantern Festival birthday gift built with React 19, Three.js, React Three Fiber, procedural GLSL shaders, and Web Audio guzheng music. It makes zero external runtime requests.

## Personalize it (`src/config.ts`)

Open `src/config.ts` and update:

- `fromName`: Change the current signature (`"Your FF Emu"`) to the name you want on the letter.
- `nameZh`: Optional Chinese characters for her name. Leave empty (`""`) to display `"Feng Meng"`.
- `unlockAt`: Optional ISO date with timezone, e.g. `"2026-12-29T00:00:00+08:00"`. Leave `null` to open anytime. Add `?preview=1` to the URL to preview before the unlock date.
- `hasVoiceMessage`: Set to `true` after placing an MP3 file at `public/audio/voice.mp3`.

## Run locally

```bash
npm install
npm run dev
```

Run checks:

```bash
npm test
npm run build
```

The app does not need environment variables or external services. The microphone option requires HTTPS on a deployed site; tap-to-blow remains available when microphone access is unavailable.

## Deploy to Vercel (via a private GitHub repo)

1. Push this folder to a new **private** GitHub repository.
2. In Vercel, click **Add New → Project** and import that repository.
3. Keep the defaults (`npm run build` and output folder `dist`) and click **Deploy**.
4. Open the URL on a phone in Safari or Chrome to verify touch targets, sound, and optional microphone candle blowing.
