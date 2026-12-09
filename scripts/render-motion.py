"""Offline, deterministic procedural cinematic loops from AI-generated photography.
Not model-generated video. No network or inference required.
"""
import hashlib
import json
import math
import subprocess
import tempfile
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
FPS = 24
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def read_json(path):
    return json.loads((ROOT / path).read_text())
def run(args):
    subprocess.run(args, check=True)
def probe(path):
    data = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)]))
    stream = next(s for s in data["streams"] if s["codec_type"] == "video")
    assert len(data["streams"]) == 1
    return stream, float(data["format"]["duration"])
def sprite_blend(frame, sprite, x, y, opacity):
    h,w = sprite.shape[:2]
    x0,y0 = max(0,x),max(0,y)
    x1,y1 = min(frame.shape[1],x+w),min(frame.shape[0],y+h)
    if x1<=x0 or y1<=y0:
        return
    s = sprite[y0-y:y1-y,x0-x:x1-x]
    alpha = (s[:,:,3:4].astype(np.float32)/255)*opacity
    dest = frame[y0:y1,x0:x1]
    dest[:] = np.rint(dest*(1-alpha)+s[:,:,:3]*alpha).astype(np.uint8)
def main():
    cv2.setNumThreads(2)
    photos = read_json("media/generated/manifest.json")
    depths = read_json("media/generated/depth.json")
    spec = read_json("media/scene-spec.json")
    effects = read_json("media/generated/effects.json")
    sprites = {k:cv2.imread(str(ROOT/"public"/v["src"].lstrip("/")),cv2.IMREAD_UNCHANGED) for k,v in effects.items() if k!="wind-rg"}
    wind = cv2.imread(str(ROOT/"public"/effects["wind-rg"]["src"].lstrip("/")), cv2.IMREAD_UNCHANGED)
    assert all(s is not None and s.shape[2]==4 for s in sprites.values())
    assert wind is not None and wind.shape[2]==4
    result={}
    configs = {s["id"]:s for s in spec["scenes"]}
    for scene,entry in photos.items():
        for variant in ("desktop","mobile","rtl"):
            if variant not in entry: continue
            id = scene+"-"+variant
            source=entry[variant]
            source_path=ROOT/"public"/source["src"].lstrip("/")
            depth_path=ROOT/"public"/depths[id]["src"].lstrip("/")
            assert sha(source_path)==depths[id]["sourceSha256"]
            assert sha(depth_path)==depths[id]["sha256"]
            original=cv2.imread(str(source_path), cv2.IMREAD_COLOR)
            assert original is not None
            w=min(640 if variant=="mobile" else 960,source["width"])
            w=w//2*2
            h=max(2,2*((w*source["height"]+source["width"])//(2*source["width"])))
            base=cv2.resize(original,(w,h),interpolation=cv2.INTER_AREA)
            depth=cv2.imread(str(depth_path), cv2.IMREAD_GRAYSCALE)
            assert depth is not None
            depth=cv2.GaussianBlur(cv2.resize(depth,(w,h)).astype(np.float32)/255,(0,0),max(1,w/320))
            yy,xx=np.mgrid[:h,:w].astype(np.float32)
            u,v=xx/max(1,w-1),yy/max(1,h-1)
            near=.25+.75*depth
            phase_bias=np.sin(2*np.pi*v+1.1*u)
            # Image-space displacements remain small to avoid revealing hidden surfaces.
            direction=-1 if variant=="rtl" else 1
            seconds=configs[scene]["duration"]
            rng=np.random.default_rng(921+sum(ord(c) for c in id))
            particle_kind={"hero":"crumb","story":"flour","pastry":"sugar"}.get(scene)
            count={"hero":12,"story":28,"pastry":24}.get(scene,0)
            particles=[]
            for _ in range(count):
                x=rng.uniform(.22,.80)
                if scene=="hero":
                    x=rng.uniform(.57,.93) if variant!="mobile" else rng.uniform(.23,.78)
                    if variant=="rtl":x=1-x
                y=rng.uniform(.12,.62)
                size=int(rng.integers(4,11) if scene=="hero" else rng.integers(3,8))
                sprite=cv2.resize(sprites[particle_kind],(size,size),interpolation=cv2.INTER_AREA)
                particles.append((x,y,float(rng.uniform(0,1)),float(rng.uniform(.20,.60)),sprite))
            out=ROOT/"public/media/motion"/scene
            out.mkdir(parents=True,exist_ok=True)
            with tempfile.TemporaryDirectory() as tmp:
                mezz=Path(tmp)/"loop.mp4"
                encoder=subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","bgr24","-s",f"{w}x{h}","-r",str(FPS),"-i","-","-an","-c:v","libx264","-preset","veryfast","-crf","17","-threads","2","-pix_fmt","yuv420p","-movflags","+faststart",str(mezz)],stdin=subprocess.PIPE)
                try:
                    for i in range(seconds*FPS):
                        t=i/(seconds*FPS)
                        phase=2*math.pi*t
                        s,c=math.sin(phase),math.cos(phase)
                        zoom=1.025+.012*(1-c)/2
                        dx=direction*(.005*w)*s*near
                        dy=(.004*h)*math.sin(phase+.6)*near
                        if scene=="hero":
                            dx+=.006*w*(1-depth)**2*np.sin(phase+2*np.pi*v)
                        elif scene=="ingredients":
                            # Periodic wind field translated by one tile per loop.
                            mx=((u+t)*wind.shape[1])%wind.shape[1]
                            my=(v*wind.shape[0])%wind.shape[0]
                            field=cv2.remap(wind,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
                            dx+=.009*w*depth*(field[:,:,2].astype(np.float32)/127.5-1)
                            dy+=.003*h*depth*(field[:,:,1].astype(np.float32)/127.5-1)
                        elif scene=="story":
                            dx*=.6
                            dy*=.6
                        elif scene=="pastry":
                            dx+=.003*w*(1-depth)*phase_bias*s
                        elif scene=="bakery":
                            zoom=1.03+.02*(1-c)/2
                        elif scene=="finale":
                            zoom=1.025+.025*(1-c)/2
                        mapx=((xx-(w-1)/2)/zoom+(w-1)/2+dx).astype(np.float32)
                        mapy=((yy-(h-1)/2)/zoom+(h-1)/2+dy).astype(np.float32)
                        frame=cv2.remap(base,mapx,mapy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT_101)
                        if scene=="finale":
                            light=1+.028*np.cos(phase+2.1*u)
                            frame=np.clip(frame.astype(np.float32)*light[:,:,None],0,255).astype(np.uint8)
                        for px,py,start,strength,sprite in particles:
                            q=(t+start)%1
                            envelope=math.sin(math.pi*q)**2
                            x=int((px+.025*math.sin(2*math.pi*q+start*6))*w)
                            y=int((py+(q-.5)*(.17 if scene=="hero" else .32))*h)
                            sprite_blend(frame,sprite,x,y,strength*envelope)
                        encoder.stdin.write(frame.tobytes())
                    encoder.stdin.close()
                    if encoder.wait()!=0:raise RuntimeError("Mezzanine encoder failed")
                except BaseException:
                    encoder.kill()
                    encoder.wait()
                    raise
                files={}
                budget=2000000 if variant=="mobile" else 4000000
                for ext,codec,extra in (("mp4","libx264",["-preset","medium","-movflags","+faststart"]),("webm","libvpx-vp9",["-deadline","good","-cpu-used","5","-row-mt","1"])):
                    target=out/(variant+"."+ext)
                    # Re-encode with a bounded bit-rate when needed.
                    rate=int(budget*8/seconds*.78/1000)
                    quality=["-crf","24"] if ext=="mp4" else ["-crf","32","-b:v","0"]
                    run(["ffmpeg","-v","error","-y","-i",str(mezz),"-an","-c:v",codec,"-threads","2",*quality,"-pix_fmt","yuv420p",*extra,str(target)])
                    if target.stat().st_size>budget:
                        for scale in (.9,.65,.45):
                            br=str(int(rate*scale))+"k"
                            run(["ffmpeg","-v","error","-y","-i",str(mezz),"-an","-c:v",codec,"-threads","2","-b:v",br,"-maxrate",br,"-bufsize",str(int(rate*scale*2))+"k","-pix_fmt","yuv420p",*extra,str(target)])
                            if target.stat().st_size<=budget:break
                    assert 0<target.stat().st_size<=budget
                    stream,duration=probe(target)
                    assert stream["width"]==w and stream["height"]==h and abs(duration-seconds)<.12
                    assert stream["codec_name"]==("h264" if ext=="mp4" else "vp9")
                    files[ext]={"src":"/"+target.relative_to(ROOT/"public").as_posix(),"bytes":target.stat().st_size,"sha256":sha(target),"codec":stream["codec_name"]}
                result[id]={"kind":"procedural-photo-motion","scene":scene,"variant":variant,"source":source["src"],"sourceSha256":sha(source_path),"depthSha256":sha(depth_path),"width":w,"height":h,"fps":FPS,"duration":seconds,"audio":False,"autoplay":False,"files":files}
                print(id,w,h,seconds,{k:v["bytes"] for k,v in files.items()},flush=True)
    (ROOT/"media/generated/motion.json").write_text(json.dumps(result,indent=2)+"\n")

if __name__=="__main__":main()
