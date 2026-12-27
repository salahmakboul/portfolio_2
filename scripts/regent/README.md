# How the Regent was made

Not needed to run the site. `regent.py` runs in Blender 4.5 and writes `regent.bin`; `voice.py` makes the spoken line with Piper.

- Set `OUT` to a folder that holds these scripts, `base.blend` (the realistic male body from Blender's Human Base Meshes, moved to its own file) and `tex/` (the Poly Haven textures named in `lib.py`).
- Run `blender -b --python regent.py -- night`, then copy `regent.bin` to `src/world/`.
