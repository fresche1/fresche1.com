"""Sintetiza un 'ho-ho-ho' grave y cálido (voz de Santa) con un modelo fuente-filtro. Sin dependencias externas ni licencias:
generado desde cero para FRESCHE (se puede usar libremente)."""
import numpy as np
from scipy.signal import lfilter, butter, resample_poly
from scipy.io import wavfile
SR=44100
rng=np.random.default_rng(7)
def resonator(x,f,bw):
    r=np.exp(-np.pi*bw/SR); th=2*np.pi*f/SR
    a=[1,-2*r*np.cos(th),r*r]; b=[1-r]
    return lfilter(b,a,x)
def rosenberg(f0,n):
    # pulso glotal Rosenberg con fase acumulada (f0 variable)
    ph=np.cumsum(f0)/SR; t=ph%1.0
    tp,tn=0.5,0.16
    g=np.where(t<tp,0.5*(1-np.cos(np.pi*t/tp)),np.where(t<tp+tn,np.cos(np.pi*(t-tp)/(2*tn)),0.0))
    return np.diff(g,prepend=0)  # derivada (radiación labial)
def syllable(dur,f_start,f_end,vol,formants,breath=0.055):
    n=int(dur*SR); t=np.arange(n)/SR
    # contorno de tono: sube un poco al inicio y cae (risa de pecho), vibrato leve, jitter
    contour=f_start+(f_end-f_start)*(t/dur)**0.8 + 6*np.sin(2*np.pi*np.minimum(t,0.06)/0.12*0.5)
    vib=1+0.012*np.sin(2*np.pi*5.2*t)*np.minimum(t/0.15,1)
    jit=1+0.006*rng.standard_normal(n).cumsum()/np.sqrt(np.arange(1,n+1))
    f0=contour*vib*jit
    src=rosenberg(f0,n)
    voiced=np.zeros(n)
    for f,bw,g in formants: voiced+=g*resonator(src,f,bw)
    # aspiración 'h'
    nb=int(breath*SR); noise=rng.standard_normal(n)
    b,a=butter(2,[500/(SR/2),3500/(SR/2)],btype='band'); noise=lfilter(b,a,noise)
    hn=np.zeros(n); hn[:nb]=noise[:nb]*np.hanning(2*nb)[:nb]**1.2
    # envolvente de la vocal: ataque tras la 'h', caída suave
    env=np.minimum(t/0.045,1)**1.5*np.exp(-t/ (dur*0.62))
    env[-int(0.03*SR):]*=np.linspace(1,0,int(0.03*SR))
    v=voiced/np.max(np.abs(voiced)+1e-9)
    y=(v*env*0.9+hn*0.35/np.max(np.abs(hn)+1e-9)*0.5)*vol
    return y
# /o/ masculina grave
OH=[(470,70,1.0),(780,90,0.65),(2500,150,0.12),(3300,200,0.06)]
out=[]; gap=0.075
specs=[(0.30,128,96,1.0),(0.30,118,88,0.9),(0.42,108,70,0.95)]
for d,fs,fe,v in specs:
    out.append(syllable(d,fs,fe,v,OH)); out.append(np.zeros(int(gap*SR)))
y=np.concatenate(out)
# calidez: pasa-bajos suave + un poco de cuerpo en graves
b,a=butter(2,3800/(SR/2)); y=lfilter(b,a,y)
b,a=butter(1,[80/(SR/2),220/(SR/2)],btype='band'); y=y+0.25*lfilter(b,a,y)
# reverb corta (peines)
rv=np.zeros(len(y)+int(0.25*SR)); rv[:len(y)]+=y
for d,g in [(0.029,0.28),(0.047,0.2),(0.071,0.14),(0.103,0.09)]:
    k=int(d*SR); rv[k:k+len(y)]+=g*y
y=rv
y=y[:int(1.45*SR)]
y*=np.hstack([np.ones(len(y)-int(.25*SR)),np.linspace(1,0,int(.25*SR))]) if len(y)>int(.25*SR) else 1
y=y/np.max(np.abs(y))*0.85
y=resample_poly(y,1,2)  # 22.05 kHz
wavfile.write('hohoho.wav',22050,(y*32767).astype(np.int16))
print('dur',len(y)/22050)
