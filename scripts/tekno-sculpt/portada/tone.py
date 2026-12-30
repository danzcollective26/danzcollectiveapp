import numpy as np,sys; from PIL import Image
w=int(sys.argv[2]); a=sum(np.fromfile(f,np.float32) for f in sys.argv[1].split(','))/len(sys.argv[1].split(',')); a=a.reshape(-1,w,4); m=np.clip(a[...,3:],0,1); c=a[...,:3]/np.maximum(m,.01)*1.25
c=np.clip((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0,1)**(1/2.2); Image.fromarray((np.dstack([c,m])*255).clip(0,255).astype(np.uint8)).save(sys.argv[3])
