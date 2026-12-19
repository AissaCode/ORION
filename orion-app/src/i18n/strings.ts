import type { SupportedLanguage } from '../types';

export interface UiStrings {
  tagline: string;
  idle: string;
  listening: string;
  thinking: string;
  speaking: string;
  error: string;
  tapToSpeak: string;
  tapToStop: string;
  interrupt: string;
  chatPlaceholder: string;
  newChat: string;
  history: string;
  settings: string;
  home: string;
  chat: string;
  noHistory: string;
  copy: string;
  copied: string;
  regenerate: string;
  playAudio: string;
  backendOnline: string;
  backendOffline: string;
  keyMissing: string;
  micPermissionDenied: string;
  delete: string;
  rename: string;
  cancel: string;
  save: string;
}

export const UI_STRINGS: Record<SupportedLanguage, UiStrings> = {
  en: {
    tagline: 'Personal AI Companion',
    idle: 'Ready when you are',
    listening: 'Listening…',
    thinking: 'Thinking…',
    speaking: 'Speaking…',
    error: 'Connection issue',
    tapToSpeak: 'Tap orb to talk',
    tapToStop: 'Tap to send',
    interrupt: 'Tap to interrupt',
    chatPlaceholder: 'Message ORION…',
    newChat: 'New Chat',
    history: 'History',
    settings: 'Settings',
    home: 'Voice',
    chat: 'Chat',
    noHistory: 'No conversations yet.',
    copy: 'Copy',
    copied: 'Copied',
    regenerate: 'Retry',
    playAudio: 'Play',
    backendOnline: 'Backend Connected',
    backendOffline: 'Backend Unreachable',
    keyMissing: 'FAL_KEY Not Set',
    micPermissionDenied: 'Microphone permission is required for voice chat.',
    delete: 'Delete',
    rename: 'Rename',
    cancel: 'Cancel',
    save: 'Save',
  },
  ar: {
    tagline: 'رفيقك الشخصي بالذكاء الاصطناعي',
    idle: 'جاهز عندما تكون مستعداً',
    listening: 'أستمع إليك…',
    thinking: 'أفكّر…',
    speaking: 'أتحدّث…',
    error: 'مشكلة في الاتصال',
    tapToSpeak: 'اضغط على الكرة للتحدث',
    tapToStop: 'اضغط للإرسال',
    interrupt: 'اضغط للمقاطعة',
    chatPlaceholder: 'راسل أوريون…',
    newChat: 'محادثة جديدة',
    history: 'السجل',
    settings: 'الإعدادات',
    home: 'الصوت',
    chat: 'الدردشة',
    noHistory: 'لا توجد محادثات بعد.',
    copy: 'نسخ',
    copied: 'تم النسخ',
    regenerate: 'إعادة',
    playAudio: 'تشغيل',
    backendOnline: 'الخادم متصل',
    backendOffline: 'تعذّر الاتصال بالخادم',
    keyMissing: 'مفتاح FAL_KEY غير مضبوط',
    micPermissionDenied: 'إذن الميكروفون مطلوب للمحادثة الصوتية.',
    delete: 'حذف',
    rename: 'إعادة تسمية',
    cancel: 'إلغاء',
    save: 'حفظ',
  },
  dz: {
    tagline: 'صاحبك الذكي لي يعاونك كل يوم',
    idle: 'واجد وقت ما تحب',
    listening: 'راني نسمع فيك…',
    thinking: 'راني نخمّم…',
    speaking: 'راني نهدر…',
    error: 'كاين مشكل في الكونكسيون',
    tapToSpeak: 'عبّز على الكرة باش تهدر',
    tapToStop: 'عبّز باش تبعث',
    interrupt: 'عبّز باش تقطع',
    chatPlaceholder: 'اكتب لأوريون…',
    newChat: 'محادثة جديدة',
    history: 'السجل',
    settings: 'الإعدادات',
    home: 'الصوت',
    chat: 'الشات',
    noHistory: 'ماكانش محادثات دوك.',
    copy: 'نسخ',
    copied: 'تنسخ',
    regenerate: 'عاود',
    playAudio: 'اسمع',
    backendOnline: 'السيرفر مكونكتي',
    backendOffline: 'ما قدرتش نوصل للسيرفر',
    keyMissing: 'مفتاح FAL_KEY ناقص',
    micPermissionDenied: 'لازم تمدّ صلاحية الميكرو باش تهدر.',
    delete: 'محو',
    rename: 'بدّل الاسم',
    cancel: 'إلغاء',
    save: 'حفظ',
  },
  fr: {
    tagline: 'Compagnon IA Personnel',
    idle: 'Prêt quand vous l’êtes',
    listening: 'À l’écoute…',
    thinking: 'Réflexion…',
    speaking: 'Je parle…',
    error: 'Problème de connexion',
    tapToSpeak: 'Touchez l’orbe pour parler',
    tapToStop: 'Touchez pour envoyer',
    interrupt: 'Touchez pour interrompre',
    chatPlaceholder: 'Écrire à ORION…',
    newChat: 'Nouveau chat',
    history: 'Historique',
    settings: 'Réglages',
    home: 'Voix',
    chat: 'Chat',
    noHistory: 'Aucune conversation pour le moment.',
    copy: 'Copier',
    copied: 'Copié',
    regenerate: 'Réessayer',
    playAudio: 'Écouter',
    backendOnline: 'Serveur connecté',
    backendOffline: 'Serveur inaccessible',
    keyMissing: 'FAL_KEY non configurée',
    micPermissionDenied: 'L’autorisation micro est requise pour la voix.',
    delete: 'Supprimer',
    rename: 'Renommer',
    cancel: 'Annuler',
    save: 'Enregistrer',
  },
  auto: {
    tagline: 'Personal AI Companion',
    idle: 'Ready when you are',
    listening: 'Listening…',
    thinking: 'Thinking…',
    speaking: 'Speaking…',
    error: 'Connection issue',
    tapToSpeak: 'Tap orb to talk',
    tapToStop: 'Tap to send',
    interrupt: 'Tap to interrupt',
    chatPlaceholder: 'Message ORION…',
    newChat: 'New Chat',
    history: 'History',
    settings: 'Settings',
    home: 'Voice',
    chat: 'Chat',
    noHistory: 'No conversations yet.',
    copy: 'Copy',
    copied: 'Copied',
    regenerate: 'Retry',
    playAudio: 'Play',
    backendOnline: 'Backend Connected',
    backendOffline: 'Backend Unreachable',
    keyMissing: 'FAL_KEY Not Set',
    micPermissionDenied: 'Microphone permission is required for voice chat.',
    delete: 'Delete',
    rename: 'Rename',
    cancel: 'Cancel',
    save: 'Save',
  },
};

export function isRtl(lang: SupportedLanguage): boolean {
  return lang === 'ar' || lang === 'dz';
}
