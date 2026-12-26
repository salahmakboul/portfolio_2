# Salah Eddine Makboul, portfolio

A small 3D world where each project is a place you can play with, and a fast page with everything for people in a hurry.

```
npm install
npm run dev       # http://localhost:3000
npm run build     # writes dist/: four finished pages
npm run preview
npm run lint
```

- Content: `src/lib/data.ts` (facts) and `src/lib/ui.ts` (interface words and sample data), in English and French.
- CV: put `CV_Salah_Eddine_Makboul_EN.pdf` and `_FR.pdf` in `public/cv/`, then build. The button appears by itself.
- 3D: `src/world/`. One file per place.
- Design, decisions, credits, report: `docs/`.
