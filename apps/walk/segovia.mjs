// The catalog locates the monument. The prepared walk and GPS use its outdoor stop.
// Freeze the reviewed anchors so a moved stop or a new order invalidates the sketch.
const segoviaAnchors={
 azoguejo:[-4.118131,40.947847],postigo:[-4.11835,40.94851],picos:[-4.12058,40.947996],
 'san-martin':[-4.121919,40.948958],corpus:[-4.123722,40.949417],mayor:[-4.123978,40.950297],
 catedral:[-4.125623,40.950181],alcazar:[-4.1325,40.9525]
}
const segoviaStreets={
 postigo:'Escaleras de Santa Columba → Postigo del Consuelo',
 agua:'Travesía del Mirador → Obispo Gandásegui → Conde Gazzola → Plaza de Adolfo Suárez → Domingo de Soto → Plaza de la Reina Doña Juana → Cronista Ildefonso Rodríguez → Plaza del Doctor Laguna → Plaza de los Huertos → Colón → Plaza de la Rubia → Cronista Lecea → Plaza Mayor',
 picos:'Travesía del Mirador → Obispo Gandásegui → Juan Bravo, 33',
 'san-martin':'Juan Bravo → Plaza de Medina del Campo',
 corpus:'Juan Bravo → Plaza del Corpus',
 mayor:'Isabel la Católica → Plaza Mayor',
 catedral:'Plaza Mayor → Marqués del Arco → Puerta de San Frutos',
 alcazar:'Marqués del Arco → Plaza de la Merced → Daoíz → Plazuela de Juan Guas → Plaza de la Reina Victoria Eugenia'
}
const segoviaPaths=/*SEGOVIA_PATHS*/null
export function segoviaReference(meta,w,order,paths=segoviaPaths){
 if(!paths||meta.key!=='segovia'||meta.fictional||w.legs?.size)return null
 const id=w.route.id
 const expected=id==='huellas'?['azoguejo','postigo']:id==='agua'?['azoguejo','postigo','mayor']:
   id==='paseo-alcazar'?['azoguejo','postigo','picos','san-martin','corpus','mayor','catedral','alcazar']:null
 if(!expected||![w.preset,w.route.placeIds,order].every(ids=>ids?.length===expected.length&&expected.every((k,i)=>ids[i]===k)))return null
 if(!expected.every(k=>segoviaAnchors[k].every((v,i)=>w.stops[k]?.place.point?.[i]===v)))return null
 const line=id==='agua'?paths.water:id==='huellas'?paths.full.slice(0,paths.postigo+1):paths.full
 const rows=expected.slice(1).map(to=>segoviaStreets[id==='agua'&&to==='mayor'?'agua':to])
 // Use the very same points as the route export for directions, the pin and arrival detection.
 const pins=Object.fromEntries(expected.map(k=>[k,paths.full[paths.indexes[k]]]))
 const back=id==='paseo-alcazar'?paths.back:id==='agua'?paths.back.slice(paths.square):[...line].reverse()
 return {id,line,rows,pins,back,square:id==='paseo-alcazar'?paths.square:0}
}

// One-way distances and five-minute rounding match the printed route choices.
const previewCopy={
 es:['Ida a 3 km/h con paradas','Escaleras hasta el Postigo','Paradas y accesibilidad'],
 en:['One way at 3 km/h, including stops','Steps up to the Postigo','Stops and accessibility'],
 fr:['Aller à 3 km/h, pauses comprises','Escaliers pour monter au Postigo','Étapes et accessibilité'],
 de:['Hinweg mit 3 km/h und Pausen','Treppen hinauf zum Postigo','Stationen und Barrierefreiheit'],
 it:['Andata a 3 km/h, soste comprese','Scale per salire al Postigo','Tappe e accessibilità'],
 pt:['Ida a 3 km/h com paragens','Escadas até ao Postigo','Paragens e acessibilidade']
}
export function segoviaPreview(meta,w,lang,paths=segoviaPaths){
 const ref=segoviaReference(meta,w,w.preset,paths)
 if(!ref)return null
 const meters={huellas:120,agua:700,'paseo-alcazar':1500}[ref.id]
 const dwell=w.preset.reduce((n,id)=>n+w.stops[id].place.dwellMin,0)
 const minutes=5*Math.ceil((dwell+meters*60/3000)/5)
 const [pace,stairs,more]=previewCopy[lang]||previewCopy.es
 return {meters,minutes,pace,stairs,more}
}

const segoviaCopy={
 es:['Calles del paseo sin GPS','Trazado orientativo, sin comprobar a pie. Sigue las señales de la calle.','En la plaza de Adolfo Suárez, mira al suelo donde empieza Domingo de Soto. Busca una placa de bronce.','El trazo termina en los jardines del Alcázar. Consulta su horario antes de salir.'],
 en:['Streets along the walk · No GPS','Approximate route, not checked on foot. Follow local signs.','In Plaza de Adolfo Suárez, look for a bronze plaque in the pavement where Domingo de Soto begins.','The line ends at the Alcázar gardens. Check their opening hours before you set off.'],
 fr:['Les rues du parcours sans GPS','Tracé indicatif, non vérifié à pied. Suivez la signalisation sur place.','Sur la plaza de Adolfo Suárez, cherchez une plaque de bronze au sol au début de la rue Domingo de Soto.','Le tracé s’arrête aux jardins de l’Alcázar. Vérifiez leurs horaires avant de partir.'],
 de:['Straßenverlauf ohne GPS','Ungefährer Verlauf, noch nicht zu Fuß geprüft. Beachte die Schilder vor Ort.','Suche auf der Plaza de Adolfo Suárez am Anfang der Straße Domingo de Soto nach einer Bronzeplatte im Boden.','Die Linie endet an den Gärten des Alcázar. Prüfe vor dem Aufbruch die Öffnungszeiten.'],
 it:['Le vie del percorso senza GPS','Tracciato indicativo, non verificato a piedi. Segui la segnaletica sul posto.','In Plaza de Adolfo Suárez, cerca una targa di bronzo sul selciato all’inizio di calle Domingo de Soto.','La linea termina ai giardini dell’Alcázar. Controlla gli orari di apertura prima di partire.'],
 pt:['Ruas do passeio sem GPS','Traçado aproximado, ainda sem verificação a pé. Siga a sinalização local.','Na Plaza de Adolfo Suárez, procure uma placa de bronze no chão, no início da rua Domingo de Soto.','A linha termina nos jardins do Alcázar. Consulte os horários antes de sair.']
}
// The last marker is inside the gardens. Give the alternative before the final leg.
const gardenAccess={
 es:'El Alcázar no tiene consigna. En los jardines no se admiten mascotas, salvo perros guía. Si no entras, vuelve desde la plazuela de Juan Guas por Daoíz.',
 en:'There is no luggage storage at the Alcázar. Pets are not allowed in the gardens, except for guide dogs. If you stay outside, head back from Plazuela de Juan Guas along Daoíz.',
 fr:'Pas de consigne à l’Alcázar. Les animaux de compagnie ne sont pas admis dans les jardins, à l’exception des chiens guides. Si vous restez à l’extérieur, repartez de la Plazuela de Juan Guas par la rue Daoíz.',
 de:'Im Alcázar gibt es keine Gepäckaufbewahrung. Im Garten sind Haustiere nicht erlaubt. Blindenführhunde dürfen mit hinein. Wenn du draußen bleibst, geh von der Plazuela de Juan Guas über die Calle Daoíz zurück.',
 it:'All’Alcázar non c’è un deposito bagagli. Nei giardini non sono ammessi animali domestici, tranne i cani guida. Se resti fuori, torna dalla Plazuela de Juan Guas lungo la calle Daoíz.',
 pt:'O Alcázar não tem depósito de bagagem. Os jardins não admitem animais de companhia, exceto cães-guia. Se ficar no exterior, regresse a partir da Plazuela de Juan Guas pela rua Daoíz.'
}
export function streetGuide(ref,lang,current){
 const [title,note,water,gate]=segoviaCopy[lang]||segoviaCopy.es
 const tip=ref.id==='agua'?water:ref.id==='paseo-alcazar'?gate:''
 const list=ref.rows.map((streets,i)=>
   `<li><b>${i+1} → ${i+2}</b><span lang="es">${streets}</span></li>`).join('')
 const outside=ref.id==='paseo-alcazar'&&(current==='catedral'||current==='alcazar')
 const access=outside?`<p class="access">${gardenAccess[lang]||gardenAccess.es} <a href="https://www.alcazardesegovia.com/" hreflang="es" target="_blank" rel="noopener noreferrer">Alcázar de Segovia ↗</a></p>`:''
 return access+`<details class="street-guide"><summary>${title}</summary><small>${note}</small>${tip?'<p>'+tip+'</p>':''}<ol>${list}</ol></details>`
}


// Return directions are part of the reader, independent of GPS and online routing.
const returnWords={
 es:['Volver al Azoguejo','Baja por las escaleras de Santa Columba hasta los arcos.',
   'Sal de los jardines. Desde la plazuela de Juan Guas, sigue Daoíz hasta la plaza de la Merced. Toma Marqués del Arco, junto a la Catedral.',
   'Sal por Isabel la Católica. En la plaza del Corpus sigue cuesta abajo por Juan Bravo y Cervantes hasta los arcos.',
   'Para ir a Guiomar, pasa bajo los arcos y busca Acueducto 3. Para la estación de autobuses, sigue la avenida del Acueducto.'],
 en:['Back to the Azoguejo','Go down the Santa Columba steps to the arches.',
   'Leave the gardens. From Plazuela de Juan Guas, follow Daoíz to Plaza de la Merced. Take Marqués del Arco past the cathedral.',
   'Leave via Isabel la Católica. At Plaza del Corpus, follow Juan Bravo and Cervantes downhill to the arches.',
   'For Guiomar station, go under the arches to Acueducto 3. For the coach station, follow Avenida del Acueducto.'],
 fr:['Retour à l’Azoguejo','Descendez les marches de Santa Columba jusqu’aux arches.',
   'Sortez des jardins. Depuis la plazuela de Juan Guas, prenez Daoíz jusqu’à la plaza de la Merced. Suivez Marqués del Arco le long de la cathédrale.',
   'Empruntez Isabel la Católica. À la plaza del Corpus, descendez par Juan Bravo puis Cervantes jusqu’aux arches.',
   'Pour la gare de Guiomar, passez sous les arches jusqu’à Acueducto 3. Pour la gare routière, suivez l’avenida del Acueducto.'],
 de:['Zurück zur Plaza del Azoguejo','Geh die Treppe Santa Columba bis zu den Bögen hinunter.',
   'Verlasse den Garten. Geh von der Plazuela de Juan Guas über die Calle Daoíz bis zur Plaza de la Merced. Folge der Calle Marqués del Arco an der Kathedrale entlang.',
   'Verlasse den Platz über die Calle Isabel la Católica. Geh ab der Plaza del Corpus über Juan Bravo und Cervantes bergab bis zu den Bögen.',
   'Zum Bahnhof Guiomar gehst du unter den Bögen zur Haltestelle Acueducto 3. Zum Busbahnhof folgst du der Avenida del Acueducto.'],
 it:['Tornare a Plaza del Azoguejo','Scendi la scalinata di Santa Columba fino agli archi.',
   'Esci dai giardini. Dalla plazuela de Juan Guas segui Daoíz fino a plaza de la Merced. Prendi Marqués del Arco lungo la cattedrale.',
   'Esci da Isabel la Católica. Da plaza del Corpus scendi per Juan Bravo e Cervantes fino agli archi.',
   'Per la stazione di Guiomar passa sotto gli archi fino ad Acueducto 3. Per l’autostazione segui avenida del Acueducto.'],
 pt:['Voltar à Plaza del Azoguejo','Desça as escadas de Santa Columba até aos arcos.',
   'Saia dos jardins. Na plazuela de Juan Guas, siga pela rua Daoíz até à plaza de la Merced. Continue pela rua Marqués del Arco junto à catedral.',
   'Saia pela rua Isabel la Católica. Na plaza del Corpus, desça por Juan Bravo e Cervantes até aos arcos.',
   'Para a estação de Guiomar, passe por baixo dos arcos até Acueducto 3. Para a estação de autocarros, siga pela avenida del Acueducto.']
}

function returnMap(route,stops){
 // Same Mercator frame as the offline map. Fit the part that the walker needs.
 const merc=lat=>Math.asinh(Math.tan(lat*Math.PI/180))
 const top=merc(40.95465),scale=996/(top-merc(40.9457))
 const xy=([lon,lat])=>[Math.round(1644*(lon+4.1353)/.0195),Math.round((top-merc(lat))*scale)]
 const points=route.map(xy)
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 const left=Math.min(...xs),right=Math.max(...xs),up=Math.min(...ys),down=Math.max(...ys)
 const width=Math.max(right-left,(down-up)*1.75,280)*1.24
 const box=[(left+right-width)/2,(up+down-width/1.75)/2,width,width/1.75]
 const size=width/22
 const pins=stops.map((p,i)=>{
   const [x,y]=xy(p)
   return `<g transform="translate(${x} ${y})"><circle r="${size}" stroke="white" stroke-width="${size*.14}" fill="#114f40"/><text y="${size*.43}" text-anchor="middle" fill="white" font-size="${size*1.25}" font-weight="bold">${i+1}</text></g>`
 }).join('')
 return `<svg viewBox="${box.join(' ')}" aria-hidden="true">
 <image href="/img/segovia-centro.svg" width="1644" height="996"/>
 <polyline points="${points.join(' ')}" stroke-linejoin="round" fill="none" stroke="#12684f" stroke-width="${size*.32}"/>
 ${pins}</svg>`
}

export function returnGuide(ref,lang){
 const [title,steps,castle,square,station]=returnWords[lang]||returnWords.es
 const note=(segoviaCopy[lang]||segoviaCopy.es)[1]
 const rows=[],pins=[]
 if(ref.id==='huellas'){
   rows.push(['Postigo del Consuelo',steps])
   pins.push(ref.back[0])
 }else{
   if(ref.id==='paseo-alcazar'){
     rows.push(['Alcázar',castle])
     pins.push(ref.back[0])
   }
   rows.push(['Plaza Mayor',square])
   pins.push(ref.back[ref.square])
 }
 rows.push(['Azoguejo',station])
 pins.push(ref.back.at(-1))
 const minutes=ref.id==='huellas'?5:ref.id==='agua'?15:30
 const list=rows.map(([name,body],i)=>`<li><b>${i+1}</b><span><strong lang="es">${name}</strong><br>${body}</span></li>`).join('')
 return `<details class="street-guide return-guide"><summary>${title} · ${minutes} min</summary>
 <small>${rows[0][0]} → Azoguejo · 3 km/h</small>
 ${returnMap(ref.back,pins)}
 <small>© OpenStreetMap contributors · ODbL</small>
 <ol>${list}</ol><small>${note}</small></details>`
}
