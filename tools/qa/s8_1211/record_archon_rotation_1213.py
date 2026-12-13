"""Record a 30 fps H.264 MP4 of the Stage 8 Furious Neural Archon 16-frame rotation pass."""
from pathlib import Path
import subprocess
import imageio_ffmpeg
from harness import Game

out_dir = Path("_shots/archon_live_1212")
out_dir.mkdir(parents=True, exist_ok=True)
out_mp4 = out_dir / "archon_rotation_1213.mp4"

ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
proc = subprocess.Popen(
    [
        ffmpeg, "-y",
        "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", "30", "-i", "-",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "fast",
        "-movflags", "+faststart",
        str(out_mp4),
    ],
    stdin=subprocess.PIPE,
    stderr=subprocess.PIPE,
)

game = Game(8, "furious")
frames = 0
try:
    game.ev("""()=>{v18Enter(B,2,6);v18Fight(B);B._r30.mode='fight';B.enter=false;
      BOFCinematicDirector.cancel();window.N=B._r30.v18;
      player.invuln=0;run.armor=run.shield=0;DBGT.god=true;
      Input.keys.space=true;
      N.attack=B._r30.attack=null;}""")

    # 0.7s lead-in before launching rotationPass
    for _ in range(21):
        game.tick(2, pre="player.x=camLeftX()+viewW()/2;player.y=viewTopY()+viewH()*.78;")
        proc.stdin.write(game.p.screenshot(type="jpeg", quality=92))
        frames += 1

    game.ev("()=>{nb23Start(B,'rotationPass');window.A=N.attack;}")

    # Capture entire 5-crossing attack + recovery at 30 fps (2 game ticks per frame)
    for _ in range(520):
        # Smoothly dodge away from the brain's active row so the video shows clean live action
        game.tick(2, pre="""const cx=camLeftX()+viewW()/2, top=viewTopY(), vh=viewH();
          let gy=top+vh*.78;
          if(N.attack===A && A.t>=A.tell && A.t<A.tell+A.active){
            const idx=A.routes.findLastIndex(r=>A.t>=r.time);
            const rt=A.routes[idx];
            gy=rt&&rt.bottom ? top+vh*.30 : top+vh*.76;
          }
          player.x+=(cx-player.x)*0.12;
          player.y+=(gy-player.y)*0.14;""")
        proc.stdin.write(game.p.screenshot(type="jpeg", quality=92))
        frames += 1
        if game.ev("()=>N.attack!==A"):
            break

    # 1.0s settle after recovery
    for _ in range(30):
        game.tick(2, pre="player.x+=(camLeftX()+viewW()/2-player.x)*0.12;player.y+=(viewTopY()+viewH()*.76-player.y)*0.12;")
        proc.stdin.write(game.p.screenshot(type="jpeg", quality=92))
        frames += 1
finally:
    game.close()
    proc.stdin.close()
    stderr = proc.stderr.read().decode("utf-8", errors="replace")
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg failed ({rc}): {stderr[-800:]}")

print(f"Saved {out_mp4} ({frames} frames, {frames/30:.1f}s, {out_mp4.stat().st_size/1024/1024:.2f} MB)")
