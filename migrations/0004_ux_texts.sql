-- New interface texts for databases seeded earlier: the streets setting, the account link, and a privacy
-- notice that mentions synced plans. On an empty database these statements do nothing and the seed brings them.
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Pasear es gratis y sin cuenta, y las paradas que marcas se borran al cerrar la pestaña. Tus favoritos, los planes que guardes y si quieres ver las calles quedan en este navegador (localStorage). Si creas una cuenta opcional para personalizar, guardamos tu correo y el hash de tu contraseña, copiamos en ella tus favoritos y tus planes y usamos una cookie técnica de sesión (ot_session, HttpOnly, 30 días). En aportaciones públicas y en intentos de entrar o registrarse guardamos un hash de tu IP (y del correo al entrar), solo contra spam y abusos. Sin analítica de terceros ni publicidad.', 'Walking is free and needs no account, and the stops you tick are gone when you close the tab. Your favourites, the plans you save and whether you want the streets stay in this browser (localStorage). If you create an optional account to personalise, we store your email and a hash of your password, copy your favourites and plans into it and use a technical session cookie (ot_session, HttpOnly, 30 days). For public contributions and for attempts to sign in or register we keep a hash of your IP (and of the email when signing in), only against spam and abuse. No third-party analytics and no advertising.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'El servicio recibe tu IP y la zona visible, no tu ubicación. Tu elección se guarda en este navegador y puedes cambiarla en el menú.', 'The service receives your IP and the visible area, not your location. Your choice is saved in this browser and you can change it in the menu.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Calles de OpenStreetMap', 'OpenStreetMap streets'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Preguntar antes de cargarlas', 'Ask before loading them'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Cargarlas siempre', 'Always load them'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'No cargarlas', 'Do not load them'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Mi cuenta y favoritos', 'My account and favourites'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'en', 'Sesión cerrada. Estás en el tour libre.', 'Signed out. You are on the free walk.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'en');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Pasear es gratis y sin cuenta, y las paradas que marcas se borran al cerrar la pestaña. Tus favoritos, los planes que guardes y si quieres ver las calles quedan en este navegador (localStorage). Si creas una cuenta opcional para personalizar, guardamos tu correo y el hash de tu contraseña, copiamos en ella tus favoritos y tus planes y usamos una cookie técnica de sesión (ot_session, HttpOnly, 30 días). En aportaciones públicas y en intentos de entrar o registrarse guardamos un hash de tu IP (y del correo al entrar), solo contra spam y abusos. Sin analítica de terceros ni publicidad.', 'Spazieren ist kostenlos und ohne Konto, und die markierten Halte verschwinden, wenn du den Tab schließt. Deine Favoriten, gespeicherten Pläne und ob du die Straßen sehen willst, bleiben in diesem Browser (localStorage). Wenn du zum Anpassen ein freiwilliges Konto anlegst, speichern wir deine E-Mail-Adresse und einen Hash deines Passworts, übernehmen deine Favoriten und Pläne in das Konto und setzen ein technisches Sitzungs-Cookie (ot_session, HttpOnly, 30 Tage). Bei öffentlichen Beiträgen und bei Anmelde- oder Registrierungsversuchen speichern wir einen Hash deiner IP-Adresse (beim Anmelden auch der E-Mail-Adresse), nur gegen Spam und Missbrauch. Keine Analyse durch Dritte und keine Werbung.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'El servicio recibe tu IP y la zona visible, no tu ubicación. Tu elección se guarda en este navegador y puedes cambiarla en el menú.', 'Der Dienst erhält deine IP und den sichtbaren Ausschnitt, nicht deinen Standort. Deine Wahl wird in diesem Browser gespeichert, und du kannst sie im Menü ändern.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Calles de OpenStreetMap', 'Straßen von OpenStreetMap'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Preguntar antes de cargarlas', 'Vor dem Laden fragen'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Cargarlas siempre', 'Immer laden'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'No cargarlas', 'Nicht laden'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Mi cuenta y favoritos', 'Mein Konto und Favoriten'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'de', 'Sesión cerrada. Estás en el tour libre.', 'Abgemeldet. Du bist auf dem freien Spaziergang.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'de');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Pasear es gratis y sin cuenta, y las paradas que marcas se borran al cerrar la pestaña. Tus favoritos, los planes que guardes y si quieres ver las calles quedan en este navegador (localStorage). Si creas una cuenta opcional para personalizar, guardamos tu correo y el hash de tu contraseña, copiamos en ella tus favoritos y tus planes y usamos una cookie técnica de sesión (ot_session, HttpOnly, 30 días). En aportaciones públicas y en intentos de entrar o registrarse guardamos un hash de tu IP (y del correo al entrar), solo contra spam y abusos. Sin analítica de terceros ni publicidad.', 'La promenade est gratuite et sans compte, et les étapes cochées disparaissent à la fermeture de l''onglet. Vos favoris, les parcours que vous enregistrez et votre choix d''afficher les rues restent dans ce navigateur (localStorage). Si vous créez un compte facultatif pour personnaliser, nous conservons votre e-mail et une empreinte (hash) de votre mot de passe, copions vos favoris et vos parcours dans le compte et utilisons un cookie technique de session (ot_session, HttpOnly, 30 jours). Pour les contributions publiques et les tentatives de connexion ou d''inscription, nous gardons une empreinte de votre adresse IP (et de l''e-mail à la connexion), uniquement contre le spam et les abus. Aucune mesure d''audience tierce ni publicité.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'El servicio recibe tu IP y la zona visible, no tu ubicación. Tu elección se guarda en este navegador y puedes cambiarla en el menú.', 'Le service reçoit votre adresse IP et la zone visible, pas votre position. Votre choix est enregistré dans ce navigateur et vous pouvez le changer dans le menu.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Calles de OpenStreetMap', 'Rues d’OpenStreetMap'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Preguntar antes de cargarlas', 'Demander avant de les charger'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Cargarlas siempre', 'Toujours les charger'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'No cargarlas', 'Ne pas les charger'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Mi cuenta y favoritos', 'Mon compte et mes favoris'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'fr', 'Sesión cerrada. Estás en el tour libre.', 'Déconnecté. Vous êtes sur le parcours libre.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'fr');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Pasear es gratis y sin cuenta, y las paradas que marcas se borran al cerrar la pestaña. Tus favoritos, los planes que guardes y si quieres ver las calles quedan en este navegador (localStorage). Si creas una cuenta opcional para personalizar, guardamos tu correo y el hash de tu contraseña, copiamos en ella tus favoritos y tus planes y usamos una cookie técnica de sesión (ot_session, HttpOnly, 30 días). En aportaciones públicas y en intentos de entrar o registrarse guardamos un hash de tu IP (y del correo al entrar), solo contra spam y abusos. Sin analítica de terceros ni publicidad.', 'Passeggiare è gratis e senza account, e le tappe segnate si cancellano quando chiudi la scheda. I preferiti, i percorsi che salvi e la scelta di vedere le strade restano in questo browser (localStorage). Se crei un account facoltativo per personalizzare, conserviamo la tua email e l''hash della password, copiamo nell''account i preferiti e i percorsi e usiamo un cookie tecnico di sessione (ot_session, HttpOnly, 30 giorni). Per i contributi pubblici e per i tentativi di accesso o registrazione conserviamo un hash del tuo IP (e dell''email all''accesso), solo contro spam e abusi. Nessuna statistica di terze parti né pubblicità.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'El servicio recibe tu IP y la zona visible, no tu ubicación. Tu elección se guarda en este navegador y puedes cambiarla en el menú.', 'Il servizio riceve il tuo IP e l''area visibile, non la tua posizione. La scelta resta salvata in questo browser e puoi cambiarla nel menu.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Calles de OpenStreetMap', 'Strade di OpenStreetMap'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Preguntar antes de cargarlas', 'Chiedi prima di caricarle'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Cargarlas siempre', 'Caricale sempre'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'No cargarlas', 'Non caricarle'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Mi cuenta y favoritos', 'Il mio account e i preferiti'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'it', 'Sesión cerrada. Estás en el tour libre.', 'Sessione chiusa. Sei nel percorso libero.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'it');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Pasear es gratis y sin cuenta, y las paradas que marcas se borran al cerrar la pestaña. Tus favoritos, los planes que guardes y si quieres ver las calles quedan en este navegador (localStorage). Si creas una cuenta opcional para personalizar, guardamos tu correo y el hash de tu contraseña, copiamos en ella tus favoritos y tus planes y usamos una cookie técnica de sesión (ot_session, HttpOnly, 30 días). En aportaciones públicas y en intentos de entrar o registrarse guardamos un hash de tu IP (y del correo al entrar), solo contra spam y abusos. Sin analítica de terceros ni publicidad.', 'Passear é grátis e sem conta, e as paragens que marca apagam-se ao fechar o separador. Os favoritos, os planos que guardar e se quer ver as ruas ficam neste navegador (localStorage). Se criar uma conta opcional para personalizar, guardamos o seu e-mail e o hash da palavra-passe, copiamos os favoritos e os planos para a conta e usamos um cookie técnico de sessão (ot_session, HttpOnly, 30 dias). Nas contribuições públicas e nas tentativas de entrar ou criar conta guardamos um hash do seu IP (e do e-mail ao entrar), apenas contra spam e abusos. Sem estatísticas de terceiros nem publicidade.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'El servicio recibe tu IP y la zona visible, no tu ubicación. Tu elección se guarda en este navegador y puedes cambiarla en el menú.', 'O serviço recebe o seu IP e a zona visível, não a sua localização. A sua escolha fica guardada neste navegador e pode mudá-la no menu.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Calles de OpenStreetMap', 'Ruas do OpenStreetMap'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Preguntar antes de cargarlas', 'Perguntar antes de as carregar'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Cargarlas siempre', 'Carregar sempre'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'No cargarlas', 'Não carregar'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Mi cuenta y favoritos', 'A minha conta e favoritos'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
INSERT OR REPLACE INTO i18n_ui (locale, key, value)
  SELECT 'pt', 'Sesión cerrada. Estás en el tour libre.', 'Sessão terminada. Está no passeio livre.'
  WHERE EXISTS (SELECT 1 FROM i18n_meta WHERE locale = 'pt');
DELETE FROM i18n_ui WHERE key IN ('Pasear es gratis y sin cuenta, y las paradas que marcas se borran al cerrar la pestaña. Tus favoritos y los planes que guardes quedan en este navegador (localStorage). Si creas una cuenta opcional para personalizar, guardamos tu correo y el hash de tu contraseña, copiamos tus favoritos en ella y usamos una cookie técnica de sesión (ot_session, HttpOnly, 30 días). En aportaciones públicas y en intentos de entrar o registrarse guardamos un hash de tu IP (y del correo al entrar), solo contra spam y abusos. Sin analítica de terceros ni publicidad.', 'El servicio recibe tu IP y la zona visible, no tu ubicación. Tu elección vale hasta que cierres o recargues la guía.');
