import React, { useState } from 'react';
import { 
  MessageSquare, Plus, Settings, Globe, MoreHorizontal, 
  Send, Bot, User, ChevronDown, Lock, Unlock, Cpu, Zap
} from 'lucide-react';

const App = () => {
  // 状态：控制模型选择下拉菜单的显示/隐藏
  const [showModelPicker, setShowModelPicker] = useState(false);
  
  // 模拟当前已选中的“圆桌嘉宾”
  const [activeModels, setActiveModels] = useState([
    { id: 'ds-v3', name: 'DeepSeek V3 (SF)', provider: 'Siliconflow', color: 'text-orange-500', bg: 'bg-orange-100' },
  ]);

  // 模拟所有可用的模型数据库
  const availableModels = [
    { provider: 'Google Gemini', models: [
      { id: 'gem-1.5-pro', name: 'Gemini 1.5 Pro', locked: true },
      { id: 'gem-1.5-flash', name: 'Gemini 1.5 Flash', locked: true },
    ]},
    { provider: 'DeepSeek', models: [
      { id: 'ds-chat', name: 'DeepSeek Chat', locked: true },
      { id: 'ds-reasoner', name: 'DeepSeek Reasoner', locked: true },
    ]},
    { provider: 'Siliconflow', models: [
      { id: 'ds-v3', name: 'DeepSeek V3 (SF)', locked: false },
      { id: 'qwen-72b', name: 'Qwen 2.5 72B', locked: false },
    ]}
  ];

  // 切换模型选择
  const toggleModel = (model) => {
    if (model.locked) return;
    const exists = activeModels.find(m => m.id === model.id);
    if (exists) {
      setActiveModels(activeModels.filter(m => m.id !== model.id));
    } else {
      setActiveModels([...activeModels, { ...model, color: 'text-blue-500', bg: 'bg-blue-100' }]);
    }
    setShowModelPicker(false);
  };

  return (
    <div className="flex h-screen w-full bg-[#fcfcfc] text-slate-800 font-sans">
      
      {/* ================= 左侧边栏 (Sidebar) ================= */}
      <div className="w-64 border-r border-slate-200 bg-slate-50 flex flex-col hidden md:flex">
        <div className="p-4">
          <button className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 px-4 rounded-lg font-medium transition-colors">
            <Plus size={18} />
            New Discussion
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 py-2 text-xs font-semibold text-slate-400 tracking-wider">
            RECENT DISCUSSIONS
          </div>
          <div className="space-y-1 px-2">
            <button className="w-full flex items-center gap-3 px-3 py-2.5 bg-white border border-slate-200 text-blue-600 rounded-lg shadow-sm text-sm font-medium">
              <MessageSquare size={16} />
              <span className="truncate">你好？</span>
            </button>
            <button className="w-full flex items-center gap-3 px-3 py-2.5 text-slate-600 hover:bg-slate-100 rounded-lg text-sm transition-colors">
              <MessageSquare size={16} />
              <span className="truncate">New Discussion</span>
            </button>
          </div>
        </div>
        
        <div className="p-4 border-t border-slate-200 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-sm">
            N
          </div>
          <div className="flex-1 text-sm font-medium text-slate-700">Reset Session</div>
        </div>
      </div>

      {/* ================= 右侧主区域 (Main Content) ================= */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        
        {/* 顶部导航栏 (Header) */}
        <header className="h-16 border-b border-slate-200 px-6 flex items-center justify-between bg-white/80 backdrop-blur-sm z-10 sticky top-0">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-slate-800">Expert Roundtable</h1>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-100">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="text-xs font-medium text-emerald-700 tracking-wide">ACTIVE SESSION</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-md transition-colors">
              <Settings size={16} /> Settings
            </button>
            <button className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-md transition-colors border border-slate-200">
              <Globe size={16} /> English <ChevronDown size={14} />
            </button>
            <button className="px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-md transition-colors border border-slate-200">
              New Thread
            </button>
          </div>
        </header>

        {/* 聊天记录区 (Chat Area) */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth">
          {/* 用户消息 */}
          <div className="flex flex-col items-end gap-1 max-w-3xl mx-auto w-full">
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
              <span>18:56</span>
              <span className="font-semibold text-slate-500">MODERATOR</span>
            </div>
            <div className="bg-slate-100 text-slate-800 px-5 py-3 rounded-2xl rounded-tr-sm text-[15px] max-w-[80%]">
              你好？
            </div>
            <div className="text-[10px] text-slate-400 font-medium uppercase mt-1">Round 1</div>
          </div>

          {/* AI 消息 */}
          <div className="flex flex-col items-start gap-1 max-w-3xl mx-auto w-full">
            <div className="flex items-center gap-2 text-xs mb-1">
              <div className="w-2 h-2 rounded-full bg-orange-500"></div>
              <span className="font-bold text-orange-600 tracking-wider">DEEPSEEK V3 (SF)</span>
              <span className="text-slate-400">18:56</span>
            </div>
            <div className="text-slate-800 leading-relaxed text-[15px] space-y-4 max-w-[90%]">
              <p>你好！感谢加入讨论。请问你希望探讨什么话题？无论是技术、科学、商业还是文化领域，我都可以提供专业的见解或参与深度讨论。请随时提出你的问题或观点，我会根据需求给出针对性分析。</p>
              <p className="text-slate-500 italic">
                (鉴于当前是对华开端，我会保持开放态度。后续可根据具体讨论方向调整交流风格，包括批判性思辨、数据支持或多角度辩证。)
              </p>
            </div>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-[10px] text-orange-500 font-medium bg-orange-50 px-2 py-0.5 rounded">TOKENS: 164</span>
              <span className="text-[10px] text-slate-400 font-medium uppercase">Round 1</span>
            </div>
          </div>
        </div>

        {/* ================= 重新设计的底部输入区 (Redesigned Input Area) ================= */}
        <div className="p-4 bg-gradient-to-t from-white via-white to-transparent pt-10">
          <div className="max-w-4xl mx-auto relative">
            
            {/* 选中模型标签 & 模型选择器容器 */}
            <div className="flex items-center gap-2 mb-2 relative">
              {/* 当前选中的模型 Chips */}
              {activeModels.map(model => (
                <div key={model.id} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${model.bg} ${model.color} text-sm font-medium border border-current/10 shadow-sm`}>
                  <Bot size={14} />
                  {model.name}
                  <button onClick={() => toggleModel(model)} className="hover:bg-black/10 rounded-full p-0.5 ml-1">
                    <Plus size={12} className="rotate-45" />
                  </button>
                </div>
              ))}

              {/* 添加嘉宾按钮 */}
              <button 
                onClick={() => setShowModelPicker(!showModelPicker)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:border-emerald-500 hover:text-emerald-600 text-sm font-medium shadow-sm transition-colors"
              >
                <Plus size={14} /> 添加圆桌嘉宾
              </button>

              {/* 悬浮气泡菜单 (Popover) - 替代原来底部的巨大模块 */}
              {showModelPicker && (
                <div className="absolute bottom-full left-0 mb-3 w-80 bg-white rounded-xl shadow-xl shadow-black/5 border border-slate-200 overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
                  <div className="p-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-500 tracking-wider">选择模型 (EXPERT PANELISTS)</span>
                    <button onClick={() => setShowModelPicker(false)} className="text-slate-400 hover:text-slate-600"><Plus className="rotate-45" size={16}/></button>
                  </div>
                  <div className="max-h-64 overflow-y-auto p-2">
                    {availableModels.map((group, idx) => (
                      <div key={idx} className="mb-3 last:mb-0">
                        <div className="text-[10px] font-bold text-slate-400 mb-1.5 px-2 uppercase">{group.provider}</div>
                        <div className="space-y-0.5">
                          {group.models.map(model => {
                            const isActive = activeModels.find(m => m.id === model.id);
                            return (
                              <button 
                                key={model.id}
                                disabled={model.locked}
                                onClick={() => toggleModel(model)}
                                className={`w-full flex items-center justify-between px-2 py-2 rounded-lg text-sm text-left transition-colors
                                  ${model.locked ? 'text-slate-400 cursor-not-allowed opacity-60' : 'hover:bg-slate-100 text-slate-700'}
                                  ${isActive ? 'bg-emerald-50 text-emerald-700 font-medium hover:bg-emerald-100' : ''}
                                `}
                              >
                                <span className="flex items-center gap-2">
                                  {model.locked ? <Lock size={14} /> : (isActive ? <Zap size={14} className="text-emerald-500" /> : <Cpu size={14} />)}
                                  {model.name}
                                </span>
                                {isActive && <span className="text-[10px] bg-emerald-200 text-emerald-800 px-1.5 py-0.5 rounded">Active</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 输入框本体 */}
            <div className="relative bg-white border border-slate-200 rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500 transition-all">
              <textarea 
                placeholder="Pose a question to the roundtable..."
                className="w-full bg-transparent min-h-[60px] max-h-[200px] p-4 pr-24 outline-none resize-none text-[15px] placeholder:text-slate-400"
                rows={2}
              ></textarea>
              
              {/* 右下角操作区 */}
              <div className="absolute right-3 bottom-3 flex items-center gap-2">
                <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 hidden sm:inline-block">
                  Enter to send
                </span>
                <button className="flex items-center justify-center bg-slate-200 hover:bg-emerald-500 hover:text-white text-slate-500 p-2 rounded-xl transition-all duration-200">
                  <Send size={18} />
                </button>
              </div>
            </div>
            <div className="text-center text-xs text-slate-400 mt-3 font-medium">
              AI 可能会犯错，请核实重要信息。
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default App;