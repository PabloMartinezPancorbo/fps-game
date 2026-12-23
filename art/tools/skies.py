import sys,subprocess,numpy as np;from PIL import Image
W,H=int(sys.argv[1]),int(sys.argv[2]);names=sys.argv[3].split(',');o=sys.argv[4]
def tone(c):
  c=np.maximum(c,0)*.82;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=np.clip(c,0,1);return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
for n in names:
  print(subprocess.run(['./sky',n,str(W),str(H),'s.raw'],capture_output=True,text=True).stdout.strip());a=np.fromfile('s.raw','<f4').reshape(H,W,3);t=tone(a);d=(np.random.default_rng(1).random(t.shape)-.5)/255
  im=Image.fromarray((np.clip(t+d,0,1)*255+.5).astype('u1'));im.save(f'{o}{n}.webp',quality=84,method=5) if W>2000 else im.save(f'{o}{n}.jpg',quality=90)
  row=int(H*(1-(3.2/92.5)**(1/1.6)));h=t[row-3:row+4].mean((0,1));print(' horizon #%02x%02x%02x'%tuple((h*255).astype(int)))
