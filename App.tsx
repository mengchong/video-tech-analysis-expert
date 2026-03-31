
import React, { useState, useRef, useEffect } from 'react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  ResponsiveContainer 
} from 'recharts';
import { GoogleGenAI, Type } from '@google/genai';
import { VideoAnalysisData, RadarMetric } from './types';
import { INITIAL_ANALYSIS } from './constants';
import AnalysisCard from './components/AnalysisCard';
import CreativeStudio from './components/CreativeStudio';

const App: React.FC = () => {
  const [data, setData] = useState<VideoAnalysisData | null>(null);
  const [loading, setLoading] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Derive radar data from current analysis data
  const getRadarData = (analysis: VideoAnalysisData | null): RadarMetric[] => {
    if (!analysis) return [];
    return analysis.sections.map(s => ({
      subject: s.title,
      A: s.score,
      fullMark: 100
    }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setVideoSrc(url);
      setData(null); // Clear previous analysis
    }
  };

  const captureFrames = async (): Promise<string[]> => {
    const video = videoRef.current;
    if (!video) return [];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const timestamps = [0, video.duration * 0.25, video.duration * 0.5, video.duration * 0.75];
    const frames: string[] = [];

    for (const time of timestamps) {
      video.currentTime = time;
      await new Promise((r) => (video.onseeked = r));
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push(canvas.toDataURL('image/jpeg', 0.8).split(',')[1]);
    }
    return frames;
  };

  const startAnalysis = async () => {
    if (!videoSrc) return;
    setAnalyzing(true);
    setLoading(true);

    try {
      const frames = await captureFrames();
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const prompt = `你是一位顶尖的视频技术总监。请根据提供的视频帧，深度分析该视频的技术指标：
      1. 画质与色彩 (Image Quality & Color)
      2. 分辨率与帧率 (Resolution & Frame Rate - 从视觉观感推断)
      3. 运镜方式 (Camera Movement)
      4. 剪辑转场 (Editing & Transitions)
      5. 音效处理 (Sound Processing - 请根据画面节奏和转场推断可能的音效处理方式)

      请以 JSON 格式输出分析结果，必须包含以下字段：
      - summary (string): 视频整体技术评价
      - sections (Array): 每个元素包含 title, metric, description, advantages (Array of strings), disadvantages (Array of strings), score (number 0-100)
      - recommendations (Array): 每个元素包含 title, details (Array of strings)

      要求：评价必须客观、专业，包含优势与缺陷，并给出提升清晰度和优化节奏的具体建议。`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { text: prompt },
            ...frames.map(f => ({ inlineData: { mimeType: 'image/jpeg', data: f } }))
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              sections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    metric: { type: Type.STRING },
                    description: { type: Type.STRING },
                    advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                    disadvantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                    score: { type: Type.NUMBER }
                  },
                  required: ["title", "metric", "description", "advantages", "disadvantages", "score"]
                }
              },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    details: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ["title", "details"]
                }
              }
            },
            required: ["summary", "sections", "recommendations"]
          }
        }
      });

      const result = JSON.parse(response.text);
      setData(result);
    } catch (error) {
      console.error("Analysis failed:", error);
      alert("分析失败，请重试。");
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 md:px-8">
      {/* Header */}
      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
            视频技术分析专家
          </h1>
          <p className="text-slate-400 max-w-2xl">
            上传你的视频，利用 AI 深度解析画质、运镜、剪辑及音效指标，并获取优化建议。
          </p>
        </div>
        <div className="flex gap-4">
          <input 
            type="file" 
            accept="video/*" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileUpload}
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="bg-slate-800 hover:bg-slate-700 text-white px-6 py-2 rounded-lg font-semibold transition-all border border-slate-700"
          >
            {videoSrc ? '更换视频' : '上传视频'}
          </button>
          {videoSrc && !data && !loading && (
            <button 
              onClick={startAnalysis}
              className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-semibold shadow-lg shadow-blue-900/40 transition-all animate-pulse"
            >
              开始深度分析
            </button>
          )}
        </div>
      </header>

      {/* Loading State */}
      {loading && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center space-y-4">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
          <div className="text-center">
            <p className="text-xl font-bold text-white">正在扫描视频帧...</p>
            <p className="text-slate-400 text-sm mt-1">AI 正在评估运镜、剪辑与色彩表现</p>
          </div>
        </div>
      )}

      {/* Initial/Empty State */}
      {!videoSrc && !data && (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-800 rounded-3xl p-20 flex flex-col items-center justify-center text-center cursor-pointer hover:border-blue-500/50 hover:bg-slate-900/30 transition-all group"
        >
          <div className="bg-slate-900 p-6 rounded-full mb-6 group-hover:scale-110 transition-transform">
            <svg className="w-12 h-12 text-slate-500 group-hover:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">点击或拖拽上传视频</h2>
          <p className="text-slate-500">支持 MP4, MOV, WebM 等主流视频格式</p>
        </div>
      )}

      {/* Analysis Grid */}
      {(videoSrc || data) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Visuals & Metrics Overview */}
          <div className="lg:col-span-5 space-y-8">
            {/* Video Preview Aspect */}
            <div className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative aspect-[9/16] max-h-[700px] mx-auto group">
              {videoSrc ? (
                <video 
                  ref={videoRef}
                  src={videoSrc} 
                  className="w-full h-full object-cover"
                  controls
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-900">
                  <span className="text-slate-700">等待上传...</span>
                </div>
              )}
              {data && (
                <div className="absolute bottom-6 left-6 right-6 z-20 pointer-events-none">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="bg-blue-600 text-[10px] font-bold px-2 py-0.5 rounded uppercase">PRO_ANALYSIS</span>
                    <span className="text-xs text-white/80 drop-shadow-lg font-semibold">Technical Analysis Layer</span>
                  </div>
                  <p className="text-sm text-white drop-shadow-md line-clamp-3 italic leading-relaxed">
                    "{data.summary}"
                  </p>
                </div>
              )}
            </div>

            {/* Radar Chart Section */}
            {data && (
              <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 h-80">
                <h3 className="text-sm font-semibold text-slate-400 mb-4 uppercase tracking-widest">综合能力分布图</h3>
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={getRadarData(data)}>
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                      name="Score"
                      dataKey="A"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.6}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Right Column: Detailed Breakdown */}
          {data && (
            <div className="lg:col-span-7 space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                 {data.sections.slice(0, 2).map((section, idx) => (
                   <AnalysisCard key={idx} section={section} />
                 ))}
              </div>
              
              <div className="space-y-6">
                {data.sections.slice(2).map((section, idx) => (
                  <AnalysisCard key={idx} section={section} fullWidth />
                ))}
              </div>

              {/* Recommendations Section */}
              <div className="mt-10 pt-8 border-t border-slate-800">
                 <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                   <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                   </svg>
                   优化方案与技术调整建议
                 </h2>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   {data.recommendations.map((rec, idx) => (
                     <div key={idx} className="bg-slate-900/40 p-6 rounded-xl border border-slate-800 hover:border-blue-500/30 transition-colors">
                       <h4 className="text-lg font-semibold text-blue-400 mb-4">{rec.title}</h4>
                       <ul className="space-y-3">
                         {rec.details.map((detail, dIdx) => (
                           <li key={dIdx} className="flex gap-3 text-sm text-slate-300 leading-relaxed">
                             <span className="text-blue-500 mt-1">•</span>
                             {detail}
                           </li>
                         ))}
                       </ul>
                     </div>
                   ))}
                 </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Creative Studio Section */}
      {data && <CreativeStudio analysis={data} />}

      {/* Footer */}
      <footer className="mt-20 py-8 border-t border-slate-900 flex flex-col md:flex-row justify-between items-center gap-4">
        <p className="text-slate-500 text-sm">© 2024 VideoTech Analysis Tools. 仅供学术与技术分析使用。</p>
        <div className="flex gap-6">
          <button className="text-slate-400 hover:text-white text-sm transition-colors">导出分析结果</button>
          <button className="text-slate-400 hover:text-white text-sm transition-colors">核心算法文档</button>
        </div>
      </footer>
    </div>
  );
};

export default App;
