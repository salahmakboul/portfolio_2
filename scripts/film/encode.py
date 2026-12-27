# Turns the rendered throne room frames into the site's films. Usage: python encode.py <frames folder> <night|day> <public/film>
import os, shutil, subprocess, sys, tempfile
import imageio_ffmpeg
src, mode, dst = sys.argv[1:4]; ff = imageio_ffmpeg.get_ffmpeg_exe()
WALK, LOOP = 264, 192
def film(frames, rate, first, count, name, crf):
    with tempfile.TemporaryDirectory() as d:
        for k, i in enumerate(frames): shutil.copy(f'{src}/{mode}/{i:03d}.png', f'{d}/{k:03d}.png')
        vf = f"minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,trim=start_frame={first}:end_frame={first + count},setpts=PTS-STARTPTS,format=yuv420p"
        subprocess.run([ff, '-y', '-loglevel', 'error', '-framerate', str(rate), '-i', f'{d}/%03d.png', '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-movflags', '+faststart', '-an', f'{dst}/{name}.mp4'], check=True)
def still(i, name): subprocess.run([ff, '-y', '-loglevel', 'error', '-i', f'{src}/{mode}/{i:03d}.png', '-q:v', '4', f'{dst}/{name}.jpg'], check=True)
loop = list(range(WALK, WALK + LOOP, 6))
# Frames from the other side of the seam let the interpolation cross it cleanly.
film(loop[-3:] + loop + loop[:3], 4, 18, LOOP, f'throne-{mode}', 24)
film([*range(0, WALK + 1, 2), WALK, WALK], 12, 0, WALK, f'throne-{mode}-walk', 24)
still(WALK, f'throne-{mode}'); still(0, f'throne-{mode}-hall')
os.path.getsize(f'{dst}/throne-{mode}.mp4')
