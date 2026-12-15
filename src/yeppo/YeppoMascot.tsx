/** Yeppo: six lime petal rings around a pearly face, chosen by the owner on 15/12/2026.
 * Vector drawing with real limbs and facial moods; not a person or an Arcade avatar.
 */
import {useId} from 'react'
export type YeppoMood='neutral'|'smirk'|'wink'|'surprised'|'sleepy'|'eyebrow'
const CX=97,CY=66,PETAL_R=18.5,PETAL_D=25
const petals=Array.from({length:6},(_,i)=>{const a=(i*60-90)*Math.PI/180;return{x:+(CX+PETAL_D*Math.cos(a)).toFixed(2),y:+(CY+PETAL_D*Math.sin(a)).toFixed(2)}})
export default function YeppoMascot({expression='smirk',interacting=false,pose='idle',talking=false,framing='full'}:{expression?:YeppoMood;interacting?:boolean;pose?:'idle'|'point';talking?:boolean;framing?:'full'|'bust'}){
 const wink=expression==='wink'
 const sleepy=expression==='sleepy'
 const surprised=expression==='surprised'
 const brow=expression==='eyebrow'
 const smirk=expression==='smirk'
 const uid=useId().replace(/:/g,'')
 const lime=`yeppo-lime-${uid}`,pearl=`yeppo-pearl-${uid}`,glow=`yeppo-glow-${uid}`
 const limb={fill:'none',stroke:`url(#${lime})`,strokeWidth:9,strokeLinecap:'round' as const,strokeLinejoin:'round' as const}
 const glove={fill:`url(#${pearl})`,stroke:'#b9e35a',strokeWidth:3.2,strokeLinejoin:'round' as const}
 return <svg className={`yeppo-flower yeppo-character yeppo-expression-${expression}${pose==='point'?' yeppo-pose-point':''}${talking?' yeppo-talking':''}${framing==='bust'?' yeppo-bust':''}`} viewBox={framing==='bust'?'14 4 150 124':'0 0 174 192'} aria-hidden="true" focusable="false">
  <defs>
   <linearGradient id={lime} x1="0" y1="0" x2=".6" y2="1">
    <stop stopColor="#efffa8"/><stop offset=".45" stopColor="#d4f56a"/><stop offset="1" stopColor="#a9d84a"/>
   </linearGradient>
   <radialGradient id={pearl} cx=".38" cy=".3" r=".8">
    <stop stopColor="#ffffff"/><stop offset=".6" stopColor="#f3f2ec"/><stop offset="1" stopColor="#cfcfc6"/>
   </radialGradient>
   <radialGradient id={glow} cx=".5" cy=".5" r=".5">
    <stop stopColor="#d4f56a" stopOpacity=".26"/><stop offset="1" stopColor="#d4f56a" stopOpacity="0"/>
   </radialGradient>
  </defs>
  <circle className="yeppo-aura" cx={CX} cy={CY} r="60" fill={`url(#${glow})`}/>
  <g className="yeppo-sparkles" fill="#e6ff8f"><path d="M150 11l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M30 25l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
  <g className="yeppo-limbs" {...limb}>
   <path className="yeppo-left-arm" d="M76 92Q43 101 29 77T22 38"/>
   <path className="yeppo-right-arm" d="M118 92Q155 93 149 124"/>
   <path className="yeppo-left-leg" d="M88 108Q66 135 54 160"/>
   <path className="yeppo-right-leg" d="M106 108Q116 132 131 160"/>
  </g>
  <g {...glove}>
   <path className="yeppo-left-hand" d="M13 40Q4 36 8 27L13 21Q18 17 20 23Q18 11 25 11Q32 12 29 21Q38 16 40 25Q41 33 30 37L25 44Q18 46 13 40Z"/>
   <path className="yeppo-right-hand" d="M140 127Q133 120 139 115Q144 110 148 115Q149 107 157 112Q163 116 160 121Q169 120 168 129Q166 140 155 140L147 139Q140 139 140 127Z"/>
   <path className="yeppo-left-foot" d="M38 157Q30 164 31 171Q33 178 51 179Q75 182 73 171Q72 161 60 157Z"/>
   <path className="yeppo-right-foot" d="M120 158Q116 168 122 175Q131 180 150 178Q161 177 156 169Q149 156 133 156Z"/>
  </g>
  {interacting&&<g className="yeppo-contact-arm" strokeLinecap="round" strokeLinejoin="round" fill="none">
   <path d="M118 92Q138 104 150 91" stroke={`url(#${lime})`} strokeWidth="9"/>
   <path d="M145 99Q136 94 140 88Q144 83 149 88L158 81Q164 77 166 82Q168 86 163 90Q173 87 171 94Q169 102 158 103Z" {...glove}/>
   <circle className="yeppo-contact-point" cx="166" cy="84" r="1" stroke="none" opacity="0"/>
   <path className="yeppo-contact-spark" d="M171 78l2-5m2 12h6m-9 8l4 4" stroke="#e6ff8f" strokeWidth="3"/>
  </g>}
  <g className="yeppo-head">
   <g className="yeppo-petals" fill="none" stroke={`url(#${lime})`} strokeWidth="6.2">
    {petals.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={PETAL_R}/>)}
   </g>
   <circle className="yeppo-face-core" cx={CX} cy={CY} r="20.5" fill={`url(#${pearl})`} stroke="#e9f7c4" strokeWidth="1.2"/>
   <ellipse className="yeppo-face-shine" cx={CX-8} cy={CY-10} rx="7" ry="4.2" fill="#fff" opacity=".9" transform={`rotate(-28 ${CX-8} ${CY-10})`}/>
   <g className="yeppo-look">
   <g className="yeppo-cheeks" fill="#c8ef6a" opacity=".6"><ellipse cx={CX-14} cy={CY+6} rx="4" ry="3"/><ellipse cx={CX+14} cy={CY+6} rx="4" ry="3"/></g>
   <g className="yeppo-features" fill="#121212" stroke="#121212" strokeWidth="2.6" strokeLinecap="round">
    {brow&&<path d="M83 53l9-4" fill="none"/>}
    <g className="yeppo-eyes">{sleepy?<g fill="none"><path d="M85 62q4 3 8 0"/><path d="M101 62q4 3 8 0"/></g>
     :<>{wink?<path d="M85 63q4 3 8 -1" fill="none"/>:<g className="yeppo-eye"><ellipse cx="89" cy="61.5" rx="2.9" ry="4.3" stroke="none"/><circle cx="90.1" cy="59.6" r="1.15" fill="#fff" stroke="none"/></g>}
      <g className="yeppo-eye"><ellipse cx="105" cy="61.5" rx="2.9" ry="4.3" stroke="none"/><circle cx="106.1" cy="59.6" r="1.15" fill="#fff" stroke="none"/></g></>}</g>
    <g className="yeppo-mouth">{surprised?<ellipse cx={CX} cy="74" rx="3" ry="4.2" fill="none"/>
     :talking?<path d="M89.5 70.5q7.5 9 15 0Z" strokeWidth="1.6" strokeLinejoin="round"/>
     :<path d={smirk||brow?'M90 71q8 7 15 -1':'M89 71q8 8 16 0'} fill="none"/>}</g>
   </g>
   {wink&&!talking&&<g className="yeppo-tongue"><path d="M98 75q5 1 5 5q-2 5-6 1Z" fill="#ff8f8f" stroke="#121212" strokeWidth="1.4"/></g>}
   </g>
  </g>
 </svg>
}
