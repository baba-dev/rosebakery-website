"""Candidate scene clean plates: model-inpaint only known subject masks.
Never publish model weights, network credentials or unreviewed candidates.
"""
import hashlib
import json
import sys
from pathlib import Path
import cv2
import numpy as np
import onnxruntime as ort

ROOT=Path(__file__).resolve().parents[1]
MODEL_SHA="1faef5301d78db7dda502fe59966957ec4b79dd64e16f03ed96913c7a4eb68d6"
REVISION="d3f22ee032d32d9a68ac06dd3da40aba1f831f1d"
MODEL="edgetools/lama"
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads((ROOT/p).read_text())
def inpaint(session,image,mask):
    # Crop around the masked subject with context. Preserve aspect via reflect padding.
    ys,xs=np.nonzero(mask)
    assert xs.size>0
    h,w=image.shape[:2]
    margin=int(max(np.ptp(xs),np.ptp(ys))*.32)+24
    x0=max(0,int(xs.min())-margin);x1=min(w,int(xs.max())+margin+1)
    y0=max(0,int(ys.min())-margin);y1=min(h,int(ys.max())+margin+1)
    crop=image[y0:y1,x0:x1]
    m=mask[y0:y1,x0:x1]
    ch,cw=crop.shape[:2]
    factor=min(512/cw,512/ch)
    sw,sh=max(1,round(cw*factor)),max(1,round(ch*factor))
    resized=cv2.resize(crop,(sw,sh),interpolation=cv2.INTER_AREA)
    rm=cv2.resize(m,(sw,sh),interpolation=cv2.INTER_NEAREST)
    top=(512-sh)//2;left=(512-sw)//2
    rgb=cv2.copyMakeBorder(cv2.cvtColor(resized,cv2.COLOR_BGR2RGB),top,512-sh-top,left,512-sw-left,cv2.BORDER_REFLECT_101)
    mm=cv2.copyMakeBorder(rm,top,512-sh-top,left,512-sw-left,cv2.BORDER_CONSTANT,value=0)
    inp=(rgb.astype(np.float32)/255).transpose(2,0,1)[None]
    binary=(mm.astype(np.float32)/255)[None,None]
    output=session.run(["output"],{"image":inp,"mask":binary})[0]
    assert output.shape==(1,3,512,512) and np.isfinite(output).all()
    fill=np.clip(output[0].transpose(1,2,0),0,255).astype(np.uint8)
    fill=cv2.cvtColor(fill[top:top+sh,left:left+sw],cv2.COLOR_RGB2BGR)
    fill=cv2.resize(fill,(cw,ch),interpolation=cv2.INTER_CUBIC)
    # Exact source outside the mask; a short feather entirely inside the removal area.
    dist=cv2.distanceTransform(m,cv2.DIST_L2,3)
    alpha=np.clip(dist/5,0,1)[...,None]
    result=image.copy()
    result[y0:y1,x0:x1]=np.rint(crop*(1-alpha)+fill*alpha).astype(np.uint8)
    assert np.array_equal(result[mask==0],image[mask==0])
    return result

def main():
    path=Path(sys.argv[1]);assert sha(path)==MODEL_SHA
    cv2.setNumThreads(2)
    opts=ort.SessionOptions();opts.intra_op_num_threads=4;opts.inter_op_num_threads=1
    session=ort.InferenceSession(str(path),sess_options=opts,providers=["CPUExecutionProvider"])
    photos=load("media/generated/manifest.json")
    layers=load("media/generated/layers.json")
    out=ROOT/"media/clean-plate-candidates";out.mkdir(parents=True,exist_ok=True)
    items={}
    specs=[("hero","desktop",["croissant"]),("hero","rtl",["croissant-rtl"]),("pastry","desktop",["danish","blossoms"])]
    for scene,variant,names in specs:
        id=scene+"-"+variant
        source=photos[scene][variant]
        source_path=ROOT/"public"/source["src"].lstrip("/")
        original=cv2.imread(str(source_path),cv2.IMREAD_COLOR)
        assert original is not None
        width=layers[names[0]]["width"];height=layers[names[0]]["height"]
        original=cv2.resize(original,(width,height),interpolation=cv2.INTER_AREA)
        mask=np.zeros((height,width),np.uint8)
        layer_hashes={}
        for name in names:
            record=layers[name]
            layer_path=ROOT/"public"/record["src"].lstrip("/")
            assert sha(layer_path)==record["sha256"]
            layer=cv2.imread(str(layer_path),cv2.IMREAD_UNCHANGED)
            assert layer.shape==(height,width,4)
            region=np.where(layer[:,:,3]>8,255,0).astype(np.uint8)
            # Include the anti-aliased boundary and nearby contact shadow.
            kernel=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(23,23))
            region=cv2.dilate(region,kernel)
            mask=cv2.bitwise_or(mask,region)
            layer_hashes[name]=record["sha256"]
        # Reviewed source-specific removal regions, normalized to exact poster UV.
        # Add contact-shadow and detached-debris areas that SAM subject masks miss.
        polygons={
            "hero-desktop":[[(.47,.713),(.99,.70),(.99,.855),(.84,.88),(.54,.85),(.47,.80)]],
            "hero-rtl":[[(.105,.74),(.42,.60),(.565,.65),(.57,.81),(.44,.88),(.14,.87)]],
            "pastry-desktop":[[(.26,.57),(.45,.42),(.73,.42),(.92,.70),(.92,1),(.29,1),(.24,.76)],[(0,0),(.30,0),(.30,.07),(.17,.17),(0,.20)]],
        }
        for polygon in polygons[id]:
            pts=np.array([(round(x*(width-1)),round(y*(height-1))) for x,y in polygon],np.int32)
            cv2.fillPoly(mask,[pts],255)
        hsv=cv2.cvtColor(original,cv2.COLOR_BGR2HSV)
        # Detect small golden crumbs against the dark silk, rather than masking the whole drape.
        if scene=="hero":
            debris=cv2.inRange(hsv,np.array([5,82,115],np.uint8),np.array([42,255,255],np.uint8))
            roi=np.zeros_like(mask)
            if variant=="desktop":roi[:round(.71*height),round(.63*width):]=255
            else:roi[:round(.65*height),:round(.50*width)]=255
            debris=cv2.bitwise_and(debris,roi)
            n,labels,stats,_=cv2.connectedComponentsWithStats(debris)
            small=np.zeros_like(mask)
            for index in range(1,n):
                if 1<=stats[index,cv2.CC_STAT_AREA]<=350:small[labels==index]=255
            mask=cv2.bitwise_or(mask,cv2.dilate(small,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))))
        fraction=float(np.count_nonzero(mask)/mask.size)
        assert .01<fraction<.72
        result=inpaint(session,original,mask)
        assert np.count_nonzero(np.any(result!=original,axis=2))>mask.size*.005
        plate=out/(id+".png");mask_path=out/(id+"-mask.png")
        assert cv2.imwrite(str(plate),result,[cv2.IMWRITE_PNG_COMPRESSION,9])
        assert cv2.imwrite(str(mask_path),mask,[cv2.IMWRITE_PNG_COMPRESSION,9])
        assert np.array_equal(cv2.imread(str(plate))[mask==0],original[mask==0])
        items[id]={"kind":"model-inpainted-clean-plate","status":"candidate","model":MODEL,"revision":REVISION,"modelSha256":MODEL_SHA,"source":source["src"],"sourceSha256":sha(source_path),"layerHashes":layer_hashes,"width":width,"height":height,"maskFraction":round(fraction,6),"plate":plate.relative_to(ROOT).as_posix(),"plateSha256":sha(plate),"mask":mask_path.relative_to(ROOT).as_posix(),"maskSha256":sha(mask_path),"bytes":plate.stat().st_size,"outsideMask":"decoded source pixels preserved exactly","limitations":"Subject masks plus reviewed shadow/debris regions; background is estimated. Inspect for residual shadows and fine particles before motion use."}
        print(id,items[id]["bytes"],fraction,flush=True)
    (out/"manifest.json").write_text(json.dumps(items,indent=2)+"\n")

if __name__=="__main__":main()
