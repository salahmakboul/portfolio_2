# Report

## What I built

Your portfolio is now a fortress that is one great machine. You, as the Regent (an original masked ruler), stand before the gate. The doors open, and scrolling turns a giant wheel that brings five project places, an archive room and a contact view.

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
| All 3D code and models, compressed | under 3 MB | 172 KB |
| Lighthouse, fast view (phone and desktop) | 95+ | 100 in every category |
| Lighthouse, world, desktop performance | 80+ | 97 |
| Lighthouse, world, phone performance | no target | 75 |
| First text on screen | before 3D | about 0.4 s |
| 3D on screen, desktop | | about 1.5 s |
| Frame rate, 1440x900 and 1920x1080 | 60 fps | 60 fps, highest quality |
| Frame rate, phone size with a 4x slower processor | 30 fps | 55 to 60 fps |

These are local tests, without real internet delay.

## What is not perfect

- **No real phone was tested.** The phone numbers come from Chrome on this PC with a slowed processor, but with this PC's graphics chip. Please try it on your own phone.
- With the slowed processor, the first trip to a new place can freeze for up to a quarter of a second.
- Only Chrome was tested. Safari and Firefox were not.
- LinkedIn blocks automatic checks, so please click that link once yourself. Every other link answered.
- On a phone, long panels leave only about a third of the screen for the 3D.
- I wrote the French and the short Arabic question. A native reader should check them.
- The models are simple shapes made in code. That is why it is fast, but they are stylised, not realistic.

## About Doctor Doom

You said I could download Doom or Avengers models. I did not. Those models have no licence for a public site, and recruiters will see this one. Instead I made an original ruler with the same kind of presence: iron mask, green hood and cloak, gold crown. It is in `src/world/regent.ts`.

## What I need from you

1. **Your CV.** Put `CV_Salah_Eddine_Makboul_EN.pdf` and `CV_Salah_Eddine_Makboul_FR.pdf` in `public/cv/`. The download button is hidden until then. I did not copy the CVs I saw on your PC: this repo is public, and a CV can hold your phone number and address.
2. **Check the site address.** The meta tags use `salah-makboul-portfolio.vercel.app`. If that is wrong, change `SITE_URL` in `src/lib/data.ts`.
3. **Merge the branch** `redesign/emerald-world` when you are happy with it. I did not touch `main`.
