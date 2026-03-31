
export interface AnalysisSection {
  title: string;
  metric: string;
  description: string;
  advantages: string[];
  disadvantages: string[];
  score: number;
}

export interface VideoAnalysisData {
  summary: string;
  sections: AnalysisSection[];
  recommendations: {
    title: string;
    details: string[];
  }[];
}

export interface RadarMetric {
  subject: string;
  A: number;
  fullMark: number;
}

export interface StyleVariation {
  styleName: string;
  conceptName: string;
  visualDescription: string;
  lightingAdjustments: string;
  cameraMovementPivot: string;
  audioAtmosphere: string;
  promptForImage: string;
}

export type VideoModelProvider = 'veo' | 'pollinations';

export type VideoResolution = '480p' | '720p' | '1080p';
export type VideoFramerate = 30 | 60;
export type VideoAspectRatio = '9:16' | '16:9' | '1:1' | '4:3';

export interface VideoModelOption {
  id: VideoModelProvider;
  name: string;
  description: string;
  badge: string;
}
