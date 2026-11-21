import React, { useState } from 'react';
import { X, Check, MapPin, Sparkles } from 'lucide-react';
import { Scene } from '../types';
import { PRESET_SCENES } from '../storage';

interface SceneSwitcherModalProps {
  currentSceneId?: string;
  currentCustomText?: string;
  onSelectScene: (scene: Scene, customText?: string) => void;
  onClose: () => void;
}

export const SceneSwitcherModal: React.FC<SceneSwitcherModalProps> = ({
  currentSceneId = 'cafe',
  currentCustomText = '',
  onSelectScene,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState(currentSceneId);
  const [customText, setCustomText] = useState(currentCustomText);

  const handleApply = () => {
    const scene = PRESET_SCENES.find((s) => s.id === selectedId) || PRESET_SCENES[0];
    if (selectedId === 'custom') {
      const finalCustomScene: Scene = {
        id: 'custom',
        name: 'Custom Setting',
        emoji: '✍️',
        description: customText.trim() || 'A uniquely imagined scene by the user.',
      };
      onSelectScene(finalCustomScene, customText.trim());
    } else {
      onSelectScene(scene);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md rounded-3xl bg-[#141424] border border-zinc-800 p-6 shadow-2xl relative text-white max-h-[90vh] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 pb-3 border-b border-zinc-800">
          <div className="w-10 h-10 rounded-2xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base">Scene Switcher</h3>
            <p className="text-xs text-zinc-400">Change where your story and conversation take place</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-3 space-y-2 no-scrollbar">
          {PRESET_SCENES.map((scene) => {
            const isSelected = selectedId === scene.id;
            return (
              <div
                key={scene.id}
                onClick={() => setSelectedId(scene.id)}
                className={`p-3.5 rounded-2xl border transition cursor-pointer flex items-start justify-between gap-3 ${
                  isSelected
                    ? 'bg-teal-500/15 border-teal-500/60 text-white'
                    : 'bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl flex-shrink-0">{scene.emoji}</span>
                  <div>
                    <h4 className="font-bold text-sm flex items-center gap-1.5">
                      <span>{scene.name}</span>
                      {isSelected && (
                        <span className="text-[10px] font-semibold text-teal-400 bg-teal-950 px-1.5 py-0.2 rounded-md">
                          Active
                        </span>
                      )}
                    </h4>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      {scene.description}
                    </p>
                  </div>
                </div>

                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    isSelected
                      ? 'border-teal-400 bg-teal-500 text-black'
                      : 'border-zinc-600 bg-transparent'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </div>
            );
          })}

          {/* Custom Scene input if selected */}
          {selectedId === 'custom' && (
            <div className="pt-2">
              <label className="text-xs font-semibold text-teal-300 flex items-center gap-1 mb-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Describe your custom scene:</span>
              </label>
              <textarea
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="e.g. Sitting on the steps of an ancient ghat at sunset listening to temple bells..."
                rows={3}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-teal-500/40 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400"
              />
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-zinc-800 flex items-center gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-teal-500 hover:opacity-95 text-xs font-bold text-white shadow-lg transition active:scale-95"
          >
            Set Scene
          </button>
        </div>
      </div>
    </div>
  );
};
