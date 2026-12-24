export interface AppConfig {
  name: string;
  nameZh: string;
  fromName: string;
  hasVoiceMessage: boolean;
  unlockAt: string | null;
}

export const config: AppConfig = {
  name: 'Feng Meng',
  nameZh: '',
  fromName: 'Your FF Emu',
  hasVoiceMessage: false,
  unlockAt: null,
};

export function getDisplayName(cfg: AppConfig = config): string {
  return cfg.nameZh.trim() ? cfg.nameZh.trim() : cfg.name;
}
