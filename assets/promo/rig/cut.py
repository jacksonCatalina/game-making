import subprocess,os,glob
BAR=60/132*4;order=['beer','store','tug','auger','hook','trophy','duo','puke','busted','sled','wives','king']
T=[('beg',0.0)]+[(n,3.9+i*BAR) for i,n in enumerate(order)]+[('end',3.9+12*BAR)];END=30.0;at=dict(T)
import shutil;shutil.rmtree('seq',ignore_errors=True);os.mkdir('seq');k=0
for i,(n,t) in enumerate(T):
    a=round(t*30);b=round((T[i+1][1] if i+1<len(T) else END)*30)
    for j in range(b-a):
        f=f'raw/{n}_{j:04d}.jpg';
        if not os.path.exists(f): raise SystemExit('missing '+f)
        os.symlink('../'+f,f'seq/{k:05d}.jpg');k+=1
print(k,'frames')
S='/tmp/claude-0/s/343681856574/scratchpad/songs/';A='/home/user/game-making/game/audio/'
b=at['beer'];e=at['end']
mus=[(S+'hours.mp3',22.9,b,0,.8,0.25,.05),(S+'ice.mp3',18.216,e+2.12-b,b,.85,0,.06)]
fx=[(A+'beer_open.mp3',0,1.6,b-.35,1.0),(A+'v_beer_sam.mp3',0,1.7,b+.1,1.3),(A+'sled.mp3',2,BAR,at['auger'],.5),(A+'drag.mp3',0,2.4,at['hook'],.7),(A+'v_muskie.mp3',0,3.6,at['hook']+.05,1.3),(A+'yap.mp3',0,BAR,at['puke']+.1,.8),(A+'v_liveyoy.mp3',2.15,1.15,at['busted']+.15,1.4),(A+'sled.mp3',3,BAR,at['sled'],.6),(A+'v_king.mp3',0,2.3,at['king']+.05,1.3),(A+'v_ninehours.mp3',1.86,2.2,e+2.2,1.5)]
inp=[];fc=[];m=[];v=[]
for i,(f,s,d,t,g,fi,fo) in enumerate(mus):
    inp+=['-ss',str(s),'-t',f'{d:.3f}','-i',f];fc.append(f'[{i}]aformat=sample_rates=48000:channel_layouts=stereo,volume={g}'+(f',afade=in:d={fi}' if fi else '')+f',afade=out:st={d-fo:.3f}:d={fo},adelay={int(t*1000)}:all=1[m{i}]');m.append(f'[m{i}]')
for j,(f,s,d,t,g) in enumerate(fx):
    i=len(mus)+j;inp+=['-ss',str(s),'-t',f'{d:.3f}','-i',f];fc.append(f'[{i}]aformat=sample_rates=48000:channel_layouts=stereo,volume={g},afade=out:st={d-.12:.3f}:d=0.12,adelay={int(t*1000)}:all=1[f{j}]');v.append(f'[f{j}]')
fc.append(''.join(m)+f'amix={len(m)}:normalize=0:duration=longest,apad=whole_dur=30[mm]')
fc.append(''.join(v)+f'amix={len(v)}:normalize=0:duration=longest,apad=whole_dur=30,asplit[v1][v2]')
fc.append('[mm][v1]sidechaincompress=threshold=.04:ratio=4:attack=15:release=220[md];[md][v2]amix=2:normalize=0,atrim=0:30,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]')
subprocess.run(['ffmpeg','-y','-v','error',*inp,'-filter_complex',';'.join(fc),'-map','[a]','-ac','2','mix.wav'],check=True)
subprocess.run(['ffmpeg','-y','-v','error','-framerate','30','-i','seq/%05d.jpg','-i','mix.wav','-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-vf','scale=in_range=full:out_range=tv','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','trailer.mp4'],check=True)
