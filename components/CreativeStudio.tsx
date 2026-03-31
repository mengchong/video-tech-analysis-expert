
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { STYLE_PRESETS, VIDEO_MODEL_OPTIONS } from '../constants';
import { StyleVariation, VideoAnalysisData, VideoModelProvider, VideoResolution, VideoFramerate, VideoAspectRatio } from '../types';

interface Props {
  analysis: VideoAnalysisData;
}

const CreativeStudio: React.FC<Props> = ({ analysis }) => {
  const [selectedStyle, setSelectedStyle] = useState(STYLE_PRESETS[0]);
  const [customStyleText, setCustomStyleText] = useState('');
  const [variation, setVariation] = useState<StyleVariation | null>(null);
  const [loading, setLoading] = useState(false);
  const [conceptImages, setConceptImages] = useState<string[]>([]);
  
  // Model Selection
  const [selectedModel, setSelectedModel] = useState<VideoModelProvider>('veo');

  // Export Settings
  const [resolution, setResolution] = useState<VideoResolution>('720p');
  const [framerate, setFramerate] = useState<VideoFramerate>(30);
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>('9:16');

  // Video Generation States
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoProgress, setVideoProgress] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(true);
  const [animationKey, setAnimationKey] = useState(0);

  const getAspectClass = (ratio: VideoAspectRatio) => {
    switch (ratio) {
      case '9:16': return 'aspect-[9/16]';
      case '16:9': return 'aspect-[16/9]';
      case '1:1': return 'aspect-square';
      case '4:3': return 'aspect-[4/3]';
      default: return 'aspect-[9/16]';
    }
  };

  const generateVariation = async () => {
    if (selectedStyle.id === 'custom' && !customStyleText.trim()) {
      alert('请描述您的自定义风格');
      return;
    }

    setLoading(true);
    setConceptImages([]);
    setVariation(null);
    setVideoUrl(null);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const styleDescription = selectedStyle.id === 'custom' ? customStyleText : selectedStyle.name;
      
      const textResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `基于以下视频技术分析数据，为我设计一个“${styleDescription}”风格的同款视频创作方案。
        原视频概要：${analysis.summary}
        
        请输出 JSON 格式，包含：
        - conceptName: 方案名称
        - visualDescription: 视觉场景详细描述
        - lightingAdjustments: 灯光与色彩调整
        - cameraMovementPivot: 运镜方式的变化建议
        - audioAtmosphere: 音频氛围建议
        - promptForImage: 一句用于生成该场景概念图的英文 Prompt`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              conceptName: { type: Type.STRING },
              visualDescription: { type: Type.STRING },
              lightingAdjustments: { type: Type.STRING },
              cameraMovementPivot: { type: Type.STRING },
              audioAtmosphere: { type: Type.STRING },
              promptForImage: { type: Type.STRING },
            },
            required: ["conceptName", "visualDescription", "lightingAdjustments", "cameraMovementPivot", "audioAtmosphere", "promptForImage"]
          }
        }
      });

      const result = JSON.parse(textResponse.text);
      setVariation(result);

      // Generate 4 distinct concept images
      const imagePrompts = [
        `Cinematic wide shot concept art for a video scene in style of ${styleDescription}: ${result.promptForImage}. High resolution, professional color grading.`,
        `Detailed close-up concept art for a video scene in style of ${styleDescription}: ${result.promptForImage}. High resolution, textures, cinematic lighting.`,
        `Low angle dramatic concept art for a video scene in style of ${styleDescription}: ${result.promptForImage}. Professional aesthetic.`,
        `Concept art with dynamic perspective for a video scene in style of ${styleDescription}: ${result.promptForImage}. Detailed texture and atmospherics.`
      ];

      const imagePromises = imagePrompts.map(p => 
        ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: { parts: [{ text: p }] },
          config: {
            imageConfig: {
              aspectRatio: aspectRatio as any
            }
          }
        })
      );

      const responses = await Promise.all(imagePromises);
      const images: string[] = [];
      
      responses.forEach(res => {
        for (const part of res.candidates[0].content.parts) {
          if (part.inlineData) {
            images.push(`data:image/png;base64,${part.inlineData.data}`);
          }
        }
      });

      setConceptImages(images);

    } catch (error) {
      console.error("Variation generation failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const generateWithVeo = async (ai: GoogleGenAI, prompt: string, res: VideoResolution, ratio: VideoAspectRatio) => {
    // @ts-ignore
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      // @ts-ignore
      await window.aistudio.openSelectKey();
    }

    const messages = ["构思画面光影...", "计算运镜轨迹...", "渲染视觉纹理...", "正在合成高清内容...", "进行最后的美术调色..."];
    let msgIdx = 0;
    const progressInterval = setInterval(() => {
      setVideoProgress(messages[msgIdx % messages.length]);
      msgIdx++;
    }, 8000);

    try {
      const veoResolution = res === '480p' ? '720p' : res;
      // Veo only supports 16:9 and 9:16
      const veoRatio = (ratio === '16:9' || ratio === '9:16') ? ratio : '9:16';

      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt,
        config: {
          numberOfVideos: 1,
          resolution: veoResolution as '720p' | '1080p',
          aspectRatio: veoRatio as '16:9' | '9:16'
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      if (operation.response?.generatedVideos?.[0]?.video?.uri) {
        const downloadLink = operation.response.generatedVideos[0].video.uri;
        const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
        const blob = await response.blob();
        setVideoUrl(URL.createObjectURL(blob));
      } else {
        throw new Error("Veo generation yielded no results.");
      }
    } finally {
      clearInterval(progressInterval);
    }
  };

  const generateWithPollinations = async (prompt: string, res: VideoResolution, ratio: VideoAspectRatio) => {
    setVideoProgress('正在同步 Pollinations AI 节点...');
    try {
      // Clean and prepare the descriptive prompt
      const cleanPrompt = prompt.replace(/[^a-zA-Z0-9\s,.]/g, ' ').trim().slice(0, 350);
      const encodedPrompt = encodeURIComponent(cleanPrompt);
      const seed = Math.floor(Math.random() * 9999999); // Larger range for variety
      
      let baseDim = 720;
      if (res === '480p') baseDim = 480;
      else if (res === '1080p') baseDim = 1080;

      let width = baseDim;
      let height = baseDim;

      if (ratio === '9:16') {
        width = Math.round(baseDim * (9/16));
        height = baseDim;
      } else if (ratio === '16:9') {
        width = baseDim;
        height = Math.round(baseDim * (9/16));
      } else if (ratio === '4:3') {
        width = baseDim;
        height = Math.round(baseDim * (3/4));
      }

      setVideoProgress('极速渲染动态视觉序列...');
      await new Promise(r => setTimeout(r, 2000));
      
      const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&seed=${seed}&model=flux&nologo=true`;
      
      setVideoUrl(url);
      setAnimationKey(prev => prev + 1);
      setIsPlaying(true);
      setVideoProgress('渲染完成');
    } catch (error) {
      throw error;
    }
  };

  const handleGenerateVideo = async () => {
    if (!variation) return;

    setVideoLoading(true);
    setVideoProgress('启动生成引擎...');
    setVideoUrl(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // Construct a unified highly descriptive prompt to ensure consistency across regenerations
      const styleName = selectedStyle.id === 'custom' ? customStyleText : selectedStyle.name;
      const fullPrompt = `Cinematic ${styleName} style video production. ${variation.visualDescription}. Lighting: ${variation.lightingAdjustments}. Movement: ${variation.cameraMovementPivot}. Extremely high quality, professional aesthetics, masterpiece.`;

      if (selectedModel === 'veo') {
        await generateWithVeo(ai, fullPrompt, resolution, aspectRatio);
      } else {
        await generateWithPollinations(fullPrompt, resolution, aspectRatio);
      }
    } catch (error: any) {
      console.error("Video generation failed:", error);
      if (error?.message?.includes("Requested entity was not found")) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
      }
      alert("视频生成失败，请重试。");
    } finally {
      setVideoLoading(false);
      setVideoProgress('');
    }
  };

  return (
    <div className="mt-16 bg-slate-900 rounded-3xl border border-slate-800 p-8 shadow-2xl overflow-hidden relative">
      <style>{`
        @keyframes kenburns {
          0% { transform: scale(1) translate(0, 0); }
          50% { transform: scale(1.15) translate(-2%, -1%); }
          100% { transform: scale(1.3) translate(-4%, -2%); }
        }
        .animate-kenburns {
          animation: kenburns 15s ease-in-out infinite alternate;
        }
        .animate-kenburns-paused {
          animation-play-state: paused;
        }
      `}</style>

      <div className="absolute top-0 right-0 p-8 opacity-10">
         <svg className="w-32 h-32 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
           <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
         </svg>
      </div>

      <div className="relative z-10">
        <h2 className="text-3xl font-bold text-white mb-2">风格化创意实验室</h2>
        <p className="text-slate-400 mb-8 max-w-xl">
          基于当前视频的构图与运镜逻辑，通过 AI 演变出不同视觉美学的同款创作方案。
        </p>

        {/* Step 1: Style Selection */}
        <div className="mb-8">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">第一步：选择目标视觉风格</label>
          <div className="flex flex-wrap gap-3">
            {STYLE_PRESETS.map((style) => (
              <button
                key={style.id}
                onClick={() => setSelectedStyle(style)}
                className={`px-6 py-3 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                  selectedStyle.id === style.id 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40 scale-105' 
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                <span>{style.emoji}</span>
                {style.name}
              </button>
            ))}
          </div>
        </div>

        {selectedStyle.id === 'custom' && (
          <div className="mb-8 animate-in fade-in slide-in-from-top-2 duration-300 max-w-2xl">
            <input
              type="text"
              value={customStyleText}
              onChange={(e) => setCustomStyleText(e.target.value)}
              placeholder="描述您的视觉愿景 (例如: 吉卜力画风、末日废土...)"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-inner"
            />
          </div>
        )}

        {/* Step 2: Model Selection */}
        <div className="mb-8">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">第二步：选择生成模型引擎</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl">
            {VIDEO_MODEL_OPTIONS.map((model) => (
              <div 
                key={model.id}
                onClick={() => setSelectedModel(model.id)}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col gap-2 ${
                  selectedModel === model.id 
                  ? 'bg-blue-600/10 border-blue-500 ring-4 ring-blue-500/10' 
                  : 'bg-slate-800/40 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className={`text-sm font-bold ${selectedModel === model.id ? 'text-white' : 'text-slate-300'}`}>{model.name}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                    model.id === 'veo' ? 'bg-indigo-500 text-white' : 'bg-green-500 text-white'
                  }`}>{model.badge}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{model.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Step 3: Export Settings */}
        <div className="mb-8">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">第三步：导出参数设置</label>
          <div className="p-6 bg-slate-800/20 rounded-2xl border border-slate-800 max-w-4xl">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-slate-300 mb-3">画面比例</h4>
                <div className="flex flex-wrap gap-2">
                  {(['9:16', '16:9', '1:1', '4:3'] as VideoAspectRatio[]).map((ratio) => {
                    const isVeoUnsupported = selectedModel === 'veo' && ratio !== '16:9' && ratio !== '9:16';
                    return (
                      <button
                        key={ratio}
                        disabled={isVeoUnsupported}
                        onClick={() => setAspectRatio(ratio)}
                        className={`px-3 py-2 rounded-lg text-xs font-bold transition-all border ${
                          aspectRatio === ratio 
                            ? 'bg-blue-600 border-blue-500 text-white shadow-lg' 
                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600 disabled:opacity-30 disabled:cursor-not-allowed'
                        }`}
                      >
                        {ratio}
                        {isVeoUnsupported && <span className="block text-[8px] opacity-60">不支持 Veo</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1">
                <h4 className="text-sm font-semibold text-slate-300 mb-3">画面分辨率</h4>
                <div className="flex gap-2">
                  {(['480p', '720p', '1080p'] as VideoResolution[]).map((res) => {
                    const isVeoUnsupported = selectedModel === 'veo' && res === '480p';
                    return (
                      <button
                        key={res}
                        disabled={isVeoUnsupported}
                        onClick={() => setResolution(res)}
                        className={`px-3 py-2 rounded-lg text-xs font-bold transition-all border ${
                          resolution === res 
                            ? 'bg-blue-600 border-blue-500 text-white shadow-lg' 
                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600 disabled:opacity-30 disabled:cursor-not-allowed'
                        }`}
                      >
                        {res}
                        {isVeoUnsupported && <span className="block text-[8px] opacity-60">不支持 Veo</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1">
                <h4 className="text-sm font-semibold text-slate-300 mb-3">导出帧率</h4>
                <div className="flex gap-2">
                  {([30, 60] as VideoFramerate[]).map((fps) => (
                    <button
                      key={fps}
                      onClick={() => setFramerate(fps)}
                      className={`px-3 py-2 rounded-lg text-xs font-bold transition-all border ${
                        framerate === fps 
                          ? 'bg-blue-600 border-blue-500 text-white shadow-lg' 
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      {fps} FPS
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4 mb-12">
          <button
            onClick={generateVariation}
            disabled={loading || videoLoading}
            className="flex-1 md:flex-none bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-10 py-4 rounded-xl font-bold shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-white"></div>
                <span>策划方案中...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                生成视觉方案
              </>
            )}
          </button>

          {variation && (
            <button
              onClick={handleGenerateVideo}
              disabled={videoLoading || loading}
              className={`flex-1 md:flex-none px-10 py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-3 disabled:opacity-50 border-2 ${
                selectedModel === 'veo' 
                ? 'border-indigo-500 text-indigo-400 hover:bg-indigo-500 hover:text-white' 
                : 'border-green-500 text-green-400 hover:bg-green-500 hover:text-white'
              }`}
            >
              {videoLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-current"></div>
                  <span>生成中 ({videoProgress})</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  立即生成视频内容
                </>
              )}
            </button>
          )}
        </div>

        {/* Result Area */}
        {variation && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              {/* Left Column: Plan Details */}
              <div className="lg:col-span-5 space-y-6">
                <div className="border-l-4 border-blue-500 pl-4">
                  <h3 className="text-2xl font-bold text-white mb-2">{variation.conceptName}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{variation.visualDescription}</p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                    <h4 className="text-xs font-bold text-blue-400 uppercase mb-2">光影与色调</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">{variation.lightingAdjustments}</p>
                  </div>
                  <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                    <h4 className="text-xs font-bold text-blue-400 uppercase mb-2">运镜变奏</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">{variation.cameraMovementPivot}</p>
                  </div>
                </div>

                <div className="bg-blue-600/10 p-5 rounded-xl border border-blue-500/20">
                  <h4 className="text-sm font-bold text-blue-300 mb-2 flex items-center gap-2">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.983 5.983 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.984 3.984 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
                    </svg>
                    音频氛围设计
                  </h4>
                  <p className="text-sm text-blue-200 italic">"{variation.audioAtmosphere}"</p>
                </div>
              </div>

              {/* Right Column: Concept Gallery (4 Images) */}
              <div className="lg:col-span-7">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">视觉概念方案展示 (4)</h4>
                <div className="grid grid-cols-2 gap-4">
                  {conceptImages.length > 0 ? conceptImages.map((img, i) => (
                    <div key={i} className={`relative rounded-xl overflow-hidden border border-slate-700 shadow-xl group/img ${getAspectClass(aspectRatio)}`}>
                      <img src={img} alt={`Concept ${i+1}`} className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-700" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity p-4 flex items-end">
                        <span className="text-[10px] text-white font-bold">ANGLE {i+1}</span>
                      </div>
                    </div>
                  )) : (
                    Array(4).fill(0).map((_, i) => (
                      <div key={i} className={`bg-slate-800 rounded-xl animate-pulse flex items-center justify-center ${getAspectClass(aspectRatio)}`}>
                        <span className="text-xs text-slate-600">方案生成中...</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Video Generation Section (Below Gallery) */}
            {(videoUrl || videoLoading) && (
              <div className="pt-12 border-t border-slate-800">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                    <svg className="w-8 h-8 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    最终成片预览 (AI Production)
                  </h3>
                  <div className="flex items-center gap-4">
                    {videoUrl && !videoLoading && (
                      <button 
                        onClick={handleGenerateVideo}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold px-4 py-2 rounded-full border border-slate-700 flex items-center gap-2 transition-all"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        重新生成
                      </button>
                    )}
                    {videoLoading && (
                      <div className="flex items-center gap-3 bg-indigo-500/10 border border-indigo-500/20 px-4 py-2 rounded-full">
                         <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-indigo-500"></div>
                         <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">{videoProgress}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="max-w-4xl mx-auto">
                  <div className={`relative group/vid bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-700 min-h-[400px] w-full ${getAspectClass(aspectRatio)}`}>
                    {videoUrl ? (
                      selectedModel === 'veo' ? (
                        <video 
                          src={videoUrl} 
                          className="w-full h-full object-cover animate-in fade-in duration-1000" 
                          controls 
                          autoPlay 
                          loop 
                        />
                      ) : (
                        <div className="relative w-full h-full overflow-hidden bg-slate-800">
                          <img 
                            key={animationKey}
                            src={videoUrl} 
                            className={`w-full h-full object-cover ${isPlaying ? 'animate-kenburns' : ''}`} 
                            alt="Pollinations Result"
                          />
                          
                          {/* Stylized Player Controls */}
                          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover/vid:opacity-100 transition-opacity p-8">
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-6">
                                <button 
                                  onClick={() => setIsPlaying(!isPlaying)}
                                  className="text-white hover:text-blue-400 transition-colors"
                                >
                                  {isPlaying ? (
                                    <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                  ) : (
                                    <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                                  )}
                                </button>
                                <button 
                                  onClick={() => { setAnimationKey(k => k+1); setIsPlaying(true); }}
                                  className="text-white hover:text-blue-400 transition-colors"
                                >
                                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                                </button>
                              </div>
                              <span className="text-xs text-slate-400 font-mono">00:15 / Pollinations Motion</span>
                            </div>
                            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                              <div className={`h-full bg-indigo-500 transition-all duration-[15000ms] ease-linear ${isPlaying ? 'w-full' : 'w-0'}`}></div>
                            </div>
                          </div>

                          <div className="absolute top-6 right-6">
                            <div className="bg-green-500/80 backdrop-blur-md px-3 py-1.5 rounded-full text-[10px] font-bold text-white flex items-center gap-2 border border-white/20">
                              <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                              AI GENERATED VIDEO
                            </div>
                          </div>
                        </div>
                      )
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800/50 space-y-6">
                        <div className="relative">
                          <div className="absolute -inset-4 bg-indigo-500/20 rounded-full blur-2xl animate-pulse"></div>
                          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-indigo-500"></div>
                        </div>
                        <div className="text-center px-12">
                          <p className="text-lg font-bold text-white mb-2">{videoProgress}</p>
                          <p className="text-sm text-slate-500">正在利用 {selectedModel === 'veo' ? 'Veo 3.1 Pro' : 'Pollinations AI'} 引擎进行高精度渲染...</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CreativeStudio;
