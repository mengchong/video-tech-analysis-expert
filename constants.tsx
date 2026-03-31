
import { VideoAnalysisData, RadarMetric, VideoModelOption } from './types';

export const INITIAL_ANALYSIS: VideoAnalysisData = {
  summary: "该视频展示了一段具有高度艺术感的数字渲染景观。视频采用了典型的中式/日式古风场景，通过阴郁的天气系统和动态植被营造了极佳的氛围感，但在移动端社交平台的压缩下，画质细节有明显的损失。",
  sections: [
    {
      title: "画质与色彩",
      metric: "High Dynamic Range (Visual Sim)",
      description: "色彩基调以翠绿色 and 暗灰色为主，对比度较高，具有电影质感。",
      advantages: [
        "动态范围处理优秀，阴影处的细节与亮部云层的对比自然。",
        "色彩饱和度适中，植被的翠绿色在暗调背景下非常突出。"
      ],
      disadvantages: [
        "存在明显的视频压缩痕迹（Blockiness），尤其是在云层 and 阴影区域。",
        "高频细节（如远处的树叶）在动态过程中出现模糊。"
      ],
      score: 82
    },
    {
      title: "分辨率与帧率",
      metric: "1080x1920 @ 30fps (Effective)",
      description: "视频比例为 9:16 竖屏，符合短视频平台标准。",
      advantages: [
        "在手机端观看时清晰度尚可，构图完整。",
        "运动平滑度较好，无肉眼可见的掉帧现象。"
      ],
      disadvantages: [
        "码率不足导致运动时的像素毛刺感。",
        "缺乏 60fps 的极致丝滑感，对于这种大范围景观移动略显滞后。"
      ],
      score: 75
    },
    {
      title: "运镜方式",
      metric: "Cinematic Tracking & Panning",
      description: "采用了平滑的横移（Track）与推拉（Dolly）镜头，模拟摄影机稳定器的轨迹。",
      advantages: [
        "运镜极其平稳，具有很强的代入感。",
        "构图逻辑清晰，始终将画面重心引导向远处的建筑或开阔的路径。",
      ],
      disadvantages: [
        "运镜速度过于恒定，缺乏动态的快慢节奏变化（Ramping）。",
        "视角转换略显单一。"
      ],
      score: 90
    },
    {
      title: "剪辑与转场",
      metric: "Direct Cut / Standard Beats",
      description: "视频通过简单的硬切（Hard Cut）连接不同机位。",
      advantages: [
        "剪辑点与音乐的节奏重音（Downbeat）配合良好。",
        "叙事逻辑通顺，从开阔路口引向隐秘建筑。"
      ],
      disadvantages: [
        "转场方式过于基础，缺乏创意性的遮挡转场或无缝转场。",
        "剪辑频率单一，未能体现景观的宏大与细节的快速切换。"
      ],
      score: 68
    },
    {
      title: "音效处理",
      metric: "Atmospheric Ambient Audio",
      description: "背景音乐采用人声吟唱（Chanting）配合空灵的合成器音效。",
      advantages: [
        "音画合一度极高，音乐风格完美契合场景的阴郁、神秘感。",
        "空间混响处理得当，增强了场景的深邃感。"
      ],
      disadvantages: [
        "缺乏环境音效（Foley），如风声、树叶摩擦声或雨声，导致沉浸感不足。",
        "音量平衡略显单薄，低音表现不足。"
      ],
      score: 85
    }
  ],
  recommendations: [
    {
      title: "提升画面清晰度建议",
      details: [
        "导出前应用 AI 锐化算法（如 Topaz Video AI），重点增强植被边缘。",
        "增加导出码率（Bitrate），建议使用 H.265 编码以在相同体积下保留更多细节。",
        "录制原始素材时开启 4K 模式，降采样至 1080P 以获得更高的像素密度。"
      ]
    },
    {
      title: "优化剪辑节奏建议",
      details: [
        "引入‘动静结合’，在长镜头中加入微小的变速（Speed Ramp），增强视觉张力。",
        "尝试使用‘遮挡转场’（Mask Transition），利用近处的树木或建筑物作为遮挡物切换场景。",
        "增加环境音层（Ambient Layer），叠加自然界的采样音效（雨声、虫鸣），实现视听立体的沉浸式体验。"
      ]
    }
  ]
};

export const RADAR_DATA: RadarMetric[] = [
  { subject: '画质', A: 82, fullMark: 100 },
  { subject: '帧率', A: 75, fullMark: 100 },
  { subject: '运镜', A: 90, fullMark: 100 },
  { subject: '剪辑', A: 68, fullMark: 100 },
  { subject: '音效', A: 85, fullMark: 100 },
];

export const STYLE_PRESETS = [
  { id: 'cyberpunk', name: '赛博朋克 (Cyberpunk)', emoji: '🌃' },
  { id: 'inkwash', name: '水墨丹青 (Ink Wash)', emoji: '🖌️' },
  { id: 'scifi', name: '科幻未来 (Sci-Fi)', emoji: '🚀' },
  { id: 'wesanderson', name: '安德森美学 (Wes Anderson)', emoji: '🍿' },
  { id: 'noir', name: '黑色电影 (Noir)', emoji: '🌑' },
  { id: 'custom', name: '自定义风格', emoji: '🎨' },
];

export const VIDEO_MODEL_OPTIONS: VideoModelOption[] = [
  {
    id: 'veo',
    name: 'Veo 3.1 Pro',
    description: '电影级画质，极致运镜细节，适合高保真成品。',
    badge: '高画质'
  },
  {
    id: 'pollinations',
    name: 'Pollinations AI',
    description: '极速生成，风格化强烈，适合快速构思与验证创意。',
    badge: '极速'
  }
];
