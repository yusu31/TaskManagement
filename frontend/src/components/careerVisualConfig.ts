import type { CareerPath } from '../types/career';

export interface VisualConfig {
  // ベースボディカラー（ラジアルグラデーション）
  bodyBase: string;
  bodyHighlight: string;
  bodyShadow: string;
  // スーツ/服の色
  suitBase: string;
  suitHighlight: string;
  suitShadow: string;
  // 肌の色
  skinBase: string;
  skinHighlight: string;
  // 目のスタイル
  eyeStyle: 'round' | 'sharp' | 'sleepy' | 'determined';
  // アクセサリー
  accessory: 'none' | 'tie' | 'briefcase' | 'heels' | 'coffee' | 'crown' | 'glasses' | 'badge';
  // 背景オーラ
  aura: 'none' | 'soft' | 'fire' | 'glow' | 'mist';
  // 体型
  bodyShape: 'round' | 'slim' | 'tall';
}

// ビジュアルステージを取得（level と careerPath から）
export function getVisualStage(level: number): 1 | 2 | 3 | 4 {
  if (level <= 2) return 1;
  if (level <= 4) return 2;
  if (level <= 6) return 3;
  return 4;
}

// パスとステージからconfig取得（NEUTRAL は stage 1-2 のみ）
export function getConfig(level: number, careerPath: CareerPath): VisualConfig {
  const stage = getVisualStage(level);
  const path = careerPath === 'NEUTRAL' ? 'NEUTRAL' : careerPath;
  const key = `${path}_${stage}` as keyof typeof VISUAL_CONFIGS;
  return VISUAL_CONFIGS[key] ?? VISUAL_CONFIGS['NEUTRAL_1'];
}

const VISUAL_CONFIGS: Record<string, VisualConfig> = {
  // ========== NEUTRAL（Lv1-2）==========
  NEUTRAL_1: {
    bodyBase: '#a8d8f0',
    bodyHighlight: '#d4f0ff',
    bodyShadow: '#6ab0d8',
    suitBase: '#f0f4f8',
    suitHighlight: '#ffffff',
    suitShadow: '#c8d4e0',
    skinBase: '#ffdbb5',
    skinHighlight: '#ffe8cc',
    eyeStyle: 'round',
    accessory: 'badge',
    aura: 'none',
    bodyShape: 'round',
  },
  NEUTRAL_2: {
    bodyBase: '#90c8e8',
    bodyHighlight: '#c0e4f8',
    bodyShadow: '#58a8cc',
    suitBase: '#e8ecf0',
    suitHighlight: '#f8fafc',
    suitShadow: '#b8c8d8',
    skinBase: '#ffd4a0',
    skinHighlight: '#ffe4b8',
    eyeStyle: 'round',
    accessory: 'badge',
    aura: 'soft',
    bodyShape: 'round',
  },

  // ========== SALARYMAN（Lv3-8）==========
  SALARYMAN_2: {
    bodyBase: '#4a7faa',
    bodyHighlight: '#7aafda',
    bodyShadow: '#2a5f8a',
    suitBase: '#2a4060',
    suitHighlight: '#4a6080',
    suitShadow: '#0a2040',
    skinBase: '#ffc890',
    skinHighlight: '#ffd8a8',
    eyeStyle: 'determined',
    accessory: 'tie',
    aura: 'none',
    bodyShape: 'tall',
  },
  SALARYMAN_3: {
    bodyBase: '#2a5888',
    bodyHighlight: '#5a88b8',
    bodyShadow: '#0a3868',
    suitBase: '#1a2e48',
    suitHighlight: '#3a4e68',
    suitShadow: '#0a1e38',
    skinBase: '#ffbc88',
    skinHighlight: '#ffcc98',
    eyeStyle: 'sharp',
    accessory: 'briefcase',
    aura: 'soft',
    bodyShape: 'tall',
  },
  SALARYMAN_4: {
    bodyBase: '#0a2040',
    bodyHighlight: '#2a4060',
    bodyShadow: '#000a20',
    suitBase: '#080c14',
    suitHighlight: '#181c24',
    suitShadow: '#000008',
    skinBase: '#ffb080',
    skinHighlight: '#ffc090',
    eyeStyle: 'sharp',
    accessory: 'crown',
    aura: 'fire',
    bodyShape: 'tall',
  },

  // ========== CAREER_WOMAN（Lv3-8）==========
  CAREER_WOMAN_2: {
    bodyBase: '#e888a8',
    bodyHighlight: '#f8b8d0',
    bodyShadow: '#c86888',
    suitBase: '#b04870',
    suitHighlight: '#d06890',
    suitShadow: '#902858',
    skinBase: '#ffe0c0',
    skinHighlight: '#fff0d8',
    eyeStyle: 'determined',
    accessory: 'heels',
    aura: 'none',
    bodyShape: 'slim',
  },
  CAREER_WOMAN_3: {
    bodyBase: '#c05880',
    bodyHighlight: '#e088a8',
    bodyShadow: '#a03860',
    suitBase: '#801848',
    suitHighlight: '#a03868',
    suitShadow: '#600028',
    skinBase: '#ffd8b0',
    skinHighlight: '#ffe8c8',
    eyeStyle: 'sharp',
    accessory: 'glasses',
    aura: 'soft',
    bodyShape: 'slim',
  },
  CAREER_WOMAN_4: {
    bodyBase: '#800040',
    bodyHighlight: '#b03068',
    bodyShadow: '#500020',
    suitBase: '#3a0020',
    suitHighlight: '#6a2048',
    suitShadow: '#200010',
    skinBase: '#ffcca0',
    skinHighlight: '#ffdcb8',
    eyeStyle: 'sharp',
    accessory: 'crown',
    aura: 'glow',
    bodyShape: 'slim',
  },

  // ========== ANNUI（Lv3-8）==========
  ANNUI_2: {
    bodyBase: '#8878c8',
    bodyHighlight: '#b8a8f0',
    bodyShadow: '#6858a8',
    suitBase: '#4a3880',
    suitHighlight: '#6a58a0',
    suitShadow: '#2a1860',
    skinBase: '#e8d0f0',
    skinHighlight: '#f8e8ff',
    eyeStyle: 'sleepy',
    accessory: 'coffee',
    aura: 'none',
    bodyShape: 'round',
  },
  ANNUI_3: {
    bodyBase: '#5848a0',
    bodyHighlight: '#8878c8',
    bodyShadow: '#382880',
    suitBase: '#2a1860',
    suitHighlight: '#4a3880',
    suitShadow: '#100840',
    skinBase: '#d8c0e8',
    skinHighlight: '#e8d0f8',
    eyeStyle: 'sleepy',
    accessory: 'coffee',
    aura: 'soft',
    bodyShape: 'round',
  },
  ANNUI_4: {
    bodyBase: '#201040',
    bodyHighlight: '#503880',
    bodyShadow: '#100820',
    suitBase: '#100828',
    suitHighlight: '#301848',
    suitShadow: '#040010',
    skinBase: '#c8a8e0',
    skinHighlight: '#d8b8f0',
    eyeStyle: 'sleepy',
    accessory: 'crown',
    aura: 'mist',
    bodyShape: 'round',
  },
};
