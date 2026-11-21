import React from 'react';
import { Home, Search, MessageSquare } from 'lucide-react';
import { RemoteFeatureSwitches } from '../firebase';
import { KahaniCoinIcon } from './DesignIcons';

export type TabType = 'home' | 'search' | 'chats' | 'store' | 'profile' | 'studio' | 'streak';

interface BottomNavBarProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  unreadChatsCount?: number;
  features?: RemoteFeatureSwitches;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onChangeTab,
  unreadChatsCount = 0,
  features,
}) => {
  const allTabs = [
    { id: 'home' as TabType, label: 'Home', icon: Home, isGold: false, visible: true },
    { id: 'search' as TabType, label: 'Search', icon: Search, isGold: false, visible: features?.search !== false },
    { id: 'chats' as TabType, label: 'Chats', icon: MessageSquare, isGold: false, badge: unreadChatsCount, visible: features?.chat !== false },
    { id: 'store' as TabType, label: 'Store', icon: null, isGold: true, visible: features?.store !== false },
  ];
  const tabs = allTabs.filter((t) => t.visible);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#0B0B0B]/95 backdrop-blur-md border-t border-white/[0.08] select-none pb-safe">
      <div className="flex items-center justify-around max-w-lg mx-auto px-4 h-16 gap-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`relative flex flex-col items-center justify-center flex-1 h-12 rounded-[12px] transition-all duration-150 active:scale-95 cursor-pointer ${
                isActive
                  ? 'bg-[#E5173F]/12 glow-crimson-tab text-white font-bold'
                  : 'text-zinc-400 hover:text-white font-medium'
              }`}
            >
              <div className="relative flex items-center justify-center">
                {tab.isGold ? (
                  <KahaniCoinIcon className="w-5 h-5" />
                ) : Icon ? (
                  <Icon
                    className={`w-5 h-5 ${
                      isActive ? 'text-[#E5173F]' : 'text-zinc-400'
                    }`}
                  />
                ) : null}

                {tab.badge && tab.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-[12px] bg-[#E5173F] text-white type-xs font-bold flex items-center justify-center shadow-sm">
                    {tab.badge}
                  </span>
                ) : null}
              </div>

              <span
                className={`type-xs mt-1 tracking-tight ${
                  isActive
                    ? tab.isGold
                      ? 'text-amber-400 font-bold'
                      : 'text-white font-bold'
                    : 'text-zinc-400'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
