// Stack each set at its original resolution. Tern's source frames are two rows shorter.
import {execFileSync} from 'node:child_process'
import {readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const round=Number(process.argv[2]??2)
if(round!==2&&round!==3)throw Error('Choose comparison round 2 or 3')
const folders=['refs','shots/run1','shots/run2']
if(round===3)folders.push('shots')
const keys=(await readdir(join(root,'refs'))).filter(file=>/^(tern|saffron)_t\d+\.jpg$/.test(file)).sort()
for(const file of keys){
  const inputs=folders.flatMap(folder=>['-i',join(root,folder,file)])
  const stack=folders.map((_,i)=>'['+i+':v]').join('')+'vstack=inputs='+folders.length+',setsar=1'
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...inputs,
    '-filter_complex',stack,'-frames:v','1','-q:v','2',join(root,'shots','round'+round+'_'+file)])
}
console.log('Stacked '+keys.length+' comparisons from '+folders.join(', '))
