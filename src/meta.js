import {escapeHtml} from './http.js'

// Fixed words of the server-rendered pages. Like the published addresses, they do not come from D1.
export const TEXT = {
  es: {
    lead: 'Paseos a pie con historias, leyendas y sus fuentes.', locale: 'es_ES',
    beta: 'Esta guía está en pruebas y puede cambiar.',
    cityTitle: city => `Qué ver en ${city} a pie`,
    counts: (walks, places) => `${walks} paseos, ${places} lugares. Gratis y sin registro.`,
    walks: 'Paseos', places: 'Lugares', openMap: 'Abrir el mapa', onMap: 'Ver en el mapa', sources: 'Fuentes',
    startWalk: 'Empezar el paseo', unchecked: 'Sin comprobar en la calle',
    legend: 'Leyenda', observation: 'Para mirar', history: 'Historia',
    aboutTitle: 'Cómo se hace esta guía',
    aboutBody: 'Los textos citan sus fuentes. El recorrido no se ha comprobado todavía en la calle.'
  },
  en: {
    lead: 'Walking tours with stories, legends and their sources.', locale: 'en_GB',
    beta: 'This guide is being tested and may change.',
    cityTitle: city => `What to see in ${city} on foot`,
    counts: (walks, places) => `${walks} walks, ${places} places. Free, no sign-up.`,
    walks: 'Walks', places: 'Places', openMap: 'Open the map', onMap: 'See it on the map', sources: 'Sources',
    startWalk: 'Start the walk', unchecked: 'Not checked on foot',
    legend: 'Legend', observation: 'Something to look at', history: 'History',
    aboutTitle: 'How this guide is made',
    aboutBody: 'The texts cite their sources. The route has not been checked on foot yet.'
  },
  fr: {
    lead: 'Des promenades à pied avec des histoires, des légendes et leurs sources.', locale: 'fr_FR',
    beta: 'Guide en test, il peut encore changer.',
    cityTitle: city => `Que voir à ${city} à pied`,
    counts: (walks, places) => `${walks} promenades, ${places} lieux. Gratuit et sans inscription.`,
    walks: 'Promenades', places: 'Lieux', openMap: 'Ouvrir la carte', onMap: 'Voir sur la carte', sources: 'Sources',
    startWalk: 'Commencer la promenade', unchecked: 'Non vérifié sur place',
    legend: 'Légende', observation: 'À observer', history: 'Histoire',
    aboutTitle: 'Comment ce guide est fait',
    aboutBody: 'Les textes citent leurs sources. Le parcours n’a pas encore été vérifié sur place.'
  },
  de: {
    lead: 'Stadtspaziergänge mit Geschichten, Legenden und ihren Quellen.', locale: 'de_DE',
    beta: 'Noch im Test, Änderungen möglich.',
    cityTitle: city => `${city} zu Fuß: Was es zu sehen gibt`,
    counts: (walks, places) => `${walks} Spaziergänge, ${places} Orte. Kostenlos und ohne Anmeldung.`,
    walks: 'Spaziergänge', places: 'Orte', openMap: 'Karte öffnen', onMap: 'Auf der Karte ansehen', sources: 'Quellen',
    startWalk: 'Spaziergang starten', unchecked: 'Nicht vor Ort geprüft',
    legend: 'Legende', observation: 'Zum Hinschauen', history: 'Geschichte',
    aboutTitle: 'So entsteht dieser Stadtführer',
    aboutBody: 'Die Texte nennen ihre Quellen. Der Weg wurde noch nicht vor Ort geprüft.'
  },
  it: {
    lead: 'Passeggiate a piedi con storie, leggende e le loro fonti.', locale: 'it_IT',
    beta: 'Guida in prova, può ancora cambiare.',
    cityTitle: city => `Cosa vedere a ${city} a piedi`,
    counts: (walks, places) => `${walks} passeggiate, ${places} luoghi. Gratis e senza registrazione.`,
    walks: 'Passeggiate', places: 'Luoghi', openMap: 'Apri la mappa', onMap: 'Vedi sulla mappa', sources: 'Fonti',
    startWalk: 'Inizia la passeggiata', unchecked: 'Non verificato sul posto',
    legend: 'Leggenda', observation: 'Da guardare', history: 'Storia',
    aboutTitle: 'Come nasce questa guida',
    aboutBody: 'I testi citano le fonti. Il percorso non è ancora stato controllato sul posto.'
  },
  pt: {
    lead: 'Passeios a pé com histórias, lendas e as suas fontes.', locale: 'pt_PT',
    beta: 'Guia em testes, ainda pode mudar.',
    cityTitle: city => `O que ver em ${city} a pé`,
    counts: (walks, places) => `${walks} passeios, ${places} lugares. Grátis e sem registo.`,
    walks: 'Passeios', places: 'Lugares', openMap: 'Abrir o mapa', onMap: 'Ver no mapa', sources: 'Fontes',
    startWalk: 'Começar o passeio', unchecked: 'Não verificado no local',
    legend: 'Lenda', observation: 'Para observar', history: 'História',
    aboutTitle: 'Como é feito este guia',
    aboutBody: 'Os textos citam as fontes. O percurso ainda não foi verificado no terreno.'
  }
}

// The beta notice of every public page. It is written into the HTML, so it shows without JavaScript or D1.
export const betaBanner = lang => `<div class="beta-banner" role="note"><strong>Beta</strong> · ${escapeHtml(TEXT[lang].beta)}</div>`

// One line down to 320px. The desktop guide subtracts --beta-h from the screen so the map still fits.
export const BETA_CSS = ':root{--beta-h:28px}html{scroll-padding-top:var(--beta-h)}'
  + '.beta-banner{position:sticky;top:0;z-index:9;box-sizing:border-box;min-height:var(--beta-h);padding:4px 8px;'
  + 'background:#e9eceb;color:#17211e;border-bottom:1px solid #d5dbd8;font:400 13px/19px Barlow,system-ui,sans-serif;text-align:center}'
  + '.beta-banner strong{color:#1d4e9e;font-weight:600}'

// Cities with their own picture for link previews in apps/site/img; any other uses the general one.
const PICTURED = new Map([['segovia','arches'], ['salzburgo','alps'], ['madrid','madrid'], ['munich','munich']])
export const shareImage = cityId => `/img/${PICTURED.get(cityId) || 'neutral'}.jpg`

export const manifestPath = lang => lang === 'es' ? '/manifest.webmanifest' : `/manifest.webmanifest?lang=${lang}`

export const iconLinks = lang => `<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/img/icono.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="${manifestPath(lang)}">`

// Open Graph and Twitter need absolute addresses: base is OT_SITE, or the address that was asked for.
export function socialTags({brand, lang, title, description, base, path, image = shareImage()}) {
  const meta = (kind, name, value) => `<meta ${kind}="${name}" content="${escapeHtml(value)}">`
  const og = (name, value) => meta('property', 'og:' + name, value)
  return og('site_name', brand) + og('title', title) + og('description', description) + og('type', 'website')
    + og('url', base + path) + og('image', base + image) + og('locale', TEXT[lang].locale)
    + meta('name', 'twitter:card', 'summary_large_image')
}

export function manifest(cfg, lang) {
  return {
    name: cfg.brand,
    short_name: cfg.brand,
    description: TEXT[lang].lead,
    lang,
    start_url: lang === 'es' ? '/' : `/${lang}/`,
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [192, 512].map(size => ({src: `/img/icono-${size}.png`, sizes: `${size}x${size}`, type: 'image/png'}))
  }
}
