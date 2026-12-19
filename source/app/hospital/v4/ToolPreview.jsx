import styles from '../market.module.css';

const visual = {
 yinyoujinyou:['#3ba593','#e3f4f0','#235953',['Analysis','Literature','Figures']],
 odontogram:['#3469aa','#e8f1fc','#263f68',['Chart','Perio','Export']],
 coronary:['#ed6c70','#17253b','#f8e9eb',['Heart','12-lead','Echo']],
 skin:['#a55a62','#f6e4db','#823d57',['Layers','Depth','Repair']],
 gaze:['#72ddd8','#173b45','#dcfafa',['Gaze','Nerves','Compare']],
 night:['#8caeff','#1d3151','#e6edff',['Queue','Timeline','Review']],
 mental:['#795ccc','#ede8fc','#574294',['Interview','Cases','Debrief']],
 pressure:['#4bd8bf','#15383d','#defaf5',['PV loop','Load','Compare']],
 axial:['#60c2f6','#142a46','#e7f6ff',['Axial','Landmarks','Quiz']],
 pedi:['#137b73','#e6f4ef','#28594e',['Growth','Reference','Trend']],
 think:['#5875bb','#eef1fa','#2a477f',['Reason','Challenge','Review']],
};
const human = 'M85 87 C68 49 103 36 117 64 C139 23 178 35 175 63 C203 74 178 116 135 139 C114 129 97 111 85 87Z';
const trace='M20 0h12l5-3 5 3h8l4-7 4 13 7-27 5 22 5 2 7-5 6 2h12l4-3 5 3h9l4-7 5 13 7-27 5 22 5 2 7-5 6 2h23';
const growth=['M36 112C72 104 61 71 95 57S141 37 166 31','M36 126C72 119 61 90 95 75S141 53 166 45','M36 138C72 134 61 109 95 95S141 70 166 61'];
export default function ToolPreview({tool,en=false}){
 const [accent,surface,ink,tabs]=visual[tool.id];
 const dark=['coronary','gaze','night','pressure','axial'].includes(tool.id);
 const common={fill:'none',stroke:accent,strokeWidth:2.4,strokeLinecap:'round',strokeLinejoin:'round'};
 let art;
 switch(tool.id){
 case 'yinyoujinyou':
 art=<><rect x="12" y="19" width="175" height="123" rx="10" fill="#f8fcfb" stroke="#a4d2c6"/><path d="M24 48h151M110 55v75" stroke="#a4d2c6"/><path d="M27 33h54m7 0h27m8 0h24" stroke="#549e91" strokeLinecap="round" strokeWidth="2.9"/><path d="M29 118V66m0 52h67" stroke="#90bdb2"/>{[18,28,23,40,33].map((h,i)=><rect key={i} x={35+i*12} y={116-h} width="7.5" height={h} rx="2" fill={i===3?'#226e64':'#81c6b7'}/>)}<path d="M34 84l12-7 12 4 12-18 14 4" stroke="#3468a5" fill="none" strokeWidth="2"/><rect x="119" y="62" width="27" height="25" rx="4" fill="#d5ebf5"/><rect x="150" y="62" width="25" height="25" rx="4" fill="#d2ece3"/><path d="M126 96h44m-44 10h33m-33 10h38" stroke="#77ada4" strokeLinecap="round" strokeWidth="2"/></>;
 break;

 case 'odontogram':
 art=<><rect x="12" y="14" width="175" height="128" rx="11" fill="#fff" opacity=".75"/>{[0,1].map(row=><g key={row} transform={`translate(26 ${39+row*58})`}>{Array.from({length:8},(_,i)=><g key={i} transform={`translate(${i*19} ${Math.abs(i-3.5)*2})`}><path d="M1 6q2-8 8-4 7-5 9 4l-2 12-3 8-4-7-4 7-3-8Z" fill={row===0&&i===2?'#b2d1f7':'#edf4fe'} stroke="#6892c7" strokeWidth="1.3"/><circle cx="9" cy="11" r="2" fill={row===0&&i===2?'#2d65a7':'#c1d5f1'}/></g>)}</g>)}<path d="M26 83h143" stroke="#cfdbec" strokeDasharray="3 4"/><rect x="69" y="40" width="23" height="34" rx="5" fill="none" stroke={accent} strokeWidth="2"/></>;
 break;
 case 'coronary':
 art=<><path d={human} fill="#a43f56" stroke="#f88687" strokeWidth="1.5"/><path d="M119 62c-17-25-13-48 1-48 11 0 17 10 13 29l-4 20m20-7c2-23 16-40 27-29 12 10-3 27-9 38" fill="#535b91" stroke="#b8aff5" strokeWidth="2"/><path d="M140 56c-8 36-1 46 5 61m-14-35-20 15m28-7 27-12" stroke="#ffca7b" strokeWidth="2.3" fill="none"/><circle cx="138" cy="87" r="5" fill="#ffd779"/><g transform="translate(3 147) scale(.99 .46)"><path d={trace} {...common}/></g><path d="M18 127h171" stroke="#e47179" strokeOpacity=".3" strokeDasharray="4 4"/></>;
 break;
 case 'skin':
 art=<>{['#d99287','#eab099','#f9d2ae'].map((c,i)=><path key={c} d={`M31 ${86+i*15}l79 26 57-26v14l-57 28-79-27Z`} fill={c} stroke="#b56f6b" strokeWidth="1"/>)}<path d="M31 85l79-32 57 32-57 27Z" fill="#f8c4a6" stroke="#b66b6e" strokeWidth="1.4"/><path d="M88 84c15-11 24-11 36 0-13 10-25 13-36 0Z" fill="#a65665"/><path d="M110 29v40m-12-22h25" {...common}/><circle cx="110" cy="86" r="29" fill="none" stroke="#a55a62" strokeDasharray="4 6"/></>;
 break;
 case 'gaze':
 art=<>{[62,143].map((cx,i)=><g key={cx}><path d={`M${cx-33} 76q33-36 66 0-33 36-66 0Z`} fill="#dcf1ec" stroke="#71b8b5" strokeWidth="2"/><circle cx={cx+7} cy={72-i*3} r="13" fill="#287888"/><circle cx={cx+8} cy={71-i*3} r="5" fill="#122c3a"/><circle cx={cx+11} cy={68-i*3} r="2" fill="#e0ffff"/></g>)}<path d="M25 120h150m-122-8v15m50-15v15m53-15v15M25 35h150" stroke="#64c6c1" strokeOpacity=".45" strokeDasharray="4 5"/><circle cx="145" cy="35" r="5" fill={accent}/></>;
 break;
 case 'night':
 art=<>{Array.from({length:6},(_,i)=><g key={i}><rect x="21" y={23+i*21} width="164" height="17" rx="4" fill={i===2?'#495fa4':'#294365'}/><circle cx="32" cy={31+i*21} r="3" fill={['#8db6ff','#82dac6','#fdae92'][i%3]}/><path d={`M43 ${31+i*21}h${31+i*5}m45 0h17`} stroke="#c5d7f4" strokeWidth="2" opacity=".64"/><rect x="157" y={27+i*21} width={i===2?16:9} height="7" rx="3" fill={i===2?'#f2b78d':'#5475a2'}/></g>)}</>;
 break;
 case 'mental':
 art=<><circle cx="99" cy="74" r="51" fill="#d9cef7"/><circle cx="99" cy="74" r="41" fill="#f7f2ff"/><path d="M83 66q0-15 16-15t16 15v16q-3 14-16 14T83 82Z" fill="#a590e4"/><path d="M75 78v6a24 24 0 0 0 48 0v-6m-24 30v17m-14 0h28" {...common}/>{[9,17,32,22,12,20,8].map((h,i)=><rect key={i} x={22+i*27} y={134-h/2} width="3" height={h} rx="2" fill="#9075d1" opacity=".7"/>)}</>;
 break;
 case 'pressure':
 art=<><path d="M30 27v105h140" stroke="#9fd2c7" strokeWidth="1.4"/><path d="M35 52h130M35 77h130M35 102h130M62 31v100m34-100v100m34-100v100" stroke="#5f978f" opacity=".32"/><path d="M55 117V77c0-30 40-51 72-39 24 10 12 38-10 56-18 14-35 20-62 23Zm9-9V82c0-24 24-37 53-30 17 4 13 24-5 35-12 9-28 17-48 21Z" {...common}/><circle cx="127" cy="38" r="3.5" fill="#c1ffde"/><path d="M133 43l10 12h22" stroke="#c1ffde" fill="none"/></>;
 break;
 case 'axial':
 art=<><rect x="37" y="15" width="126" height="128" rx="10" fill="#091525" stroke="#5a769a"/><ellipse cx="100" cy="78" rx="44" ry="49" fill="#dae3ef"/><path d="M99 39c-28-12-49 14-36 44-4 24 23 45 37 31 14 14 41-8 37-31 14-28-7-55-37-44Z" fill="#8798b0"/><path d="M81 69q18-13 26 2 5 13-8 25-10-16-18-27Zm-8 38 17-8m25 2 11 9m-57-48 9-7m42 3 12 9" fill="#425773" stroke="#bbc9da" strokeWidth="2"/><path d="M100 23v113m-52-58h105" stroke="#59cef9" strokeOpacity=".75" strokeDasharray="4 4"/><circle cx="112" cy="74" r="12" fill="none" stroke="#6be2ff" strokeWidth="2"/></>;
 break;
 case 'pedi':
 art=<><rect x="19" y="17" width="162" height="126" rx="10" fill="#f7fcf9"/><path d="M36 28v109h130M36 54h131M36 81h131m-131 27h131M72 28v109m34-109v109m34-109v109" stroke="#bddecf" strokeWidth="1"/>{growth.map((g,i)=><path key={g} d={g} {...common} opacity={i===1?1:.47}/>)}{[[56,111],[82,77],[110,69],[145,55]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill="#159d88" stroke="white" strokeWidth="2"/>)}</>;
 break;
 default:
 art=<>{[21,71,121].map((y,i)=><g key={y}><rect x="22" y={y} width="151" height="33" rx="7" fill={i===1?'#d7e2f6':'#f9fbff'} stroke="#a4bce3"/><circle cx="41" cy={y+16} r="7" fill={i===1?'#657cbe':'#c7d8f0'}/><path d={`M56 ${y+12}h75m-75 8h46`} stroke="#8199c8" strokeWidth="2" strokeLinecap="round"/></g>)}</>;
 }
 return <div className={styles.previewCanvas} data-preview={tool.id} aria-hidden="true" style={{'--pv-accent':accent,'--pv-surface':surface,'--pv-ink':ink,'--pv-tab':dark?'#eaf1ff':'#263957'}}>
   <div className={styles.previewChrome}><span><i/><i/><i/></span><b>{tool.name}</b></div>
   <div className={styles.previewInterior}><div className={styles.previewGraph}><svg viewBox="0 0 200 158" aria-hidden="true">{art}</svg></div><div className={styles.previewPanel}>{tabs.map((v,i)=><div key={v}><span>{v}</span><i style={{width:[86,67,78][i]+'%'}}/></div>)}</div></div>
   <span className={styles.previewCaption}>{en?'Workflow illustration':'功能示意'}</span>
 </div>;
}
