# Report

## What I built

Your portfolio is now a fortress that is one great machine. You, as the Regent (an original masked ruler, sculpted for this site), stand before the gate: black obsidian and gold at night, white porcelain by day. Click him and he speaks. The doors open, and scrolling turns a giant wheel that brings five project places, an archive room and a contact view.

- **Five places to play with:** the vault, the maze, the city, the academy, the desert gate. Buttons, touch, keyboard and clicks on the 3D objects all work.
- **Two themes:** emerald night and white day. The switch changes the light of the whole world.
- **Fast view:** one plain page with everything, always one click away.
- **English and French**, five seals, one hidden secret, optional sound, and Bezel, a scripted guide.

## How to run it

`npm install`, then `npm run dev`. For the real site: `npm run build`, then publish the `dist` folder.

## Speed, measured on this PC (Intel Iris Xe)

| | Target | Result |
|---|---|---|
| JavaScript before 3D, compressed | under 200 KB | 76 KB |
| All 3D code, models and textures, compressed | limit lifted by you | about 3.6 MB |
| Lighthouse, fast view (phone and desktop) | 95+ | 100 in every category |
| Lighthouse, world, desktop performance | 80+ | 88 |
| Lighthouse, world, phone performance | no target | 72 |
| First text on screen | before 3D | 0.3 to 0.4 s |
| 3D on screen, desktop | | 1.3 to 1.7 s |
| Frame rate, 1440x900 and 1920x1080 | 60 fps | 60 fps, highest quality, with a few short dips on first visits |
| Frame rate, phone size with a 4x slower processor | 30 fps | 55 to 60 fps |

These are local tests, without real internet delay.

## What is not perfect

- **No real phone was tested.** The phone numbers come from Chrome on this PC with a slowed processor, but with this PC's graphics chip. Please try it on your own phone.
- With the slowed processor, the first trip to a new place can freeze for up to a quarter of a second.
- Only Chrome was tested. Safari and Firefox were not.
- LinkedIn blocks automatic checks, so please click that link once yourself. Every other link answered.
- On a phone, long panels leave only about a third of the screen for the 3D.
- I wrote the French and the short Arabic question. A native reader should check them.
- The Regent is about 3.3 MB, so on a slow connection he can appear a moment after the gate.
- The Regent's voice is computer-made. I checked that it plays, but I cannot hear it, so please listen once.
- The Regent and the stone are detailed. The rooms are still stylised, not photo-real.

## Why the Regent is not Doctor Doom

Doctor Doom, his mask, his line and film audio belong to other people, and this site and repo are public. So the Regent is a new character with his own face, colours and voice. If you record yourself saying "I am the Regent", that recording can replace `src/world/regent-voice.wav`.

## What I need from you

1. **Your CV.** Put `CV_Salah_Eddine_Makboul_EN.pdf` and `CV_Salah_Eddine_Makboul_FR.pdf` in `public/cv/`. The download button is hidden until then. I did not copy the CVs I saw on your PC: this repo is public, and a CV can hold your phone number and address.
2. **Check the site address.** The meta tags use `salah-makboul-portfolio.vercel.app`. If that is wrong, change `SITE_URL` in `src/lib/data.ts`.
3. **Merge the branch** `redesign/emerald-world` when you are happy with it. I did not touch `main`.
