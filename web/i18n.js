// Traduceri HUBLOU: RO, EN, FR, IT, ES, PT, DE, HU. Licență: Apache-2.0
const S = {
  ro: {
    discard_confirm: "Starea salvată va fi ștearsă definitiv. Continui?", persist_unsupported: "Acest ajutor local nu poate salva modificările.", state_exists: "Există deja o stare salvată; reia-o sau confirmă ștergerea ei.",
    tagline: 'Încearcă orice distribuție Linux direct din browser',
    search: 'Caută o distribuție…', all: 'Toate', start: 'Pornește', stop: 'Oprește', restart: 'Repornește',
    fullscreen: 'Ecran complet', cad: 'Ctrl+Alt+Del', sound: 'Sunet', hint_firstboot: "La pornire, TROMjaro poate cere o configurare inițială în consolă: scrie un fus orar (de ex. UTC) și apasă Enter; pentru restul întrebărilor apasă Enter. Pornirea durează câteva minute fără accelerare hardware.", persist: 'Salvează modificările', internet: 'Internet', resume_saved: 'Reia starea salvată', fresh: 'Pornește de la zero', save_now: 'Salvează acum', saved: 'Salvat', forget: 'Șterge starea', saved_at: 'Stare salvată', saving: 'Se salvează…', save_failed: 'Salvarea a eșuat', state_incompatible: 'Starea salvată nu mai e compatibilă (alt procesor/RAM); poți porni de la zero.', paste: 'Lipește text', shot: 'Captură', engine: 'Motor', auto: 'Automat',
    eng_browser: 'În browser (WebAssembly)', eng_helper: 'Local, nativ (ajutor HUBLOU)', eng_server: 'Pe server (flux video)',
    ram: 'Memorie RAM', st_idle: 'Pregătit', st_starting: 'Se pornește…', st_running: 'Rulează', st_stopped: 'Oprit', st_error: 'Eroare',
    need64: 'Imagine pe 64 de biți: nu poate rula în browser. Folosește ajutorul local sau serverul.',
    helper_missing: 'Ajutorul local nu a fost găsit. Instalează-l pentru viteză nativă (KVM / WHPX / HVF).',
    get_helper: 'Descarcă ajutorul', helper_approve: 'Confirmă în fereastra ajutorului local că permiți acest site.',
    server_busy: 'Serverul este ocupat. Încearcă din nou în câteva minute.', server_off: 'Rularea pe server nu este activată aici.',
    custom: 'ISO propriu', custom_hint: 'Alege un fișier .iso de pe calculatorul tău (rulează doar în browser, pe 32 de biți)',
    back: 'Înapoi', left: 'Timp rămas', noiso: 'Imaginea ISO nu este disponibilă pe acest server.', unverified: 'link neverificat',
    range_note: 'ISO-ul se citește pe bucăți (HTTP Range); nu se descarcă integral.', no_engine: 'Niciun motor disponibil pentru această imagine.',
    demo_lead: 'Rulează TROMjaro chiar acum, fără instalare. Imaginea se citește de pe server, iar mașina folosește procesorul și memoria calculatorului tău.',
    demo_note: 'Pentru viteză nativă ai nevoie de ajutorul local; altfel, sesiunea rulează pe serverul nostru, limitat în timp.',
    session: 'Sesiune', arch: 'Arhitectură',
  },
  en: {
    discard_confirm: "The saved state will be permanently deleted. Continue?", persist_unsupported: "This local helper cannot save changes.", state_exists: "A saved state already exists; resume it or confirm deleting it.",
    tagline: 'Try any Linux distribution right in your browser',
    search: 'Search a distribution…', all: 'All', start: 'Start', stop: 'Stop', restart: 'Restart',
    fullscreen: 'Fullscreen', cad: 'Ctrl+Alt+Del', sound: 'Sound', hint_firstboot: "On first boot TROMjaro may ask for an initial setup in the console: type a timezone (e.g. UTC) and press Enter; press Enter for the other questions. Booting takes a few minutes without hardware acceleration.", persist: 'Save changes', internet: 'Internet', resume_saved: 'Resume saved state', fresh: 'Start fresh', save_now: 'Save now', saved: 'Saved', forget: 'Delete saved state', saved_at: 'Saved state', saving: 'Saving…', save_failed: 'Saving failed', state_incompatible: 'The saved state is no longer compatible (different CPU/RAM); you can start fresh.', paste: 'Paste text', shot: 'Screenshot', engine: 'Engine', auto: 'Automatic',
    eng_browser: 'In the browser (WebAssembly)', eng_helper: 'Local, native (HUBLOU helper)', eng_server: 'On the server (video stream)',
    ram: 'RAM', st_idle: 'Ready', st_starting: 'Starting…', st_running: 'Running', st_stopped: 'Stopped', st_error: 'Error',
    need64: 'This is a 64-bit image: it cannot run in the browser. Use the local helper or the server.',
    helper_missing: 'Local helper not found. Install it for native speed (KVM / WHPX / HVF).',
    get_helper: 'Download the helper', helper_approve: 'Confirm in the local helper window that you allow this site.',
    server_busy: 'The server is busy. Try again in a few minutes.', server_off: 'Running on the server is not enabled here.',
    custom: 'Own ISO', custom_hint: 'Pick an .iso file from your computer (browser only, 32-bit)',
    back: 'Back', left: 'Time left', noiso: 'The ISO image is not available on this server.', unverified: 'unverified link',
    range_note: 'The ISO is read in chunks (HTTP Range); it is not downloaded in full.', no_engine: 'No engine is available for this image.',
    demo_lead: 'Run TROMjaro right now, nothing to install. The image is read from the server, and the machine uses your own CPU and memory.',
    demo_note: 'For native speed you need the local helper; otherwise the session runs on our server, time-limited.',
    session: 'Session', arch: 'Architecture',
  },
  fr: {
    discard_confirm: "L'état enregistré sera définitivement supprimé. Continuer ?", persist_unsupported: "Cet assistant local ne peut pas enregistrer les modifications.", state_exists: "Un état enregistré existe déjà ; reprenez-le ou confirmez sa suppression.",
    tagline: 'Essayez n’importe quelle distribution Linux directement dans le navigateur',
    search: 'Rechercher une distribution…', all: 'Toutes', start: 'Démarrer', stop: 'Arrêter', restart: 'Redémarrer',
    fullscreen: 'Plein écran', cad: 'Ctrl+Alt+Suppr', sound: 'Son', hint_firstboot: "Au démarrage, TROMjaro peut demander une configuration initiale en console : saisissez un fuseau horaire (p. ex. UTC) puis Entrée ; Entrée pour les autres questions. Le démarrage prend quelques minutes sans accélération matérielle.", persist: 'Enregistrer les modifications', internet: 'Internet', resume_saved: 'Reprendre l\'état enregistré', fresh: 'Repartir de zéro', save_now: 'Enregistrer maintenant', saved: 'Enregistré', forget: 'Supprimer l\'état', saved_at: 'État enregistré', saving: 'Enregistrement…', save_failed: 'Échec de l\'enregistrement', state_incompatible: 'L\'état enregistré n\'est plus compatible (autre CPU/RAM) ; vous pouvez repartir de zéro.', paste: 'Coller le texte', shot: 'Capture', engine: 'Moteur', auto: 'Automatique',
    eng_browser: 'Dans le navigateur (WebAssembly)', eng_helper: 'Local, natif (assistant HUBLOU)', eng_server: 'Sur le serveur (flux vidéo)',
    ram: 'Mémoire RAM', st_idle: 'Prêt', st_starting: 'Démarrage…', st_running: 'En cours', st_stopped: 'Arrêté', st_error: 'Erreur',
    need64: 'Image 64 bits : impossible dans le navigateur. Utilisez l’assistant local ou le serveur.',
    helper_missing: 'Assistant local introuvable. Installez-le pour une vitesse native (KVM / WHPX / HVF).',
    get_helper: 'Télécharger l’assistant', helper_approve: 'Confirmez dans la fenêtre de l’assistant local que vous autorisez ce site.',
    server_busy: 'Le serveur est occupé. Réessayez dans quelques minutes.', server_off: 'L’exécution sur le serveur n’est pas activée ici.',
    custom: 'ISO personnelle', custom_hint: 'Choisissez un fichier .iso de votre ordinateur (navigateur uniquement, 32 bits)',
    back: 'Retour', left: 'Temps restant', noiso: 'L’image ISO n’est pas disponible sur ce serveur.', unverified: 'lien non vérifié',
    range_note: 'L’ISO est lue par morceaux (HTTP Range) ; elle n’est pas téléchargée en entier.', no_engine: 'Aucun moteur disponible pour cette image.',
    demo_lead: 'Lancez TROMjaro tout de suite, sans rien installer. L’image est lue depuis le serveur et la machine utilise votre processeur et votre mémoire.',
    demo_note: 'Pour la vitesse native, il faut l’assistant local ; sinon la session tourne sur notre serveur, limitée dans le temps.',
    session: 'Session', arch: 'Architecture',
  },
  it: {
    discard_confirm: "Lo stato salvato sarà eliminato definitivamente. Continuare?", persist_unsupported: "Questo assistente locale non può salvare le modifiche.", state_exists: "Esiste già uno stato salvato; riprendilo o conferma l'eliminazione.",
    tagline: 'Prova qualsiasi distribuzione Linux direttamente nel browser',
    search: 'Cerca una distribuzione…', all: 'Tutte', start: 'Avvia', stop: 'Ferma', restart: 'Riavvia',
    fullscreen: 'Schermo intero', cad: 'Ctrl+Alt+Canc', sound: 'Audio', hint_firstboot: "All'avvio TROMjaro può chiedere una configurazione iniziale nella console: scrivi un fuso orario (es. UTC) e premi Invio; Invio per le altre domande. L'avvio richiede alcuni minuti senza accelerazione hardware.", persist: 'Salva le modifiche', internet: 'Internet', resume_saved: 'Riprendi lo stato salvato', fresh: 'Parti da zero', save_now: 'Salva ora', saved: 'Salvato', forget: 'Elimina lo stato', saved_at: 'Stato salvato', saving: 'Salvataggio…', save_failed: 'Salvataggio non riuscito', state_incompatible: 'Lo stato salvato non è più compatibile (altra CPU/RAM); puoi ripartire da zero.', paste: 'Incolla testo', shot: 'Screenshot', engine: 'Motore', auto: 'Automatico',
    eng_browser: 'Nel browser (WebAssembly)', eng_helper: 'Locale, nativo (assistente HUBLOU)', eng_server: 'Sul server (flusso video)',
    ram: 'Memoria RAM', st_idle: 'Pronto', st_starting: 'Avvio…', st_running: 'In esecuzione', st_stopped: 'Fermato', st_error: 'Errore',
    need64: 'Immagine a 64 bit: non può girare nel browser. Usa l’assistente locale o il server.',
    helper_missing: 'Assistente locale non trovato. Installalo per la velocità nativa (KVM / WHPX / HVF).',
    get_helper: 'Scarica l’assistente', helper_approve: 'Conferma nella finestra dell’assistente locale che consenti questo sito.',
    server_busy: 'Il server è occupato. Riprova tra qualche minuto.', server_off: 'L’esecuzione sul server non è attivata qui.',
    custom: 'ISO personale', custom_hint: 'Scegli un file .iso dal tuo computer (solo browser, 32 bit)',
    back: 'Indietro', left: 'Tempo rimasto', noiso: 'L’immagine ISO non è disponibile su questo server.', unverified: 'link non verificato',
    range_note: 'L’ISO viene letta a blocchi (HTTP Range); non viene scaricata per intero.', no_engine: 'Nessun motore disponibile per questa immagine.',
    demo_lead: 'Esegui TROMjaro subito, senza installare nulla. L’immagine è letta dal server e la macchina usa il tuo processore e la tua memoria.',
    demo_note: 'Per la velocità nativa serve l’assistente locale; altrimenti la sessione gira sul nostro server, a tempo limitato.',
    session: 'Sessione', arch: 'Architettura',
  },
  es: {
    discard_confirm: "El estado guardado se borrará definitivamente. ¿Continuar?", persist_unsupported: "Este asistente local no puede guardar los cambios.", state_exists: "Ya existe un estado guardado; reanúdalo o confirma su borrado.",
    tagline: 'Prueba cualquier distribución Linux directamente en el navegador',
    search: 'Buscar una distribución…', all: 'Todas', start: 'Iniciar', stop: 'Detener', restart: 'Reiniciar',
    fullscreen: 'Pantalla completa', cad: 'Ctrl+Alt+Supr', sound: 'Sonido', hint_firstboot: "Al arrancar, TROMjaro puede pedir una configuración inicial en la consola: escribe una zona horaria (p. ej. UTC) y pulsa Intro; Intro para las demás preguntas. El arranque tarda unos minutos sin aceleración por hardware.", persist: 'Guardar los cambios', internet: 'Internet', resume_saved: 'Reanudar el estado guardado', fresh: 'Empezar de cero', save_now: 'Guardar ahora', saved: 'Guardado', forget: 'Borrar el estado', saved_at: 'Estado guardado', saving: 'Guardando…', save_failed: 'Error al guardar', state_incompatible: 'El estado guardado ya no es compatible (otra CPU/RAM); puedes empezar de cero.', paste: 'Pegar texto', shot: 'Captura', engine: 'Motor', auto: 'Automático',
    eng_browser: 'En el navegador (WebAssembly)', eng_helper: 'Local, nativo (asistente HUBLOU)', eng_server: 'En el servidor (flujo de vídeo)',
    ram: 'Memoria RAM', st_idle: 'Listo', st_starting: 'Iniciando…', st_running: 'En ejecución', st_stopped: 'Detenido', st_error: 'Error',
    need64: 'Imagen de 64 bits: no puede ejecutarse en el navegador. Usa el asistente local o el servidor.',
    helper_missing: 'No se encontró el asistente local. Instálalo para velocidad nativa (KVM / WHPX / HVF).',
    get_helper: 'Descargar el asistente', helper_approve: 'Confirma en la ventana del asistente local que permites este sitio.',
    server_busy: 'El servidor está ocupado. Inténtalo de nuevo en unos minutos.', server_off: 'La ejecución en el servidor no está activada aquí.',
    custom: 'ISO propia', custom_hint: 'Elige un archivo .iso de tu equipo (solo navegador, 32 bits)',
    back: 'Atrás', left: 'Tiempo restante', noiso: 'La imagen ISO no está disponible en este servidor.', unverified: 'enlace sin verificar',
    range_note: 'La ISO se lee por fragmentos (HTTP Range); no se descarga completa.', no_engine: 'Ningún motor disponible para esta imagen.',
    demo_lead: 'Ejecuta TROMjaro ahora mismo, sin instalar nada. La imagen se lee desde el servidor y la máquina usa tu procesador y tu memoria.',
    demo_note: 'Para velocidad nativa necesitas el asistente local; si no, la sesión corre en nuestro servidor, con tiempo limitado.',
    session: 'Sesión', arch: 'Arquitectura',
  },
  pt: {
    discard_confirm: "O estado guardado será apagado definitivamente. Continuar?", persist_unsupported: "Este assistente local não consegue guardar as alterações.", state_exists: "Já existe um estado guardado; retome-o ou confirme a eliminação.",
    tagline: 'Experimente qualquer distribuição Linux diretamente no navegador',
    search: 'Procurar uma distribuição…', all: 'Todas', start: 'Iniciar', stop: 'Parar', restart: 'Reiniciar',
    fullscreen: 'Ecrã inteiro', cad: 'Ctrl+Alt+Del', sound: 'Som', hint_firstboot: "No arranque, o TROMjaro pode pedir uma configuração inicial na consola: escreva um fuso horário (p. ex. UTC) e prima Enter; Enter para as restantes perguntas. O arranque demora alguns minutos sem aceleração por hardware.", persist: 'Guardar as alterações', internet: 'Internet', resume_saved: 'Retomar o estado guardado', fresh: 'Começar do zero', save_now: 'Guardar agora', saved: 'Guardado', forget: 'Apagar o estado', saved_at: 'Estado guardado', saving: 'A guardar…', save_failed: 'Falha ao guardar', state_incompatible: 'O estado guardado já não é compatível (outro CPU/RAM); pode começar do zero.', paste: 'Colar texto', shot: 'Captura', engine: 'Motor', auto: 'Automático',
    eng_browser: 'No navegador (WebAssembly)', eng_helper: 'Local, nativo (assistente HUBLOU)', eng_server: 'No servidor (fluxo de vídeo)',
    ram: 'Memória RAM', st_idle: 'Pronto', st_starting: 'A iniciar…', st_running: 'Em execução', st_stopped: 'Parado', st_error: 'Erro',
    need64: 'Imagem de 64 bits: não pode correr no navegador. Use o assistente local ou o servidor.',
    helper_missing: 'Assistente local não encontrado. Instale-o para velocidade nativa (KVM / WHPX / HVF).',
    get_helper: 'Transferir o assistente', helper_approve: 'Confirme na janela do assistente local que permite este site.',
    server_busy: 'O servidor está ocupado. Tente novamente dentro de alguns minutos.', server_off: 'A execução no servidor não está ativada aqui.',
    custom: 'ISO própria', custom_hint: 'Escolha um ficheiro .iso do seu computador (apenas navegador, 32 bits)',
    back: 'Voltar', left: 'Tempo restante', noiso: 'A imagem ISO não está disponível neste servidor.', unverified: 'ligação não verificada',
    range_note: 'A ISO é lida por blocos (HTTP Range); não é transferida por inteiro.', no_engine: 'Nenhum motor disponível para esta imagem.',
    demo_lead: 'Execute o TROMjaro já, sem instalar nada. A imagem é lida do servidor e a máquina usa o seu processador e a sua memória.',
    demo_note: 'Para velocidade nativa precisa do assistente local; caso contrário, a sessão corre no nosso servidor, com tempo limitado.',
    session: 'Sessão', arch: 'Arquitetura',
  },
  de: {
    discard_confirm: "Der gespeicherte Zustand wird endgültig gelöscht. Fortfahren?", persist_unsupported: "Dieser lokale Helfer kann Änderungen nicht speichern.", state_exists: "Es gibt bereits einen gespeicherten Zustand; setzen Sie ihn fort oder bestätigen Sie das Löschen.",
    tagline: 'Teste jede Linux-Distribution direkt im Browser',
    search: 'Distribution suchen…', all: 'Alle', start: 'Starten', stop: 'Stoppen', restart: 'Neu starten',
    fullscreen: 'Vollbild', cad: 'Strg+Alt+Entf', sound: 'Ton', hint_firstboot: "Beim Start kann TROMjaro in der Konsole eine Ersteinrichtung verlangen: Zeitzone eingeben (z. B. UTC) und Enter drücken; bei den übrigen Fragen Enter. Ohne Hardwarebeschleunigung dauert der Start einige Minuten.", persist: 'Änderungen speichern', internet: 'Internet', resume_saved: 'Gespeicherten Zustand fortsetzen', fresh: 'Neu starten', save_now: 'Jetzt speichern', saved: 'Gespeichert', forget: 'Zustand löschen', saved_at: 'Gespeicherter Zustand', saving: 'Speichern…', save_failed: 'Speichern fehlgeschlagen', state_incompatible: 'Der gespeicherte Zustand ist nicht mehr kompatibel (andere CPU/RAM); Sie können neu starten.', paste: 'Text einfügen', shot: 'Screenshot', engine: 'Engine', auto: 'Automatisch',
    eng_browser: 'Im Browser (WebAssembly)', eng_helper: 'Lokal, nativ (HUBLOU-Helfer)', eng_server: 'Auf dem Server (Videostream)',
    ram: 'Arbeitsspeicher', st_idle: 'Bereit', st_starting: 'Startet…', st_running: 'Läuft', st_stopped: 'Gestoppt', st_error: 'Fehler',
    need64: '64-Bit-Image: läuft nicht im Browser. Nutze den lokalen Helfer oder den Server.',
    helper_missing: 'Lokaler Helfer nicht gefunden. Installiere ihn für native Geschwindigkeit (KVM / WHPX / HVF).',
    get_helper: 'Helfer herunterladen', helper_approve: 'Bestätige im Fenster des lokalen Helfers, dass du diese Seite erlaubst.',
    server_busy: 'Der Server ist ausgelastet. Versuche es in ein paar Minuten erneut.', server_off: 'Ausführung auf dem Server ist hier nicht aktiviert.',
    custom: 'Eigene ISO', custom_hint: 'Wähle eine .iso-Datei von deinem Computer (nur Browser, 32 Bit)',
    back: 'Zurück', left: 'Restzeit', noiso: 'Das ISO-Image ist auf diesem Server nicht verfügbar.', unverified: 'ungeprüfter Link',
    range_note: 'Die ISO wird stückweise gelesen (HTTP Range); sie wird nicht komplett heruntergeladen.', no_engine: 'Für dieses Image ist keine Engine verfügbar.',
    demo_lead: 'Starte TROMjaro jetzt, ohne Installation. Das Image wird vom Server gelesen, die Maschine nutzt deinen Prozessor und Speicher.',
    demo_note: 'Für native Geschwindigkeit brauchst du den lokalen Helfer; sonst läuft die Sitzung zeitlich begrenzt auf unserem Server.',
    session: 'Sitzung', arch: 'Architektur',
  },
  hu: {
    discard_confirm: "A mentett állapot véglegesen törlődik. Folytatja?", persist_unsupported: "Ez a helyi segéd nem tudja menteni a módosításokat.", state_exists: "Már van mentett állapot; folytassa, vagy erősítse meg a törlését.",
    tagline: 'Próbálj ki bármely Linux-disztribúciót közvetlenül a böngészőben',
    search: 'Disztribúció keresése…', all: 'Mind', start: 'Indítás', stop: 'Leállítás', restart: 'Újraindítás',
    fullscreen: 'Teljes képernyő', cad: 'Ctrl+Alt+Del', sound: 'Hang', hint_firstboot: "Induláskor a TROMjaro kezdeti beállítást kérhet a konzolon: írj be egy időzónát (pl. UTC), nyomj Entert; a többi kérdésnél is Enter. Hardveres gyorsítás nélkül az indulás néhány percig tart.", persist: 'Módosítások mentése', internet: 'Internet', resume_saved: 'Mentett állapot folytatása', fresh: 'Újrakezdés', save_now: 'Mentés most', saved: 'Mentve', forget: 'Állapot törlése', saved_at: 'Mentett állapot', saving: 'Mentés…', save_failed: 'A mentés sikertelen', state_incompatible: 'A mentett állapot már nem kompatibilis (más CPU/RAM); újrakezdheted.', paste: 'Szöveg beillesztése', shot: 'Képernyőkép', engine: 'Motor', auto: 'Automatikus',
    eng_browser: 'Böngészőben (WebAssembly)', eng_helper: 'Helyi, natív (HUBLOU segéd)', eng_server: 'Szerveren (videófolyam)',
    ram: 'RAM', st_idle: 'Kész', st_starting: 'Indul…', st_running: 'Fut', st_stopped: 'Leállítva', st_error: 'Hiba',
    need64: '64 bites kép: böngészőben nem futtatható. Használd a helyi segédet vagy a szervert.',
    helper_missing: 'A helyi segéd nem található. Telepítsd a natív sebességért (KVM / WHPX / HVF).',
    get_helper: 'Segéd letöltése', helper_approve: 'A helyi segéd ablakában erősítsd meg, hogy engedélyezed ezt az oldalt.',
    server_busy: 'A szerver foglalt. Próbáld újra néhány perc múlva.', server_off: 'A szerveren futtatás itt nincs engedélyezve.',
    custom: 'Saját ISO', custom_hint: 'Válassz egy .iso fájlt a gépedről (csak böngésző, 32 bit)',
    back: 'Vissza', left: 'Hátralévő idő', noiso: 'Az ISO-kép nem érhető el ezen a szerveren.', unverified: 'nem ellenőrzött hivatkozás',
    range_note: 'Az ISO-t darabokban olvassa (HTTP Range); nem tölti le teljesen.', no_engine: 'Ehhez a képhez nincs elérhető motor.',
    demo_lead: 'Futtasd a TROMjaro-t most, telepítés nélkül. A képet a szerverről olvassa, a gép a te processzorodat és memóriádat használja.',
    demo_note: 'Natív sebességhez a helyi segéd kell; különben a munkamenet időkorláttal a szerverünkön fut.',
    session: 'Munkamenet', arch: 'Architektúra',
  },
};

export const LANGS = { ro: 'Română', en: 'English', fr: 'Français', it: 'Italiano', es: 'Español', pt: 'Português', de: 'Deutsch', hu: 'Magyar' };

function detect() {
  try {
    const saved = localStorage.getItem('hublou.lang');
    if (saved && S[saved]) return saved;
  } catch { /* stocare indisponibilă */ }
  const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return S[nav] ? nav : 'en';
}

export let lang = detect();
export function setLang(l) {
  if (!S[l]) return;
  lang = l;
  try { localStorage.setItem('hublou.lang', l); } catch { /* ignorat */ }
  document.documentElement.lang = l;
}
export const t = (k) => S[lang][k] ?? S.en[k] ?? k;
export const pick = (obj) => (obj && (obj[lang] || obj.en || Object.values(obj)[0])) || '';
export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
}
document.documentElement.lang = lang;
