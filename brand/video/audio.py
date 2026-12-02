"""Synthesize a forge sound bed for the 20 s video with ffmpeg only (no samples, no licensed music)."""
import subprocess
import sys

SR = 48000
END = 20.0

ANVIL = ("0.50*exp(-4*t)*sin(2*PI*523.3*t)+0.38*exp(-5*t)*sin(2*PI*1046.5*t+0.3)+0.30*exp(-6.5*t)*sin(2*PI*1569*t+0.7)"
         "+0.22*exp(-8*t)*sin(2*PI*2357*t+1.1)+0.16*exp(-11*t)*sin(2*PI*3297*t+0.4)+0.12*exp(-14*t)*sin(2*PI*4431*t)")
THUMP = "0.95*exp(-12*t)*sin(2*PI*(52+50*exp(-18*t))*t)"
TICK = "0.22*exp(-38*t)*sin(2*PI*2200*t)+0.14*exp(-48*t)*sin(2*PI*3300*t)+0.40*exp(-20*t)*sin(2*PI*(90+40*exp(-30*t))*t)"
CHORD = "(0.10*sin(2*PI*110*t)+0.07*sin(2*PI*164.81*t)+0.06*sin(2*PI*220*t)+0.03*sin(2*PI*329.63*t))*(1-exp(-1.6*t))*exp(-0.35*t)"
DRONE = "0.085*sin(2*PI*55*t)+0.045*sin(2*PI*82.41*t)+0.03*sin(2*PI*110*t)*(0.6+0.4*sin(2*PI*0.2*t))"

events = []  # (label, source filter, delay seconds, gain)


def ev(src, at, gain=1.0):
    events.append((src, at, gain))


# bed
ev(f"aevalsrc=exprs='{DRONE}':s={SR}:d={END}", 0.0, 1.0)
ev(f"anoisesrc=c=brown:a=0.10:d={END}:r={SR},lowpass=f=380", 0.0, 1.0)
# riser into the strike
ev(f"anoisesrc=c=pink:a=0.30:d=0.62:r={SR},bandpass=f=900:w=1.2,afade=t=in:d=0.6:curve=exp", 2.78, 0.9)
# the strike
ev(f"aevalsrc=exprs='{ANVIL}':s={SR}:d=2.6", 3.40, 1.0)
ev(f"aevalsrc=exprs='{THUMP}':s={SR}:d=0.8", 3.40, 1.0)
ev(f"anoisesrc=c=white:a=0.55:d=0.14:r={SR},highpass=f=1800,afade=t=out:d=0.14:curve=exp", 3.40, 1.0)
# plates
for t0 in (6.55, 7.75, 8.95, 10.15):
    ev(f"aevalsrc=exprs='{TICK}':s={SR}:d=0.5", t0, 0.9)
# summary chord
ev(f"aevalsrc=exprs='{CHORD}':s={SR}:d=2.4", 11.38, 1.0)
# card whoosh
ev(f"anoisesrc=c=pink:a=0.22:d=0.55:r={SR},bandpass=f=1400:w=1.5,afade=t=in:d=0.3,afade=t=out:st=0.3:d=0.25", 12.30, 0.8)
# rows
ev(f"aevalsrc=exprs='0.18*exp(-30*t)*sin(2*PI*1760*t)+0.10*exp(-30*t)*sin(2*PI*2637*t)':s={SR}:d=0.4", 12.78, 1.0)
ev(f"aevalsrc=exprs='0.18*exp(-30*t)*sin(2*PI*880*t)+0.10*exp(-30*t)*sin(2*PI*1318*t)':s={SR}:d=0.4", 13.48, 1.0)
# stamp slam
ev(f"aevalsrc=exprs='{THUMP}':s={SR}:d=0.8", 13.98, 1.1)
ev(f"anoisesrc=c=white:a=0.45:d=0.12:r={SR},highpass=f=1200,afade=t=out:d=0.12:curve=exp", 13.98, 0.9)
ev(f"aevalsrc=exprs='{ANVIL}':s={SR}:d=2.0", 13.98, 0.45)
# finale
ev(f"aevalsrc=exprs='{CHORD}':s={SR}:d=4.5", 15.50, 1.3)
ev(f"aevalsrc=exprs='{ANVIL}':s={SR}:d=3.0", 16.52, 0.55)


def build(out):
    parts, labels = [], []
    for i, (src, at, gain) in enumerate(events):
        ms = int(round(at * 1000))
        parts.append(f"{src},aformat=sample_rates={SR}:channel_layouts=mono,volume={gain},adelay={ms}:all=1,apad=whole_dur={END}[e{i}]")
        labels.append(f"[e{i}]")
    mix = "".join(labels) + f"amix=inputs={len(labels)}:normalize=0:duration=longest,atrim=0:{END},"
    mix += f"afade=t=in:d=0.4,afade=t=out:st={END-0.8}:d=0.8,highpass=f=28,alimiter=limit=0.85:level=false,"
    mix += "pan=stereo|c0=c0|c1=c0,aecho=0.8:0.6:38|57:0.18|0.14[out]"
    fc = ";".join(parts + [mix])
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-filter_complex", fc, "-map", "[out]",
           "-ar", str(SR), "-c:a", "pcm_s16le", out]
    subprocess.run(cmd, check=True)


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "audio.wav")
    print("audio ok")
