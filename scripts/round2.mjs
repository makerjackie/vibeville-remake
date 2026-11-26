// Stack each set at its original resolution. Tern's source frames are two rows shorter.
import {execFileSync} from 'node:child_process'
import {readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const keys=(await readdir(join(root,'refs'))).filter(file=>/^(tern|saffron)_t\d+\.jpg$/.test(file)).sort()
for(const file of keys){
  const inputs=['refs','shots/run1','shots'].flatMap(folder=>['-i',join(root,folder,file)])
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...inputs,
    '-filter_complex','[0:v][1:v][2:v]vstack=inputs=3,setsar=1','-frames:v','1','-q:v','2',join(root,'shots','round2_'+file)])
}
console.log('Stacked '+keys.length+' reference, run1 and run2 comparisons')
