// Original vector postcards. Shapes are interpretive, not architectural surveys.
export function postcard(art){
 const town=(x,y,n,palette)=>Array.from({length:n},(_,i)=>{
   const h=30+(i*17)%34
   return `<g transform="translate(${x+i*42},${y-h})"><path fill="${palette[i%palette.length]}" d="M0 0h44v${h+18}H0z"/><path fill="#9e5038" d="M-5 1l16-13h24L49 1"/><path fill="#4b5352" d="M8 9h5v9H8zm13 0h5v9h-5zm12 0h5v9h-5zM8 25h5v8H8zm13 0h5v8h-5z"/></g>`
 }).join('')
 const trees=(x,y,n,c)=>Array.from({length:n},(_,i)=>`<path transform="translate(${x+19*i},${y}) scale(1,${1+i*7%4*.3})" d="M-14 0Q0 -94 14 0Z" fill="${c}"/>`).join('')
 const sky=`<path fill="#fff3d9" opacity=".8" d="M0 60H142Q135 49 118 52Q93 20 68 47Q52 40 35 53H0M410 78h270V51q-19-5-34 6q-24-44-52-7q-21-9-41 11h-80z"/><path stroke="#293f49" stroke-width="2.5" fill="none" d="M304 39q9-3 17 6q5-10 16-12m20 21q7-3 13 5q5-9 13-9"/>`
 const arch=(x,y,w,h,upper)=>`<g transform="translate(${x},${y})"><path fill="${upper?'#db8d52':'#ce7540'}" d="M0 0h${w}v${h}h-8V40a${w/2-8} ${w/2-8} 0 0 0 -${w-16} 0v${h-40}H0Z"/><path fill="#8c4635" d="M8 ${h}V40q0-22 24-23q-16 7-16 24v${h-41}Z"/><path stroke="#ac5a36" stroke-width="1.5" d="M0 7h${w}M1 34h8M0 53h8M0 72h8M0 90h8M0 110h8M0 129h8M0 150h8M${w-7} 47h7M${w-7} 62h7M${w-7} 85h7M${w-7} 104h7M${w-7} 127h7M${w-7} 141h7M${w/2} 0v11"/></g>`
 const seg=`<rect width="680" height="302" fill="#f7d6a3"/><circle cx="500" cy="70" r="48" fill="#ec7040"/>${sky}<path fill="#dd9868" d="M0 185L170 108 214 130 360 96 435 130 560 105 680 156V302H0"/><path fill="#ac6752" d="M0 155L185 188 374 145 580 179 680 151V302H0"/><path d="M0 197Q190 170 311 203T680 183V302H0" fill="#576956"/>
 <g fill="#f7bd76"><path d="M480 218v-58h27v-34h8v-15h9V96h9v15h8v18h7v32h13v-61h26v120z"/><path fill="#875044" d="M557 102l17-39 17 39M521 97l7-31 7 31M509 134l4-14 5 14M551 163l7-17 8 17"/><path fill="#794333" d="M566 113h5v16h-5zm10 0h5v16h-5z"/></g>
 ${town(220,230,12,['#ffe8bc','#e9a25b','#f9cf83'])}
 <path fill="#d39853" d="M0 255L355 207 680 232V302H0z"/>
 <g transform="matrix(1 .22 0 1 -21 -16)">${Array.from({length:8},(_,i)=>arch(i*63,100,63,200,false)+arch(i*63,40,63,64,true)).join('')}<path fill="#733e30" d="M0 30h504v12H0zM0 97h504v8H0z"/><path fill="#f5c481" d="M0 30h504v4H0zM0 97h504v3H0z"/></g>
 <path d="M0 263Q360 205 680 241V302H0" fill="#a96842"/><path d="M0 288Q330 216 680 255V302H0" fill="#e5af63"/>${trees(539,280,9,'#465a43')}${trees(8,310,5,'#203e3d')}<path fill="#274542" d="M380 302Q570 260 680 256V302"/>`
 const spire=(x,y,s)=>`<g transform="translate(${x},${y}) scale(${s})"><rect width="21" height="70" fill="#fff2c8"/><path fill="#294f52" d="M-4 0Q11-39 10-54Q12-34 25 0M6 8h7v14H6z"/></g>`
 const sal=`<rect width="680" height="302" fill="#94cace"/><circle cx="133" cy="84" r="48" fill="#ffdfa0"/>${sky}
 <path fill="#638f9b" d="M0 192L112 119 150 142 265 51 312 95 341 81 416 137 536 92 680 172V302H0"/><path fill="#f5f0da" d="M196 106L265 51 312 95 281 83 274 95 252 78 227 104 238 82M505 105l31-13 40 23-42-11-11 12z"/>
 <path fill="#357473" d="M0 173L150 124 239 159 372 117 450 154 680 134V242H0"/>
 <path fill="#225054" d="M280 210L395 146 497 114 615 138 680 198V258H305"/>
 <g fill="#fff0c8"><path d="M403 148v-31h21v-13h34V83h20v19h27V71h47v44h32V99h19v46z"/><path fill="#54656a" d="M402 117l12-10 11 10M455 83l13-14 13 14M499 72l13-12h35l10 12M580 100l14-11 13 11"/><path stroke="#796b60" stroke-width="8" stroke-dasharray="4 10" d="M515 87h35M419 126h143"/></g>
 ${town(12,227,17,['#f2af74','#f4d6a8','#fcebc6'])}${spire(245,156,1.05)}${spire(350,158,.96)}
 <path fill="#f9e5be" d="M261 218v-74h78v74z"/><path fill="#28756c" d="M256 151q0-33 37-45l7-24 7 24q35 10 36 45z"/>
 ${town(-14,255,18,['#f4c796','#f5e5c8','#e7b376'])}
 <path fill="#46a7aa" d="M0 246h680v56H0z"/><path stroke="#bee7d5" stroke-width="3" d="M106 264h252m-203 11h128m50 6h234m-359 14h119m133-33h106"/>
 ${trees(-5,276,6,'#1f4e51')}${trees(600,288,6,'#285957')}<path fill="#163e42" d="M0 258l246 44H0M680 251l-222 51h222"/>`

 // Madrid: a five-opening gate at dusk with the skyline behind.
 const mad=()=>`<rect width="680" height="302" fill="#f3b48a"/><circle cx="548" cy="92" r="52" fill="#fbe3a6"/>${sky}
 <path fill="#d98a6c" d="M0 190L90 158 180 172 300 140 430 168 560 138 680 160V302H0"/><g fill="#a75f55"><path d="M40 210v-74h34v-26h16v26h34v74zM150 210v-52h60v52zM560 210v-96h26v-22h20v22h26v96z"/><path d="M596 92l-1-24h2l1 24z"/></g>
 ${town(-10,232,17,['#f6cfa0','#eaa877','#fbe4c1'])}
 <path fill="#b9744d" d="M0 240Q340 214 680 240V302H0z"/><ellipse cx="340" cy="272" rx="262" ry="22" fill="#5c7c58"/>
 <g><path fill="#f7ead2" d="M150 118h380v146H150z"/><path fill="#fff6e4" d="M262 82h156v36H262z"/><path fill="#e2cda9" d="M142 110h396v10H142zM254 76h172v8H254z"/><path fill="#fff6e4" d="M286 76q54-44 108 0z"/>
 ${[232,316,400].map(x=>`<path fill="#7d4a45" d="M${x} 264v-74a24 24 0 0 1 48 0v74z"/><path fill="none" stroke="#e2cda9" stroke-width="5" d="M${x} 264v-74a24 24 0 0 1 48 0v74"/>`).join('')}${[168,474].map(x=>`<path fill="#7d4a45" d="M${x} 264v-70h38v70z"/><path fill="#e2cda9" d="M${x-4} 188h46v7h-46z"/>`).join('')}
 ${[152,212,222,288,302,372,386,456,464,518].map(x=>`<path fill="#fffaf0" d="M${x} 126h9v138h-9z"/><path fill="#d6bd95" d="M${x-2} 122h13v6h-13z"/>`).join('')}<path stroke="#c3a57c" stroke-width="3" d="M282 98h116M300 106h80"/><path fill="#c98d5b" d="M334 60h12v-16h-12z"/><circle cx="340" cy="40" r="7" fill="#c98d5b"/></g>
 ${trees(20,300,6,'#274a44')}${trees(566,300,6,'#305a4a')}<path fill="#1f3f3d" d="M0 284Q340 306 680 284V302H0z"/>`
 // Munich: two brick towers with round caps, roofs and the Alps far behind.
 const muc=()=>{
  const tower=x=>`<g transform="translate(${x},0)"><path fill="#b4573c" d="M0 104h44v150H0z"/><path fill="#8f4030" d="M30 104h14v150H30z"/><path fill="#f2d3a8" d="M-3 100h50v7H-3zM-2 150h48v4H-2z"/><path fill="#5d2c27" d="M17 116h10v22H17zM17 164h10v26H17zM17 204h10v26H17z"/><circle cx="22" cy="160" r="0"/><path fill="#5f9c8c" d="M1 100Q-4 68 16 62h12q20 6 15 38z"/><path fill="#437a6e" d="M28 62q20 6 15 38H31q4-24-3-38z"/><path fill="#e7b04c" d="M21 40h3v22h-3z"/><circle cx="22.500" cy="42" r="4.500" fill="#e7b04c"/></g>`
  return `<rect width="680" height="302" fill="#a9cfdc"/><circle cx="560" cy="76" r="42" fill="#fff0c4"/>${sky}
  <path fill="#7f9fb4" d="M0 186L70 132 118 160 196 104 250 148 330 112 392 158 474 98 540 150 610 118 680 168V302H0"/><path fill="#f7f4e6" d="M170 122L196 104 219 123 204 119 194 128zM450 116L474 98 497 117 480 113 470 122z"/>
  <path fill="#4d7a74" d="M0 206Q180 176 350 204T680 192V302H0"/>
  ${town(-6,238,17,['#f4c98d','#fbe8c8','#e59f72'])}
  <path fill="#c66a48" d="M262 176h170v78H262z"/><path fill="#8c3d2d" d="M254 178l22-44h142l24 44z"/><path fill="#5d2c27" d="M282 196h12v44h-12zM312 196h12v44h-12zM342 196h12v44h-12zM372 196h12v44h-12zM402 196h12v44h-12z"/>
  ${tower(206)}${tower(258)}
  ${town(-20,272,18,['#fbe0b2','#eeb27d','#f7efd9'])}
  <path fill="#e9d7b4" d="M0 268h680v34H0z"/><g transform="translate(520,0)"><path stroke="#f8f6ec" stroke-width="7" d="M40 270V120"/><path stroke="#3f7fae" stroke-width="7" stroke-dasharray="10 10" d="M40 270V120"/><path stroke="#3d5a4e" stroke-width="5" d="M12 150h56M18 178h44M22 206h36"/><circle cx="40" cy="116" r="8" fill="#2f6a50"/></g>
  ${trees(612,300,5,'#214f49')}${trees(6,302,4,'#28584f')}`
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 302" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${art==='arches'?seg:art==='alps'?sal:art==='madrid'?mad():art==='munich'?muc():'<rect width="680" height="302" fill="#f5d4a1"/><circle cx="440" cy="120" r="85" fill="#de582b"/><path fill="#18675f" d="M0 200L225 92 471 240 680 170V302H0Z"/>'}</svg>`
}
