import type { LanguageMode } from '../i18n/translations.ts';

export type DialogueChoice = 'YES' | 'NO' | 'GROMENAGUER' | 'TIMEOUT';
export type QuestionKind = 'yesno_confirm' | 'help_request' | 'queue_confusion';

export interface TouristPrompt {
  id: string;
  englishLine: string;
  kind: QuestionKind;
}

export interface EncounterOutcome {
  marronDelta: number;
  stunSeconds: number;
  success: boolean;
  oscarLine: string;
  touristReaction: string;
  isGromenaguerWin: boolean;
}

export const TOURIST_PROMPTS: ReadonlyArray<TouristPrompt> = [
  {
    id: 'gate-b42',
    englishLine: 'Excuse me, where is gate B42 for the connecting flight to Düsseldorf?',
    kind: 'help_request',
  },
  {
    id: 'delayed-baggage',
    englishLine: 'Can you help me rebook my delayed baggage? My stroller is missing!',
    kind: 'help_request',
  },
  {
    id: 'passport-or-taxfree',
    englishLine: 'Is this the queue for passport control or tax-free refund?',
    kind: 'queue_confusion',
  },
  {
    id: 'is-terminal-1',
    englishLine: 'Sorry! Quick question: is this Terminal 1?',
    kind: 'yesno_confirm',
  },
  {
    id: 'boarding-pass-print',
    englishLine: 'Could you walk me to the kiosk and print my boarding pass?',
    kind: 'help_request',
  },
  {
    id: 'is-checkin-open',
    englishLine: 'Excuse me, is check-in open for Madrid right now?',
    kind: 'yesno_confirm',
  },
  {
    id: 'wifi-password',
    englishLine: 'Why is my boarding app saying gate closed? Can you call the pilot?!',
    kind: 'queue_confusion',
  },
];

export function pickTouristPrompt(rng: () => number = Math.random): TouristPrompt {
  const idx = Math.floor(rng() * TOURIST_PROMPTS.length) % TOURIST_PROMPTS.length;
  return TOURIST_PROMPTS[idx];
}

const OSCAR_GROMENAGUER_LINES: Record<LanguageMode, string[]> = {
  ES: [
    '¡Gromenaguer! Gate seven-fistro straight ahead, ¡te das cuen!',
    '¡Siete caballos vienen de Bonanza! Follow the green light, my friend!',
    '¡No puedooor, check-in is candemor! ¡Al ataquerl!',
  ],
  EN: [
    'Gromenaguer! Gate seven-fistro straight ahead, my friend!',
    'Yes-yes, very gromenaguer! Follow the blinking green sign!',
    'Absolutely candemor! Check-in is right over there, goodbye!',
  ],
  GROMENAGUER: [
    '¡JARL! ¡Gromenaguer de la pradera, siete caballos pa Düsseldorf!',
    '¡Fistro pecador, boarding is candemor! ¡Hasta luego Lucas!',
    '¡No puedooor con el tax-free, te das cuen!',
  ],
};

/**
 * Resolves Óscar's response to a Lost Tourist encounter.
 * Mixes question-type fit, Supervisor earshot check, and Gromenaguer brain-short-circuit odds.
 */
export function resolveTouristDialogue(
  prompt: TouristPrompt,
  choice: DialogueChoice,
  supervisorInEarshot: boolean,
  lang: LanguageMode,
  rng: () => number = Math.random
): EncounterOutcome {
  if (choice === 'TIMEOUT') {
    return {
      marronDelta: 25,
      stunSeconds: 2.0,
      success: false,
      oscarLine:
        lang === 'EN'
          ? 'Uhhh... boarding... yes... *sweats nervously*'
          : 'Ehhh... *suda frío* ...un momento...',
      touristReaction: 'Are you okay?! Please get your manager!',
      isGromenaguerWin: false,
    };
  }

  if (choice === 'YES') {
    if (prompt.kind === 'yesno_confirm') {
      return {
        marronDelta: 0,
        stunSeconds: 4.5,
        success: true,
        oscarLine: lang === 'EN' ? 'YES! Straight ahead!' : '¡YES! ¡Todo recto!',
        touristReaction: 'Oh wonderful, thank you so much!',
        isGromenaguerWin: false,
      };
    }

    // Saying YES to a help request or A-or-B question traps Óscar with work!
    return {
      marronDelta: 22,
      stunSeconds: 2.2,
      success: false,
      oscarLine:
        lang === 'EN'
          ? 'YES?! Wait—no, I just meant...'
          : '¿YES? ¡Tierra trágame, ahora me sigue!',
      touristReaction: 'Great! Let me show you all 4 of my suitcases!',
      isGromenaguerWin: false,
    };
  }

  if (choice === 'NO') {
    if (supervisorInEarshot) {
      return {
        marronDelta: 20,
        stunSeconds: 3.5,
        success: false,
        oscarLine: lang === 'EN' ? 'NO. Next counter.' : 'NO. Mostrador de al lado.',
        touristReaction: 'Excuse me?! How rude! Look, a supervisor!',
        isGromenaguerWin: false,
      };
    }

    return {
      marronDelta: prompt.kind === 'yesno_confirm' ? 5 : 0,
      stunSeconds: 4.0,
      success: true,
      oscarLine:
        lang === 'EN'
          ? 'NO. Computer says NO.'
          : 'NO. Sistema caído, sorry.',
      touristReaction: 'Oh... uh... maybe I read the map upside down?',
      isGromenaguerWin: false,
    };
  }

  // GROMENAGUER wildcard!
  const lines = OSCAR_GROMENAGUER_LINES[lang];
  const line = lines[Math.floor(rng() * lines.length) % lines.length];
  const roll = rng();

  if (roll < 0.78) {
    return {
      marronDelta: 0,
      stunSeconds: 6.5,
      success: true,
      oscarLine: line,
      touristReaction: '...Gromen-what?! *brain short-circuits*',
      isGromenaguerWin: true,
    };
  }

  return {
    marronDelta: 10,
    stunSeconds: 3.5,
    success: false,
    oscarLine: line,
    touristReaction: '...Wait. Did you just say "fistro"?',
    isGromenaguerWin: false,
  };
}
