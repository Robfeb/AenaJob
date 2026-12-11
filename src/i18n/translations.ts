export type LanguageMode = 'ES' | 'EN' | 'GROMENAGUER';

export interface Translations {
  titleTagline: string;
  titleSubtitle: string;
  selectTerminalLabel: string;
  badgeCleared: string;
  musicClickHint: string;
  startShift: string;
  controlsTitle: string;
  controlsDesktop: string;
  controlsTouch: string;
  goalSummary: string;
  hudShiftClock: string;
  hudMarronMeter: string;
  hudFakeBusy: string;
  hudFakeBusyReady: string;
  hudExitOpen: string;
  hudExitWait: string;
  hudReachExitBefore00: string;
  hudMute: string;
  hudUnmute: string;
  hudDpadOn: string;
  hudDpadOff: string;
  touristLabel: string;
  dialoguePromptHint: string;
  btnYes: string;
  btnNo: string;
  btnGromenaguer: string;
  statusBusyTooltip: string;
  statusCoffeeHeal: string;
  statusSupervisorCatch: string;
  statusExitUnlocked: string;
  statusMachineMounted: string;
  statusMachineEmpty: string;
  hudRideMachine: string;
  hudDismountMachine: string;
  winTitle: string;
  winSubtitle: string;
  loseTitle: string;
  loseSubtitle: string;
  loseTimeoutTitle: string;
  loseTimeoutSubtitle: string;
  statMarron: string;
  statGromenaguers: string;
  statTimeLeft: string;
  btnRetry: string;
  btnNextShift: string;
  btnBackTitle: string;
  levelNames: Record<string, string>;
  levelDescs: Record<string, string>;
}

export const TRANSLATIONS: Record<LanguageMode, Translations> = {
  ES: {
    titleTagline: 'SIGILO ISOMÉTRICO AEROPORTUARIO',
    titleSubtitle: 'Sobrevive al turno de Óscar sin que te asignen ni un solo marrón.',
    selectTerminalLabel: 'SELECCIONA TERMINAL:',
    badgeCleared: 'SUPERADO',
    musicClickHint: '♪ CLIC PARA ACTIVAR MÚSICA 8-BIT',
    startShift: 'FICHAR ENTRADA',
    controlsTitle: 'CONTROLES',
    controlsDesktop: 'WASD / Flechas o Clic · SHIFT/ESPACIO: Fake-Busy · E: Fregadora con ruedas',
    controlsTouch: '1 / 2 / 3 para responder · Evita conos rojos y al Encargado',
    goalSummary: 'Aguanta 60s o cruza la terminal hasta el ascensor verde sin llegar al 100% de Marrón.',
    hudShiftClock: 'TURNO',
    hudMarronMeter: 'MARRÓN',
    hudFakeBusy: 'OCUPADO',
    hudFakeBusyReady: 'POSE OCUPADO [SHIFT]',
    hudExitOpen: '¡ASCENSOR ABIERTO!',
    hudExitWait: 'AGUANTA HASTA 00:00',
    hudReachExitBefore00: 'CRUZA AL ASCENSOR ANTES DE 00:00',
    hudMute: 'AUDIO: ON',
    hudUnmute: 'AUDIO: OFF',
    hudDpadOn: 'PAD: ON',
    hudDpadOff: 'PAD: OFF',
    touristLabel: 'TURISTA PERDIDO',
    dialoguePromptHint: '¡CONTACTO VISUAL! RESPONDE EN:',
    btnYes: '1 · YES',
    btnNo: '2 · NO',
    btnGromenaguer: '3 · GROMENAGUER',
    statusBusyTooltip: 'Inspeccionando carpeta imaginaria...',
    statusCoffeeHeal: '¡Café táctico! (-10% Marrón)',
    statusSupervisorCatch: '¡El Encargado te ha visto parado! (+45% Marrón)',
    statusExitUnlocked: '¡Fin de turno! Corre al ascensor verde.',
    statusMachineMounted: '¡Fregadora en marcha! Los turistas no te molestan.',
    statusMachineEmpty: '¡Batería agotada! A pie hasta que recargue.',
    hudRideMachine: 'SUBIR FREGADORA [E]',
    hudDismountMachine: 'BAJAR [E]',
    winTitle: '¡TURNO COMPLETADO SIN CURRAR!',
    winSubtitle: 'Óscar escapa invicto por el ascensor de personal.',
    loseTitle: '¡TE COMISTE EL MARRÓN!',
    loseSubtitle: '100% de carga laboral. Te toca facturar 40 maletas perdidas.',
    loseTimeoutTitle: '¡FIN DE TURNO SIN FICHAR!',
    loseTimeoutSubtitle: 'El reloj llegó a 00:00 antes de alcanzar la salida. ¡Horas extra gratis!',
    statMarron: 'Marrón Final',
    statGromenaguers: 'Gromenaguers Exitosos',
    statTimeLeft: 'Tiempo Restante',
    btnRetry: 'REPETIR TURNO',
    btnNextShift: 'SIGUIENTE TERMINAL',
    btnBackTitle: 'MENÚ PRINCIPAL',
    levelNames: {
      'TERM-01': 'TERM-01 · Zona de Facturación',
      'TERM-02': 'TERM-02 · Curva Duty-Free',
      'TERM-03': 'TERM-03 · Espigón de Embarque',
      'TERM-04': 'TERM-04 · Pasarela VIP y Control',
    },
    levelDescs: {
      'TERM-01': '60s en el vestíbulo escalonado entre mostradores y turistas despistados.',
      'TERM-02': '60s para cruzar la curva de tiendas Duty-Free sin ser interceptado.',
      'TERM-03': '60s en el espigón de puertas: ¡puedes conducir la fregadora con ruedas [E]!',
      'TERM-04': '60s cruzando las pasarelas entre dos Encargados sincronizados.',
    },
  },
  EN: {
    titleTagline: 'ISOMETRIC AIRPORT STEALTH',
    titleSubtitle: "Survive Óscar's airport shift without doing a single shred of actual work.",
    selectTerminalLabel: 'SELECT TERMINAL:',
    badgeCleared: 'CLEARED',
    musicClickHint: '♪ CLICK ANYWHERE FOR 8-BIT MUSIC',
    startShift: 'CLOCK IN',
    controlsTitle: 'CONTROLS',
    controlsDesktop: 'WASD / Arrows or Click · Hold SHIFT/SPACE: Fake-Busy · E: Ride Scrubber',
    controlsTouch: '1 / 2 / 3 to answer · Dodge vision cones & the Duty Supervisor',
    goalSummary: 'Survive 60s or sneak to the green staff elevator without hitting 100% Workload.',
    hudShiftClock: 'SHIFT',
    hudMarronMeter: 'WORKLOAD',
    hudFakeBusy: 'BUSY POSE',
    hudFakeBusyReady: 'FAKE-BUSY [SHIFT]',
    hudExitOpen: 'ELEVATOR UNLOCKED!',
    hudExitWait: 'HOLD OUT UNTIL 00:00',
    hudReachExitBefore00: 'REACH ELEVATOR BEFORE 00:00',
    hudMute: 'SOUND: ON',
    hudUnmute: 'SOUND: OFF',
    hudDpadOn: 'PAD: ON',
    hudDpadOff: 'PAD: OFF',
    touristLabel: 'LOST TOURIST',
    dialoguePromptHint: 'EYE CONTACT! ANSWER IN:',
    btnYes: '1 · YES',
    btnNo: '2 · NO',
    btnGromenaguer: '3 · GROMENAGUER',
    statusBusyTooltip: 'Fiercely inspecting blank clipboard...',
    statusCoffeeHeal: 'Tactical espresso! (-10% Workload)',
    statusSupervisorCatch: 'Supervisor caught you slacking! (+45% Workload)',
    statusExitUnlocked: 'Shift over! Run to the green staff elevator!',
    statusMachineMounted: 'Floor scrubber active! Tourists will ignore you.',
    statusMachineEmpty: 'Battery empty! On foot while it recharges.',
    hudRideMachine: 'RIDE SCRUBBER [E]',
    hudDismountMachine: 'DISMOUNT [E]',
    winTitle: 'SHIFT SURVIVED!',
    winSubtitle: 'Óscar slips into the staff elevator completely unbothered.',
    loseTitle: 'BURIED IN WORKLOAD!',
    loseSubtitle: '100% Marrón Meter. You are now rebooking 40 lost suitcases.',
    loseTimeoutTitle: 'CLOCKED OUT TOO LATE!',
    loseTimeoutSubtitle: 'Shift timer hit 00:00 before reaching the exit. Mandatory overtime!',
    statMarron: 'Final Workload',
    statGromenaguers: 'Gromenaguers Landed',
    statTimeLeft: 'Time Left',
    btnRetry: 'RETRY SHIFT',
    btnNextShift: 'NEXT TERMINAL',
    btnBackTitle: 'MAIN MENU',
    levelNames: {
      'TERM-01': 'TERM-01 · Check-In Hall',
      'TERM-02': 'TERM-02 · Duty-Free Dogleg',
      'TERM-03': 'TERM-03 · Boarding Finger-Pier',
      'TERM-04': 'TERM-04 · VIP Twin Skybridge',
    },
    levelDescs: {
      'TERM-01': 'Survive 60s in the stepped check-in hall behind islands and barriers.',
      'TERM-02': 'Cross the curved Duty-Free concourse to the staff exit within 60s.',
      'TERM-03': '60s delayed-flight pier: hop on the wheeled floor scrubber [E] to slip past crowds!',
      'TERM-04': 'Cross the twin-wing skybridges past two synchronized Supervisors in 60s.',
    },
  },
  GROMENAGUER: {
    titleTagline: 'SIGILO FISTRO DE LA PRADERA',
    titleSubtitle: 'Sobrevive al turno sin que te endiñen un marrón, ¡pecador de la terminal!',
    selectTerminalLabel: 'ELIGE PRADERA:',
    badgeCleared: '¡GLORIA!',
    musicClickHint: '♪ CLIC PA SONAR LA MÚSICA, JARL',
    startShift: 'AL ATAQUERL',
    controlsTitle: 'MANDOS DEL FISTRO',
    controlsDesktop: 'WASD / Flechas o Clic · SHIFT/ESPACIO: No Puedooor · E: Máquina con ruedas',
    controlsTouch: '1 / 2 / 3 pa contestar · Esquiva guiris y al Encargado',
    goalSummary: 'Aguanta 60s o escapa al ascensor verde sin petar el Marroner.',
    hudShiftClock: 'RELOJ',
    hudMarronMeter: 'MARRONER',
    hudFakeBusy: 'NO PUEDOOR',
    hudFakeBusyReady: 'CARPETA [SHIFT]',
    hudExitOpen: '¡CORRE AL ASCENSOR, JARL!',
    hudExitWait: 'AGUANTA PECADOR 00:00',
    hudReachExitBefore00: '¡ESCAPA ANTES DE 00:00, FISTRO!',
    hudMute: 'SONIDO: JARL',
    hudUnmute: 'SONIDO: OFF',
    hudDpadOn: 'PAD: ON',
    hudDpadOff: 'PAD: OFF',
    touristLabel: 'GUIRI DESPISTAO',
    dialoguePromptHint: '¡TE HA FICHADO, COBARDER!',
    btnYes: '1 · YES (PELIGRO)',
    btnNo: '2 · NO (SECO)',
    btnGromenaguer: '3 · GROMENAGUER',
    statusBusyTooltip: 'Mirando la carpeta con cara de candemor...',
    statusCoffeeHeal: '¡Cafetito de Chiquitistán! (-10% Marrón)',
    statusSupervisorCatch: '¡Te pilló el Encargado, fistro! (+45% Marrón)',
    statusExitUnlocked: '¡Hasta luego Lucas! Corre al ascensor.',
    statusMachineMounted: '¡Al ataquerl sobre ruedas! Los guiris ni te miran.',
    statusMachineEmpty: '¡Sin batería, pecador! A patita mientras recarga.',
    hudRideMachine: 'SUBIR MÁQUINA [E]',
    hudDismountMachine: 'BAJAR [E]',
    winTitle: '¡POR LA GLORIA DE MI MADRE!',
    winSubtitle: 'Óscar escapa sin dar un palo al agua. ¡Te das cuen!',
    loseTitle: '¡TE HAS COMÍO UN MARRÓN!',
    loseSubtitle: '100% de faena. Te toca cargar maletas hasta mañana.',
    loseTimeoutTitle: '¡SE ACABÓ EL RELOJ, PECADOR!',
    loseTimeoutSubtitle: 'Llegó a 00:00 sin fichar salida. ¡Te quedas de guardia nocturna!',
    statMarron: 'Marrón Final',
    statGromenaguers: 'Gromenaguers Épicos',
    statTimeLeft: 'Tiempo',
    btnRetry: 'OTRA VEZ, JARL',
    btnNextShift: 'SIGUIENTE FISTRO',
    btnBackTitle: 'MENÚ PRINCIPAL',
    levelNames: {
      'TERM-01': 'TERM-01 · La Pradera Facturadora',
      'TERM-02': 'TERM-02 · La Curva del Perfume',
      'TERM-03': 'TERM-03 · Espigón del Candemor',
      'TERM-04': 'TERM-04 · Pasarela Siete Caballos',
    },
    levelDescs: {
      'TERM-01': '60 segunditos de gloria esquivando guiris con mapa en mano.',
      'TERM-02': '60s pa cruzar la curva del Duty-Free sin que te fiche naide.',
      'TERM-03': '60s en el espigón: ¡móntate en la fregadora con ruedas [E], fistro!',
      'TERM-04': '60s por las pasarelas con dos Encargados. ¡No puedooor!',
    },
  },
};

const STORAGE_LANG_KEY = 'aenajob.lang';

class I18nStore {
  private current: LanguageMode = 'ES';

  constructor() {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_LANG_KEY);
      if (saved === 'ES' || saved === 'EN' || saved === 'GROMENAGUER') {
        this.current = saved;
      }
    }
  }

  public getLang(): LanguageMode {
    return this.current;
  }

  public setLang(lang: LanguageMode): void {
    this.current = lang;
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_LANG_KEY, lang);
    }
  }

  public cycleLang(): LanguageMode {
    const order: LanguageMode[] = ['ES', 'EN', 'GROMENAGUER'];
    const next = order[(order.indexOf(this.current) + 1) % order.length];
    this.setLang(next);
    return next;
  }

  public t(): Translations {
    return TRANSLATIONS[this.current];
  }
}

export const i18n = new I18nStore();
