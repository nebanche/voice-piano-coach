# Voice Piano Coach

Run with Node 24 and npm.

```sh
npm ci
npm run dev
```

Open the local URL ending in `/voice-piano-coach/`. Choose Microphone or USB / MIDI Keyboard for a short guided introduction, or skip setup. Use Guide to replay it. Open Settings to connect a piano, switch spoken feedback, test sustain or review coach history. Select a lesson from the title menu. Hold the highlighted chord for 180 ms to advance. Octave changes, doubled notes and inversions count. The lesson supplies the intended name for ambiguous chords such as Am7 and C6.

* Play the white keys from middle C with A S D F G H J K. W E T Y U play sharps. Use Space to toggle sustain. With a mouse, turn sustain on to assemble a chord one click at a time, then release the pedal on the change.
* Select USB / MIDI and grant access to use a keyboard. The device menu updates when devices connect or disconnect.
* Select Microphone to listen to a piano. Allow microphone access and use headphones to reduce feedback. The detector estimates pitch classes, so the visualizer maps microphone notes to the middle octave. Room noise, tuning and strong overtones can affect recognition.
* Ask coach listens for a spoken question. Choose Type to enter a question with the keyboard. Voice on/off controls spoken responses. Speech recognition can use a browser-provided remote service. Text and quick commands work without speech support.

MIDI and microphone access require a compatible browser on localhost or HTTPS. The instrument detector processes audio locally.

## Verification and deployment

`npm test` runs Vitest. `npm run build` type-checks the app and outputs the GitHub Pages site in `dist/`. Choose GitHub Actions as the Pages source in repository settings. Pushes to main run tests, build and deploy through `.github/workflows/deploy.yml`.

The mobile guide centers ten white keys around the current voicing. The numbered badges suggest right-hand fingers, from thumb (1) to little finger (5).
