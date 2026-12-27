# Decisions

- The world is made in code. The Regent is sculpted in Blender and stored as plain numbers (3.3 MB), so it needs no loader library. Salah lifted the 3 MB limit for the design.
- Removed GSAP, Lenis, Framer Motion, Tailwind and all `components/ui`. Native scroll plus small springs do the job, and nothing steals the scroll.
- Four real pages (`/`, `/fr/`, `/fast/`, `/fast/fr/`) written as HTML at build time, so text shows before any script and search engines read both languages.
- Fast view opens automatically for reduced motion, no WebGL 2, data saver, 2 GB of memory or less, or 2 CPU cores or less. Without a graphics chip the page keeps its text and controls and says the 3D could not start.
- Quality only steps down, never up, so the picture does not flicker between two looks.
- Reflections are calculated in the shader. Baking them blocked the page for more than half a second.
- A model kept on one computer (`public/local/ruler.glb`, ignored by git) can stand in for the Regent there. The published site always shows the Regent.
- The Regent is an original character with its own mask, colours and line, not a version of a film character.
- Sound stays off until the visitor clicks the Regent or the sound button. Browsers block it before that anyway.
- The Regent replaces the idea of using a known character's 3D model. Such models have no licence for a public site.
- No CV was copied into the repo: `public/cv` was empty, and old CVs may hold a phone number and address. The button appears on its own once the files exist.
- The questions, answers and documents in Madina, the MockHeist numbers, the academy rooms and the Sahariano conversation are invented samples, and are labelled as such.
- Old project claims that nobody can check ("Live project", "feels instant") were left out.
- Seals are kept in the browser only. No analytics, no cookies, no network calls after loading.
- Site address in the meta tags: `salah-makboul-portfolio.vercel.app`, taken from the GitHub repo settings.
