// The dots mark monuments. The sketch follows the public streets outside them.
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
 alcazar:'Marqués del Arco → Daoíz → Plaza de la Merced → Plazuela de Juan Guas → Plaza de la Reina Victoria Eugenia'
}
export function segoviaReference(meta,w,order,paths=/*SEGOVIA_PATHS*/null){
 if(!paths||meta.key!=='segovia'||meta.fictional||w.legs?.size)return null
 const id=w.route.id
 const expected=id==='huellas'?['azoguejo','postigo']:id==='agua'?['azoguejo','postigo','mayor']:
   id==='paseo-alcazar'?['azoguejo','postigo','picos','san-martin','corpus','mayor','catedral','alcazar']:null
 if(!expected||![w.preset,w.route.placeIds,order].every(ids=>ids?.length===expected.length&&expected.every((k,i)=>ids[i]===k)))return null
 if(!expected.every(k=>segoviaAnchors[k].every((v,i)=>w.stops[k]?.place.point?.[i]===v)))return null
 const line=id==='agua'?paths.water:id==='huellas'?paths.full.slice(0,paths.postigo+1):paths.full
 const rows=expected.slice(1).map(to=>segoviaStreets[id==='agua'&&to==='mayor'?'agua':to])
 return {id,line,rows}
}

const segoviaCopy={
 es:['Calles del paseo sin GPS','Trazado orientativo, sin comprobar a pie. Sigue las señales de la calle.','En la plaza de Adolfo Suárez, mira al suelo donde empieza Domingo de Soto. Busca una placa de bronce.','El trazo termina en los jardines del Alcázar. Consulta su horario antes de salir.'],
 en:['Streets along the walk · No GPS','Approximate route, not checked on foot. Follow local signs.','In Plaza de Adolfo Suárez, look for a bronze plaque in the pavement where Domingo de Soto begins.','The line ends at the Alcázar gardens. Check their opening hours before you set off.'],
 fr:['Les rues du parcours sans GPS','Tracé indicatif, non vérifié à pied. Suivez la signalisation sur place.','Sur la plaza de Adolfo Suárez, cherchez une plaque de bronze au sol au début de la rue Domingo de Soto.','Le tracé s’arrête aux jardins de l’Alcázar. Vérifiez leurs horaires avant de partir.'],
 de:['Straßenverlauf ohne GPS','Ungefährer Verlauf, noch nicht zu Fuß geprüft. Beachte die Schilder vor Ort.','Suche auf der Plaza de Adolfo Suárez am Anfang der Straße Domingo de Soto nach einer Bronzeplatte im Boden.','Die Linie endet an den Gärten des Alcázar. Prüfe vor dem Aufbruch die Öffnungszeiten.'],
 it:['Le vie del percorso senza GPS','Tracciato indicativo, non verificato a piedi. Segui la segnaletica sul posto.','In Plaza de Adolfo Suárez, cerca una targa di bronzo sul selciato all’inizio di calle Domingo de Soto.','La linea termina ai giardini dell’Alcázar. Controlla gli orari di apertura prima di partire.'],
 pt:['Ruas do passeio sem GPS','Traçado aproximado, ainda sem verificação a pé. Siga a sinalização local.','Na Plaza de Adolfo Suárez, procure uma placa de bronze no chão, no início da rua Domingo de Soto.','A linha termina nos jardins do Alcázar. Consulte os horários antes de sair.']
}
export function streetGuide(ref,lang){
 const [title,note,water,gate]=segoviaCopy[lang]||segoviaCopy.es
 const tip=ref.id==='agua'?water:ref.id==='paseo-alcazar'?gate:''
 const list=ref.rows.map((streets,i)=>
   `<li><b>${i+1} → ${i+2}</b><span lang="es">${streets}</span></li>`).join('')
 return `<details class="street-guide"><summary>${title}</summary><small>${note}</small>${tip?'<p>'+tip+'</p>':''}<ol>${list}</ol></details>`
}
