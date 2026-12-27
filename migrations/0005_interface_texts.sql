-- Interface texts for the translated shell, the account window and the account and translation pages.
-- For databases seeded earlier. INSERT OR IGNORE keeps any wording already edited in D1, so it is safe
-- to run again. On an empty database these statements do nothing and the seed brings the texts.
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Vistas', 'Views'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Modo guía', 'Guide mode'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Selección de destino', 'Choose a destination'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Plano ilustrado', 'Illustrated plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Mapa. Muévelo con las flechas', 'Map. Move it with the arrow keys'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Mi plan', 'My plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Navegación', 'Navigation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Plano ficticio · Sin navegación', 'Fictional plan · No navigation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Cuaderno de viaje', 'Travel notebook'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Buscar lugares', 'Search places'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Tema', 'Topic'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Periodo', 'Period'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Hay una edición corregida de esta guía.', 'There is a corrected edition of this guide.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Actualizar', 'Update'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Activa JavaScript para abrir la guía interactiva.', 'Turn on JavaScript to open the interactive guide.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No se ha podido abrir la guía', 'The guide could not be opened'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Comprueba la conexión y recarga.', 'Check your connection and reload.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Crear cuenta', 'Create account'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Entrar', 'Sign in'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'El paseo preparado sigue siendo libre. La cuenta sirve para personalizar y sincronizar tu plan.', 'The prepared walk stays free. The account lets you customise and sync your plan.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Correo', 'Email'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Contraseña', 'Password'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Mínimo 10 caracteres.', 'At least 10 characters.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Invitación', 'Invitation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Lista de espera', 'Waiting list'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Tengo invitación', 'I have an invitation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Seguir sin personalizar', 'Continue without customising'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No se pudo entrar', 'Could not sign in'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Sesión abierta', 'Signed in'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Demasiados intentos. Prueba más tarde.', 'Too many attempts. Try later.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Ese correo ya tiene cuenta', 'That email already has an account'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Correo o contraseña incorrectos', 'Wrong email or password'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Correo o contraseña no válidos', 'Invalid email or password'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Hace falta una invitación', 'An invitation is required'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Invitación no válida', 'Invalid invitation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Las cuentas no están disponibles', 'Accounts are not available'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Error interno', 'Internal error'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Salir · {0}', 'Sign out · {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'cuenta', 'account'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', '{0} min a pie', '{0} min on foot'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Quiero ir', 'Want to go'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Calles no disponibles aquí', 'Streets not available here'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Has abierto la guía como un archivo suelto. Las calles solo se cargan desde una dirección web segura. Los puntos y los textos funcionan igual.', 'You opened the guide as a loose file. Streets only load from a secure web address. Points and texts work all the same.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'En mi plan', 'In my plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Quitar {0}', 'Remove {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Añadir {0}', 'Add {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', '{0} parada', '{0} stop'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', '{0} paradas', '{0} stops'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Orden de visita sugerido. Sin tramos verificados. Al quitar un lugar conservas su progreso.', 'Suggested visiting order. No checked legs. Removing a place keeps its progress.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Subir {0}', 'Move {0} up'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Bajar {0}', 'Move {0} down'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Añadir lugares', 'Add places'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Orden original', 'Original order'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'El orden original recupera la selección del preset sin borrar visitas.', 'The original order restores the places of the prepared walk without deleting visits.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Reiniciar progreso', 'Reset progress'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Añadir al plan', 'Add to plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Sin hitos', 'No milestones'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Fuera de tu plan', 'Not in your plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Explorar todos los lugares', 'Explore all places'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Quitado del plan', 'Removed from plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Añadido al plan', 'Added to plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No se pudo actualizar el guardado. Puede quedar una copia anterior. Seguimos en memoria.', 'Could not update the saved copy. An earlier copy may remain. We carry on in memory.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Déjanos tu correo. Te avisaremos si se abre el alta por invitación.', 'Leave us your email. We will tell you if invitation sign-up opens.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Quiero apuntarme.', 'I want to join.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Estás en la lista.', 'You are on the list.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No se pudo apuntar', 'Could not sign you up'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Tu copia es de una edición anterior', 'Your copy is from an earlier edition'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'El contenido de {0} se ha actualizado desde que guardaste este plan.', 'The content for {0} has been updated since you saved this plan.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Puedes recuperar tu plan: {0} y {1}, en su orden.', 'You can get your plan back: {0} and {1}, in order.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', '{0} visita', '{0} visit'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', '{0} visitas', '{0} visits'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', '{0} lugar ya no está disponible.', '{0} place is no longer available.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', '{0} lugares ya no están disponibles.', '{0} places are no longer available.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Recuperar mi plan', 'Get my plan back'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Ahora no', 'Not now'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Si no la recuperas, la copia anterior se conserva hasta que caduque.', 'If you do not restore it, the earlier copy is kept until it expires.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Plan recuperado y guardado.', 'Plan restored and saved.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Plan recuperado solo en memoria. No se pudo guardar.', 'Plan restored in memory only. It could not be saved.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'El progreso guardado caducó.', 'The saved progress has expired.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No se pudo leer el progreso. Seguimos en memoria.', 'Could not read your progress. We carry on in memory.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Errores', 'Errors'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Repetir', 'Again'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Cuenta', 'Account'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', '← Volver a la guía', '← Back to the guide'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'El paseo libre no necesita cuenta. Entra para tener tus favoritos y planes en todos tus dispositivos.', 'The free walk needs no account. Sign in to have your favourites and plans on all your devices.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Comprobando la sesión…', 'Checking your session…'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Salir', 'Sign out'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Todavía no has guardado ningún lugar. Pulsa «♡ Quiero ir» en la guía.', 'You have not saved any places yet. Tap “♡ Want to go” in the guide.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Invitación (solo para crear la cuenta)', 'Invitation (only to create the account)'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No hay conexión con el servidor. Inténtalo de nuevo.', 'No connection to the server. Try again.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Sesión iniciada como {0}', 'Signed in as {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No has iniciado sesión.', 'You are not signed in.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No se han podido cargar tus favoritos. Recarga para probar otra vez.', 'Could not load your favourites. Reload to try again.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Escribe un correo válido.', 'Enter a valid email.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'La contraseña necesita al menos 10 caracteres.', 'The password needs at least 10 characters.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'La contraseña no puede pasar de 200 caracteres.', 'The password cannot be longer than 200 characters.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Para crear la cuenta hace falta una invitación.', 'You need an invitation to create the account.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Demasiados intentos. Prueba de nuevo en {0} minuto.', 'Too many attempts. Try again in {0} minute.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Demasiados intentos. Prueba de nuevo en {0} minutos.', 'Too many attempts. Try again in {0} minutes.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No se ha podido completar (error {0}).', 'Could not complete the request (error {0}).'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Traducir', 'Translate'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'El borrador se queda en este navegador. Al enviarlo entra en el buzón para revisión.', 'The draft stays in this browser. When you send it, it goes to the inbox for review.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Ciudad', 'City'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Interfaz', 'Interface'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Cargar', 'Load'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'El texto es mío y permito que se revise.', 'The text is mine and I allow it to be reviewed.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Gracias. Lo leeremos.', 'Thank you. We will read it.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No se pudo enviar', 'Could not send'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Vistas', 'Ansichten'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Modo guía', 'Führungsmodus'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Selección de destino', 'Zielauswahl'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Plano ilustrado', 'Illustrierter Plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Mapa. Muévelo con las flechas', 'Karte. Mit den Pfeiltasten verschieben'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Mi plan', 'Mein Plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Navegación', 'Navigation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Plano ficticio · Sin navegación', 'Fiktiver Plan · Keine Navigation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Cuaderno de viaje', 'Reisenotizbuch'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Buscar lugares', 'Orte suchen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Tema', 'Thema'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Periodo', 'Epoche'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Hay una edición corregida de esta guía.', 'Es gibt eine korrigierte Ausgabe dieses Führers.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Actualizar', 'Aktualisieren'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Activa JavaScript para abrir la guía interactiva.', 'Aktiviere JavaScript, um den interaktiven Führer zu öffnen.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No se ha podido abrir la guía', 'Der Führer konnte nicht geöffnet werden'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Comprueba la conexión y recarga.', 'Prüfe die Verbindung und lade neu.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Crear cuenta', 'Konto erstellen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Entrar', 'Anmelden'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'El paseo preparado sigue siendo libre. La cuenta sirve para personalizar y sincronizar tu plan.', 'Der vorbereitete Spaziergang bleibt frei. Mit dem Konto kannst du deinen Plan anpassen und synchronisieren.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Correo', 'E-Mail'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Contraseña', 'Passwort'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Mínimo 10 caracteres.', 'Mindestens 10 Zeichen.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Invitación', 'Einladung'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Lista de espera', 'Warteliste'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Tengo invitación', 'Ich habe eine Einladung'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Seguir sin personalizar', 'Ohne Anpassen weitermachen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No se pudo entrar', 'Anmeldung nicht möglich'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Sesión abierta', 'Angemeldet'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Demasiados intentos. Prueba más tarde.', 'Zu viele Versuche. Versuche es später.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Ese correo ya tiene cuenta', 'Zu dieser E-Mail gibt es schon ein Konto'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Correo o contraseña incorrectos', 'E-Mail oder Passwort falsch'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Correo o contraseña no válidos', 'E-Mail oder Passwort ungültig'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Hace falta una invitación', 'Du brauchst eine Einladung'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Invitación no válida', 'Ungültige Einladung'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Las cuentas no están disponibles', 'Konten sind nicht verfügbar'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Error interno', 'Interner Fehler'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Salir · {0}', 'Abmelden · {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'cuenta', 'Konto'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', '{0} min a pie', '{0} Min. zu Fuß'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Quiero ir', 'Will ich sehen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Calles no disponibles aquí', 'Straßen hier nicht verfügbar'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Has abierto la guía como un archivo suelto. Las calles solo se cargan desde una dirección web segura. Los puntos y los textos funcionan igual.', 'Du hast den Führer als einzelne Datei geöffnet. Straßen werden nur von einer sicheren Webadresse geladen. Punkte und Texte funktionieren trotzdem.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'En mi plan', 'In meinem Plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Quitar {0}', '{0} entfernen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Añadir {0}', '{0} hinzufügen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', '{0} parada', '{0} Halt'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', '{0} paradas', '{0} Halte'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Orden de visita sugerido. Sin tramos verificados. Al quitar un lugar conservas su progreso.', 'Vorgeschlagene Reihenfolge. Keine geprüften Wegstücke. Entfernst du einen Ort, bleibt sein Fortschritt erhalten.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Subir {0}', '{0} nach oben'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Bajar {0}', '{0} nach unten'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Añadir lugares', 'Orte hinzufügen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Orden original', 'Ursprüngliche Reihenfolge'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'El orden original recupera la selección del preset sin borrar visitas.', 'Die ursprüngliche Reihenfolge stellt die Orte des vorbereiteten Spaziergangs wieder her, ohne Besuche zu löschen.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Reiniciar progreso', 'Fortschritt zurücksetzen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Añadir al plan', 'Zum Plan hinzufügen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Sin hitos', 'Keine Meilensteine'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Fuera de tu plan', 'Nicht in deinem Plan'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Explorar todos los lugares', 'Alle Orte entdecken'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Quitado del plan', 'Aus dem Plan entfernt'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Añadido al plan', 'Zum Plan hinzugefügt'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No se pudo actualizar el guardado. Puede quedar una copia anterior. Seguimos en memoria.', 'Die gespeicherte Kopie konnte nicht aktualisiert werden. Vielleicht bleibt eine ältere Kopie. Es geht im Arbeitsspeicher weiter.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Déjanos tu correo. Te avisaremos si se abre el alta por invitación.', 'Hinterlasse deine E-Mail. Wir melden uns, wenn die Anmeldung per Einladung öffnet.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Quiero apuntarme.', 'Ich möchte auf die Liste.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Estás en la lista.', 'Du stehst auf der Liste.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No se pudo apuntar', 'Eintragen nicht möglich'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Tu copia es de una edición anterior', 'Deine Kopie stammt aus einer älteren Ausgabe'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'El contenido de {0} se ha actualizado desde que guardaste este plan.', 'Die Inhalte zu {0} wurden aktualisiert, seit du diesen Plan gespeichert hast.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Puedes recuperar tu plan: {0} y {1}, en su orden.', 'Du kannst deinen Plan zurückholen: {0} und {1}, in der richtigen Reihenfolge.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', '{0} visita', '{0} Besuch'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', '{0} visitas', '{0} Besuche'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', '{0} lugar ya no está disponible.', '{0} Ort ist nicht mehr verfügbar.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', '{0} lugares ya no están disponibles.', '{0} Orte sind nicht mehr verfügbar.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Recuperar mi plan', 'Meinen Plan zurückholen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Ahora no', 'Jetzt nicht'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Si no la recuperas, la copia anterior se conserva hasta que caduque.', 'Wenn du sie nicht zurückholst, bleibt die ältere Kopie bis zum Ablauf erhalten.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Plan recuperado y guardado.', 'Plan zurückgeholt und gespeichert.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Plan recuperado solo en memoria. No se pudo guardar.', 'Plan nur im Arbeitsspeicher zurückgeholt. Speichern nicht möglich.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'El progreso guardado caducó.', 'Der gespeicherte Fortschritt ist abgelaufen.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No se pudo leer el progreso. Seguimos en memoria.', 'Der Fortschritt konnte nicht gelesen werden. Es geht im Arbeitsspeicher weiter.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Errores', 'Fehler'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Repetir', 'Noch einmal'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Cuenta', 'Konto'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', '← Volver a la guía', '← Zurück zum Führer'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'El paseo libre no necesita cuenta. Entra para tener tus favoritos y planes en todos tus dispositivos.', 'Der freie Spaziergang braucht kein Konto. Melde dich an, um Favoriten und Pläne auf allen Geräten zu haben.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Comprobando la sesión…', 'Sitzung wird geprüft…'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Salir', 'Abmelden'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Todavía no has guardado ningún lugar. Pulsa «♡ Quiero ir» en la guía.', 'Du hast noch keinen Ort gespeichert. Tippe im Führer auf „♡ Will ich sehen“.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Invitación (solo para crear la cuenta)', 'Einladung (nur zum Erstellen des Kontos)'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No hay conexión con el servidor. Inténtalo de nuevo.', 'Keine Verbindung zum Server. Versuche es noch einmal.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Sesión iniciada como {0}', 'Angemeldet als {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No has iniciado sesión.', 'Du bist nicht angemeldet.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No se han podido cargar tus favoritos. Recarga para probar otra vez.', 'Deine Favoriten konnten nicht geladen werden. Lade neu, um es noch einmal zu versuchen.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Escribe un correo válido.', 'Gib eine gültige E-Mail ein.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'La contraseña necesita al menos 10 caracteres.', 'Das Passwort braucht mindestens 10 Zeichen.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'La contraseña no puede pasar de 200 caracteres.', 'Das Passwort darf höchstens 200 Zeichen haben.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Para crear la cuenta hace falta una invitación.', 'Zum Erstellen des Kontos brauchst du eine Einladung.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Demasiados intentos. Prueba de nuevo en {0} minuto.', 'Zu viele Versuche. Versuche es in {0} Minute noch einmal.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Demasiados intentos. Prueba de nuevo en {0} minutos.', 'Zu viele Versuche. Versuche es in {0} Minuten noch einmal.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No se ha podido completar (error {0}).', 'Die Anfrage konnte nicht abgeschlossen werden (Fehler {0}).'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Traducir', 'Übersetzen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'El borrador se queda en este navegador. Al enviarlo entra en el buzón para revisión.', 'Der Entwurf bleibt in diesem Browser. Beim Senden geht er zur Prüfung in den Eingang.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Ciudad', 'Stadt'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Interfaz', 'Oberfläche'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Cargar', 'Laden'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'El texto es mío y permito que se revise.', 'Der Text ist von mir und darf geprüft werden.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Gracias. Lo leeremos.', 'Danke. Wir lesen es.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No se pudo enviar', 'Senden nicht möglich'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Vistas', 'Vues'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Modo guía', 'Mode guide'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Selección de destino', 'Choix de la destination'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Plano ilustrado', 'Plan illustré'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Mapa. Muévelo con las flechas', 'Carte. Déplacez-la avec les flèches'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Mi plan', 'Mon parcours'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Navegación', 'Navigation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Plano ficticio · Sin navegación', 'Plan fictif · Sans navigation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Cuaderno de viaje', 'Carnet de voyage'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Buscar lugares', 'Chercher des lieux'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Tema', 'Thème'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Periodo', 'Période'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Hay una edición corregida de esta guía.', 'Une édition corrigée de ce guide est disponible.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Actualizar', 'Mettre à jour'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Activa JavaScript para abrir la guía interactiva.', 'Activez JavaScript pour ouvrir le guide interactif.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No se ha podido abrir la guía', 'Impossible d’ouvrir le guide'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Comprueba la conexión y recarga.', 'Vérifiez la connexion et rechargez la page.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Crear cuenta', 'Créer un compte'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Entrar', 'Se connecter'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'El paseo preparado sigue siendo libre. La cuenta sirve para personalizar y sincronizar tu plan.', 'La promenade proposée reste libre. Le compte sert à personnaliser et synchroniser votre parcours.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Correo', 'E-mail'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Contraseña', 'Mot de passe'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Mínimo 10 caracteres.', '10 caractères minimum.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Invitación', 'Invitation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Lista de espera', 'Liste d’attente'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Tengo invitación', 'J’ai une invitation'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Seguir sin personalizar', 'Continuer sans personnaliser'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No se pudo entrar', 'Connexion impossible'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Sesión abierta', 'Connecté'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Demasiados intentos. Prueba más tarde.', 'Trop de tentatives. Réessayez plus tard.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Ese correo ya tiene cuenta', 'Cet e-mail a déjà un compte'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Correo o contraseña incorrectos', 'E-mail ou mot de passe incorrect'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Correo o contraseña no válidos', 'E-mail ou mot de passe non valide'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Hace falta una invitación', 'Une invitation est nécessaire'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Invitación no válida', 'Invitation non valide'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Las cuentas no están disponibles', 'Les comptes ne sont pas disponibles'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Error interno', 'Erreur interne'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Salir · {0}', 'Se déconnecter · {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'cuenta', 'compte'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', '{0} min a pie', '{0} min à pied'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Quiero ir', 'J’ai envie d’y aller'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Calles no disponibles aquí', 'Rues indisponibles ici'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Has abierto la guía como un archivo suelto. Las calles solo se cargan desde una dirección web segura. Los puntos y los textos funcionan igual.', 'Vous avez ouvert le guide comme un fichier isolé. Les rues ne se chargent que depuis une adresse web sécurisée. Les points et les textes fonctionnent quand même.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'En mi plan', 'Dans mon parcours'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Quitar {0}', 'Retirer {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Añadir {0}', 'Ajouter {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', '{0} parada', '{0} étape'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', '{0} paradas', '{0} étapes'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Orden de visita sugerido. Sin tramos verificados. Al quitar un lugar conservas su progreso.', 'Ordre de visite suggéré. Aucun tronçon vérifié. Retirer un lieu conserve sa progression.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Subir {0}', 'Monter {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Bajar {0}', 'Descendre {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Añadir lugares', 'Ajouter des lieux'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Orden original', 'Ordre d’origine'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'El orden original recupera la selección del preset sin borrar visitas.', 'L’ordre d’origine rétablit les lieux de la promenade proposée sans effacer les visites.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Reiniciar progreso', 'Réinitialiser la progression'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Añadir al plan', 'Ajouter au parcours'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Sin hitos', 'Aucun jalon'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Fuera de tu plan', 'Hors de votre parcours'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Explorar todos los lugares', 'Explorer tous les lieux'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Quitado del plan', 'Retiré du parcours'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Añadido al plan', 'Ajouté au parcours'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No se pudo actualizar el guardado. Puede quedar una copia anterior. Seguimos en memoria.', 'Impossible de mettre à jour la sauvegarde. Une copie antérieure peut subsister. Nous continuons en mémoire.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Déjanos tu correo. Te avisaremos si se abre el alta por invitación.', 'Laissez-nous votre e-mail. Nous vous préviendrons si l’inscription sur invitation ouvre.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Quiero apuntarme.', 'Je veux m’inscrire.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Estás en la lista.', 'Vous êtes sur la liste.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No se pudo apuntar', 'Inscription impossible'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Tu copia es de una edición anterior', 'Votre copie date d’une édition précédente'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'El contenido de {0} se ha actualizado desde que guardaste este plan.', 'Le contenu de {0} a été mis à jour depuis que vous avez enregistré ce parcours.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Puedes recuperar tu plan: {0} y {1}, en su orden.', 'Vous pouvez récupérer votre parcours : {0} et {1}, dans leur ordre.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', '{0} visita', '{0} visite'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', '{0} visitas', '{0} visites'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', '{0} lugar ya no está disponible.', '{0} lieu n’est plus disponible.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', '{0} lugares ya no están disponibles.', '{0} lieux ne sont plus disponibles.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Recuperar mi plan', 'Récupérer mon parcours'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Ahora no', 'Pas maintenant'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Si no la recuperas, la copia anterior se conserva hasta que caduque.', 'Si vous ne la récupérez pas, l’ancienne copie est conservée jusqu’à son expiration.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Plan recuperado y guardado.', 'Parcours récupéré et enregistré.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Plan recuperado solo en memoria. No se pudo guardar.', 'Parcours récupéré en mémoire seulement. Enregistrement impossible.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'El progreso guardado caducó.', 'La progression enregistrée a expiré.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No se pudo leer el progreso. Seguimos en memoria.', 'Impossible de lire la progression. Nous continuons en mémoire.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Errores', 'Erreurs'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Repetir', 'Recommencer'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Cuenta', 'Compte'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', '← Volver a la guía', '← Retour au guide'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'El paseo libre no necesita cuenta. Entra para tener tus favoritos y planes en todos tus dispositivos.', 'La promenade libre ne demande pas de compte. Connectez-vous pour retrouver vos favoris et parcours sur tous vos appareils.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Comprobando la sesión…', 'Vérification de la session…'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Salir', 'Se déconnecter'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Todavía no has guardado ningún lugar. Pulsa «♡ Quiero ir» en la guía.', 'Vous n’avez encore enregistré aucun lieu. Touchez « ♡ J’ai envie d’y aller » dans le guide.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Invitación (solo para crear la cuenta)', 'Invitation (uniquement pour créer le compte)'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No hay conexión con el servidor. Inténtalo de nuevo.', 'Pas de connexion au serveur. Réessayez.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Sesión iniciada como {0}', 'Connecté en tant que {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No has iniciado sesión.', 'Vous n’êtes pas connecté.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No se han podido cargar tus favoritos. Recarga para probar otra vez.', 'Impossible de charger vos favoris. Rechargez pour réessayer.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Escribe un correo válido.', 'Saisissez un e-mail valide.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'La contraseña necesita al menos 10 caracteres.', 'Le mot de passe doit comporter au moins 10 caractères.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'La contraseña no puede pasar de 200 caracteres.', 'Le mot de passe ne peut pas dépasser 200 caractères.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Para crear la cuenta hace falta una invitación.', 'Une invitation est nécessaire pour créer le compte.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Demasiados intentos. Prueba de nuevo en {0} minuto.', 'Trop de tentatives. Réessayez dans {0} minute.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Demasiados intentos. Prueba de nuevo en {0} minutos.', 'Trop de tentatives. Réessayez dans {0} minutes.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No se ha podido completar (error {0}).', 'Impossible de terminer (erreur {0}).'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Traducir', 'Traduire'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'El borrador se queda en este navegador. Al enviarlo entra en el buzón para revisión.', 'Le brouillon reste dans ce navigateur. À l’envoi, il arrive dans la boîte de réception pour relecture.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Ciudad', 'Ville'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Interfaz', 'Interface'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Cargar', 'Charger'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'El texto es mío y permito que se revise.', 'Le texte est de moi et j’autorise sa relecture.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Gracias. Lo leeremos.', 'Merci. Nous allons le lire.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No se pudo enviar', 'Envoi impossible'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Vistas', 'Viste'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Modo guía', 'Modalità guida'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Selección de destino', 'Scelta della destinazione'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Plano ilustrado', 'Pianta illustrata'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Mapa. Muévelo con las flechas', 'Mappa. Spostala con le frecce'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Mi plan', 'Il mio percorso'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Navegación', 'Navigazione'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Plano ficticio · Sin navegación', 'Pianta di fantasia · Senza navigazione'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Cuaderno de viaje', 'Taccuino di viaggio'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Buscar lugares', 'Cerca luoghi'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Tema', 'Tema'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Periodo', 'Periodo'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Hay una edición corregida de esta guía.', 'C’è un’edizione corretta di questa guida.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Actualizar', 'Aggiorna'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Activa JavaScript para abrir la guía interactiva.', 'Attiva JavaScript per aprire la guida interattiva.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No se ha podido abrir la guía', 'Non è stato possibile aprire la guida'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Comprueba la conexión y recarga.', 'Controlla la connessione e ricarica.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Crear cuenta', 'Crea account'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Entrar', 'Accedi'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'El paseo preparado sigue siendo libre. La cuenta sirve para personalizar y sincronizar tu plan.', 'La passeggiata pronta resta libera. L’account serve a personalizzare e sincronizzare il tuo percorso.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Correo', 'Email'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Contraseña', 'Password'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Mínimo 10 caracteres.', 'Almeno 10 caratteri.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Invitación', 'Invito'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Lista de espera', 'Lista d’attesa'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Tengo invitación', 'Ho un invito'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Seguir sin personalizar', 'Continua senza personalizzare'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No se pudo entrar', 'Accesso non riuscito'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Sesión abierta', 'Accesso effettuato'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Demasiados intentos. Prueba más tarde.', 'Troppi tentativi. Riprova più tardi.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Ese correo ya tiene cuenta', 'Questa email ha già un account'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Correo o contraseña incorrectos', 'Email o password errati'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Correo o contraseña no válidos', 'Email o password non validi'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Hace falta una invitación', 'Serve un invito'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Invitación no válida', 'Invito non valido'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Las cuentas no están disponibles', 'Gli account non sono disponibili'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Error interno', 'Errore interno'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Salir · {0}', 'Esci · {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'cuenta', 'account'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', '{0} min a pie', '{0} min a piedi'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Quiero ir', 'Voglio andarci'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Calles no disponibles aquí', 'Strade non disponibili qui'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Has abierto la guía como un archivo suelto. Las calles solo se cargan desde una dirección web segura. Los puntos y los textos funcionan igual.', 'Hai aperto la guida come file singolo. Le strade si caricano solo da un indirizzo web sicuro. I punti e i testi funzionano lo stesso.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'En mi plan', 'Nel mio percorso'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Quitar {0}', 'Rimuovi {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Añadir {0}', 'Aggiungi {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', '{0} parada', '{0} tappa'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', '{0} paradas', '{0} tappe'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Orden de visita sugerido. Sin tramos verificados. Al quitar un lugar conservas su progreso.', 'Ordine di visita suggerito. Nessun tratto verificato. Se togli un luogo ne conservi l’avanzamento.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Subir {0}', 'Sposta su {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Bajar {0}', 'Sposta giù {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Añadir lugares', 'Aggiungi luoghi'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Orden original', 'Ordine originale'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'El orden original recupera la selección del preset sin borrar visitas.', 'L’ordine originale ripristina i luoghi della passeggiata pronta senza cancellare le visite.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Reiniciar progreso', 'Azzera l’avanzamento'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Añadir al plan', 'Aggiungi al percorso'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Sin hitos', 'Nessuna tappa storica'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Fuera de tu plan', 'Fuori dal tuo percorso'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Explorar todos los lugares', 'Esplora tutti i luoghi'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Quitado del plan', 'Rimosso dal percorso'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Añadido al plan', 'Aggiunto al percorso'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No se pudo actualizar el guardado. Puede quedar una copia anterior. Seguimos en memoria.', 'Non è stato possibile aggiornare la copia salvata. Può restarne una precedente. Continuiamo in memoria.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Déjanos tu correo. Te avisaremos si se abre el alta por invitación.', 'Lasciaci la tua email. Ti avviseremo se si apre l’iscrizione su invito.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Quiero apuntarme.', 'Voglio iscrivermi.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Estás en la lista.', 'Sei in lista.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No se pudo apuntar', 'Iscrizione non riuscita'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Tu copia es de una edición anterior', 'La tua copia è di un’edizione precedente'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'El contenido de {0} se ha actualizado desde que guardaste este plan.', 'I contenuti di {0} sono stati aggiornati da quando hai salvato questo percorso.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Puedes recuperar tu plan: {0} y {1}, en su orden.', 'Puoi recuperare il tuo percorso: {0} e {1}, nel loro ordine.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', '{0} visita', '{0} visita'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', '{0} visitas', '{0} visite'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', '{0} lugar ya no está disponible.', '{0} luogo non è più disponibile.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', '{0} lugares ya no están disponibles.', '{0} luoghi non sono più disponibili.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Recuperar mi plan', 'Recupera il mio percorso'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Ahora no', 'Non ora'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Si no la recuperas, la copia anterior se conserva hasta que caduque.', 'Se non la recuperi, la copia precedente si conserva fino alla scadenza.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Plan recuperado y guardado.', 'Percorso recuperato e salvato.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Plan recuperado solo en memoria. No se pudo guardar.', 'Percorso recuperato solo in memoria. Non è stato possibile salvarlo.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'El progreso guardado caducó.', 'L’avanzamento salvato è scaduto.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No se pudo leer el progreso. Seguimos en memoria.', 'Non è stato possibile leggere l’avanzamento. Continuiamo in memoria.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Errores', 'Errori'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Repetir', 'Rifarlo'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Cuenta', 'Account'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', '← Volver a la guía', '← Torna alla guida'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'El paseo libre no necesita cuenta. Entra para tener tus favoritos y planes en todos tus dispositivos.', 'La passeggiata libera non richiede un account. Accedi per avere preferiti e percorsi su tutti i tuoi dispositivi.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Comprobando la sesión…', 'Controllo della sessione…'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Salir', 'Esci'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Todavía no has guardado ningún lugar. Pulsa «♡ Quiero ir» en la guía.', 'Non hai ancora salvato nessun luogo. Tocca «♡ Voglio andarci» nella guida.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Invitación (solo para crear la cuenta)', 'Invito (solo per creare l’account)'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No hay conexión con el servidor. Inténtalo de nuevo.', 'Nessuna connessione al server. Riprova.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Sesión iniciada como {0}', 'Accesso effettuato come {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No has iniciado sesión.', 'Non hai effettuato l’accesso.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No se han podido cargar tus favoritos. Recarga para probar otra vez.', 'Non è stato possibile caricare i preferiti. Ricarica per riprovare.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Escribe un correo válido.', 'Inserisci un’email valida.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'La contraseña necesita al menos 10 caracteres.', 'La password deve avere almeno 10 caratteri.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'La contraseña no puede pasar de 200 caracteres.', 'La password non può superare i 200 caratteri.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Para crear la cuenta hace falta una invitación.', 'Per creare l’account serve un invito.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Demasiados intentos. Prueba de nuevo en {0} minuto.', 'Troppi tentativi. Riprova tra {0} minuto.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Demasiados intentos. Prueba de nuevo en {0} minutos.', 'Troppi tentativi. Riprova tra {0} minuti.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No se ha podido completar (error {0}).', 'Non è stato possibile completare (errore {0}).'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Traducir', 'Traduci'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'El borrador se queda en este navegador. Al enviarlo entra en el buzón para revisión.', 'La bozza resta in questo browser. Quando la invii va nella casella per la revisione.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Ciudad', 'Città'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Interfaz', 'Interfaccia'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Cargar', 'Carica'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'El texto es mío y permito que se revise.', 'Il testo è mio e permetto che venga rivisto.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Gracias. Lo leeremos.', 'Grazie. Lo leggeremo.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No se pudo enviar', 'Invio non riuscito'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Vistas', 'Vistas'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Modo guía', 'Modo guia'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Selección de destino', 'Escolha do destino'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Plano ilustrado', 'Planta ilustrada'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Mapa. Muévelo con las flechas', 'Mapa. Mova-o com as setas'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Mi plan', 'O meu plano'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Navegación', 'Navegação'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Plano ficticio · Sin navegación', 'Planta fictícia · Sem navegação'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Cuaderno de viaje', 'Caderno de viagem'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Buscar lugares', 'Procurar lugares'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Tema', 'Tema'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Periodo', 'Período'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Hay una edición corregida de esta guía.', 'Há uma edição corrigida deste guia.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Actualizar', 'Atualizar'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Activa JavaScript para abrir la guía interactiva.', 'Ative o JavaScript para abrir o guia interativo.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No se ha podido abrir la guía', 'Não foi possível abrir o guia'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Comprueba la conexión y recarga.', 'Verifique a ligação e recarregue.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Crear cuenta', 'Criar conta'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Entrar', 'Entrar'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'El paseo preparado sigue siendo libre. La cuenta sirve para personalizar y sincronizar tu plan.', 'O passeio preparado continua livre. A conta serve para personalizar e sincronizar o seu plano.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Correo', 'E-mail'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Contraseña', 'Palavra-passe'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Mínimo 10 caracteres.', 'Mínimo 10 caracteres.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Invitación', 'Convite'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Lista de espera', 'Lista de espera'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Tengo invitación', 'Tenho um convite'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Seguir sin personalizar', 'Continuar sem personalizar'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No se pudo entrar', 'Não foi possível entrar'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Sesión abierta', 'Sessão iniciada'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Demasiados intentos. Prueba más tarde.', 'Demasiadas tentativas. Tente mais tarde.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Ese correo ya tiene cuenta', 'Esse e-mail já tem conta'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Correo o contraseña incorrectos', 'E-mail ou palavra-passe incorretos'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Correo o contraseña no válidos', 'E-mail ou palavra-passe inválidos'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Hace falta una invitación', 'É preciso um convite'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Invitación no válida', 'Convite inválido'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Las cuentas no están disponibles', 'As contas não estão disponíveis'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Error interno', 'Erro interno'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Salir · {0}', 'Sair · {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'cuenta', 'conta'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', '{0} min a pie', '{0} min a pé'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Quiero ir', 'Quero ir'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Calles no disponibles aquí', 'Ruas não disponíveis aqui'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Has abierto la guía como un archivo suelto. Las calles solo se cargan desde una dirección web segura. Los puntos y los textos funcionan igual.', 'Abriu o guia como um ficheiro solto. As ruas só carregam a partir de um endereço web seguro. Os pontos e os textos funcionam na mesma.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'En mi plan', 'No meu plano'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Quitar {0}', 'Remover {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Añadir {0}', 'Adicionar {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', '{0} parada', '{0} paragem'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', '{0} paradas', '{0} paragens'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Orden de visita sugerido. Sin tramos verificados. Al quitar un lugar conservas su progreso.', 'Ordem de visita sugerida. Sem troços verificados. Ao retirar um lugar, o progresso mantém-se.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Subir {0}', 'Subir {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Bajar {0}', 'Descer {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Añadir lugares', 'Adicionar lugares'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Orden original', 'Ordem original'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'El orden original recupera la selección del preset sin borrar visitas.', 'A ordem original repõe os lugares do passeio preparado sem apagar visitas.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Reiniciar progreso', 'Reiniciar progresso'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Añadir al plan', 'Adicionar ao plano'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Sin hitos', 'Sem marcos'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Fuera de tu plan', 'Fora do seu plano'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Explorar todos los lugares', 'Explorar todos os lugares'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Quitado del plan', 'Retirado do plano'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Añadido al plan', 'Adicionado ao plano'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No se pudo actualizar el guardado. Puede quedar una copia anterior. Seguimos en memoria.', 'Não foi possível atualizar a cópia guardada. Pode ficar uma cópia anterior. Continuamos em memória.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Déjanos tu correo. Te avisaremos si se abre el alta por invitación.', 'Deixe-nos o seu e-mail. Avisamos se abrir o registo por convite.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Quiero apuntarme.', 'Quero inscrever-me.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Estás en la lista.', 'Está na lista.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No se pudo apuntar', 'Não foi possível inscrever'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Tu copia es de una edición anterior', 'A sua cópia é de uma edição anterior'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'El contenido de {0} se ha actualizado desde que guardaste este plan.', 'O conteúdo de {0} foi atualizado desde que guardou este plano.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Puedes recuperar tu plan: {0} y {1}, en su orden.', 'Pode recuperar o seu plano: {0} e {1}, pela mesma ordem.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', '{0} visita', '{0} visita'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', '{0} visitas', '{0} visitas'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', '{0} lugar ya no está disponible.', '{0} lugar já não está disponível.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', '{0} lugares ya no están disponibles.', '{0} lugares já não estão disponíveis.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Recuperar mi plan', 'Recuperar o meu plano'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Ahora no', 'Agora não'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Si no la recuperas, la copia anterior se conserva hasta que caduque.', 'Se não a recuperar, a cópia anterior mantém-se até expirar.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Plan recuperado y guardado.', 'Plano recuperado e guardado.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Plan recuperado solo en memoria. No se pudo guardar.', 'Plano recuperado apenas em memória. Não foi possível guardar.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'El progreso guardado caducó.', 'O progresso guardado expirou.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No se pudo leer el progreso. Seguimos en memoria.', 'Não foi possível ler o progresso. Continuamos em memória.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Errores', 'Erros'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Repetir', 'Repetir'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Cuenta', 'Conta'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', '← Volver a la guía', '← Voltar ao guia'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'El paseo libre no necesita cuenta. Entra para tener tus favoritos y planes en todos tus dispositivos.', 'O passeio livre não precisa de conta. Entre para ter os favoritos e planos em todos os seus dispositivos.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Comprobando la sesión…', 'A verificar a sessão…'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Salir', 'Sair'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Todavía no has guardado ningún lugar. Pulsa «♡ Quiero ir» en la guía.', 'Ainda não guardou nenhum lugar. Toque em «♡ Quero ir» no guia.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Invitación (solo para crear la cuenta)', 'Convite (apenas para criar a conta)'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No hay conexión con el servidor. Inténtalo de nuevo.', 'Sem ligação ao servidor. Tente de novo.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Sesión iniciada como {0}', 'Sessão iniciada como {0}'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No has iniciado sesión.', 'Não iniciou sessão.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No se han podido cargar tus favoritos. Recarga para probar otra vez.', 'Não foi possível carregar os favoritos. Recarregue para tentar de novo.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Escribe un correo válido.', 'Escreva um e-mail válido.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'La contraseña necesita al menos 10 caracteres.', 'A palavra-passe precisa de pelo menos 10 caracteres.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'La contraseña no puede pasar de 200 caracteres.', 'A palavra-passe não pode ter mais de 200 caracteres.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Para crear la cuenta hace falta una invitación.', 'Para criar a conta é preciso um convite.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Demasiados intentos. Prueba de nuevo en {0} minuto.', 'Demasiadas tentativas. Tente de novo dentro de {0} minuto.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Demasiados intentos. Prueba de nuevo en {0} minutos.', 'Demasiadas tentativas. Tente de novo dentro de {0} minutos.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No se ha podido completar (error {0}).', 'Não foi possível concluir (erro {0}).'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Traducir', 'Traduzir'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'El borrador se queda en este navegador. Al enviarlo entra en el buzón para revisión.', 'O rascunho fica neste navegador. Ao enviar, entra na caixa de correio para revisão.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Ciudad', 'Cidade'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Interfaz', 'Interface'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Cargar', 'Carregar'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'El texto es mío y permito que se revise.', 'O texto é meu e permito que seja revisto.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Gracias. Lo leeremos.', 'Obrigado. Vamos ler.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR IGNORE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No se pudo enviar', 'Não foi possível enviar'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
