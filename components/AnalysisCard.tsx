
import React from 'react';
import { AnalysisSection } from '../types';

interface Props {
  section: AnalysisSection;
  fullWidth?: boolean;
}

const AnalysisCard: React.FC<Props> = ({ section, fullWidth = false }) => {
  return (
    <div className={`bg-slate-900 p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all group ${fullWidth ? 'w-full' : ''}`}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">{section.title}</h3>
          <span className="text-xs font-mono text-slate-500 mt-1 block">{section.metric}</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-2xl font-black text-slate-700">{section.score}<span className="text-xs ml-0.5">/100</span></span>
          <div className="w-16 h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
            <div 
              className="h-full bg-blue-500 rounded-full" 
              style={{ width: `${section.score}%` }}
            ></div>
          </div>
        </div>
      </div>
      
      <p className="text-sm text-slate-300 mb-6 leading-relaxed">
        {section.description}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-[10px] font-bold text-green-500 uppercase tracking-widest mb-3 flex items-center gap-1">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            优势表现
          </h4>
          <ul className="space-y-2">
            {section.advantages.map((adv, idx) => (
              <li key={idx} className="text-xs text-slate-400 leading-relaxed pl-3 border-l border-green-500/30">
                {adv}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-[10px] font-bold text-red-400 uppercase tracking-widest mb-3 flex items-center gap-1">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            待优化点
          </h4>
          <ul className="space-y-2">
            {section.disadvantages.map((dis, idx) => (
              <li key={idx} className="text-xs text-slate-400 leading-relaxed pl-3 border-l border-red-500/30">
                {dis}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AnalysisCard;
