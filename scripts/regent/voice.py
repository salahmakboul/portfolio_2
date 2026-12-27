import subprocess,sys,os,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,resample
d='voice/'
def run(v,text,ls):
    f=f'{d}{v}.wav';subprocess.run([sys.executable,'-m','piper','-m',f'{d}en_US-{v}-medium.onnx','-f',f,'--length-scale',str(ls),'--',text],check=True,capture_output=True)
    r,x=wavfile.read(f);return r,x.astype(float)/32768
def fx(r,x,semi):
    k=2**(semi/12);x=resample(x,int(len(x)/k))                       # lower and larger
    n=len(x)+int(r*2.0);y=np.zeros(n);y[:len(x)]=x
    sub=np.zeros(n);h=resample(x,int(len(x)));t=np.arange(n)/r
    low=sosfilt(butter(2,170,'low',fs=r,output='sos'),y)*1.1
    # the mask: short metal resonances
    m=y.copy()
    for ms,g in ((2.3,.42),(3.7,.34),(5.9,.25)):
        D=int(r*ms/1000);z=np.zeros(n)
        for i in range(D,n,D): z[i:i+D]=(y[i-D:min(i,n-D)] if 0 else 0)
        z=np.zeros(n);z[D:]=y[:-D];m+=g*z
    m=np.tanh(m*1.8)*.7+low
    # the hall
    rng=np.random.default_rng(4);L=int(r*1.8);ir=rng.standard_normal(L)*np.exp(-np.arange(L)/(r*.42));ir=sosfilt(butter(2,[120,2600],'band',fs=r,output='sos'),ir);ir/=np.sqrt((ir**2).sum())
    N=2**int(np.ceil(np.log2(n+L)));wet=np.fft.irfft(np.fft.rfft(m,N)*np.fft.rfft(ir,N),N)[:n]
    o=m+wet*.36;o*=np.minimum(1,(n-np.arange(n))/(r*.5));return o/np.abs(o).max()*.92
for v in ['john','norman','bryce','joe']:
    r,x=run(v,'I... am... the Regent.',1.35);i=np.where(np.abs(x)>.02)[0];x=x[max(0,i[0]-200):i[-1]+400];print(v,r,'dry s',round(len(x)/r,2));y=fx(r,x,-4.5);wavfile.write(f'{d}fx_{v}.wav',r,(y*32767).astype('int16'))
    # pitch check
    f=np.abs(np.fft.rfft(x*np.hanning(len(x))));q=np.fft.rfftfreq(len(x),1/r);b=(q>60)&(q<260);print('  f0~',round(q[b][f[b].argmax()]))
