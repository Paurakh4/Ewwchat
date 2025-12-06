import React from 'react';
import { ChatSession } from '../types';
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/clerk-react";
import { SolarSiderbarLineDuotone, SolarAddSquareLineDuotone, SolarChatLineLineDuotone } from './icons';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onToggleSidebar: () => void;
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, onClose, onToggleSidebar, sessions, currentSessionId, onSelectSession, onNewChat 
}) => {
  return (
    <>
      {/* Mobile Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-30 transition-all duration-150 ease-in-out md:hidden ${isOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Sidebar Container */}
      <aside 
        className={`fixed inset-y-0 left-0 z-40 bg-landing-bg transform transition-all duration-150 ease-in-out md:relative flex flex-col will-change-transform
            ${isOpen ? 'translate-x-0 w-60' : '-translate-x-full w-60 md:w-0 md:translate-x-0 md:overflow-hidden'}
        `}
        role="navigation"
        aria-label="Sidebar navigation"
      >
        <div className="flex flex-col h-full px-2.5 sm:px-3 py-3 sm:py-4 w-60">
            {/* Header with Toggle and New Chat */}
            <div className="flex items-center justify-between mb-4 sm:mb-6">
                <button 
                  onClick={onToggleSidebar}
                  className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-all duration-200 ease-out active:scale-95"
                  title="Toggle sidebar"
                  aria-label="Toggle sidebar"
                >
                  <SolarSiderbarLineDuotone className="text-lg sm:text-xl" />
                </button>
                <button 
                  onClick={onNewChat}
                  className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-all duration-200 ease-out active:scale-95"
                  title="New chat"
                  aria-label="Start new chat"
                >
                  <SolarAddSquareLineDuotone className="text-lg sm:text-xl" />
                </button>
                <button 
                  onClick={onClose} 
                  className="md:hidden flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 text-gray-500 hover:text-gray-300 hover:bg-white/5 rounded-lg transition-all duration-200 ease-out active:scale-95"
                  aria-label="Close sidebar"
                >
                    <span className="material-symbols-outlined text-lg sm:text-xl">close</span>
                </button>
            </div>

            {/* History List */}
            <nav className="flex-1 overflow-y-auto custom-scrollbar -mx-1 px-1" aria-label="Chat history">
                {sessions.length > 0 && (
                  <p className="px-2 mb-2 sm:mb-3 text-[10px] sm:text-[11px] font-medium text-gray-500 uppercase tracking-wider select-none">History</p>
                )}
                <div className="flex flex-col gap-0.5 sm:gap-1">
                    {sessions.map(session => (
                        <button
                            key={session.id}
                            onClick={() => onSelectSession(session.id)}
                            className={`group flex items-center px-2 sm:px-2.5 py-1.5 sm:py-2 text-[12px] sm:text-[13px] text-left rounded-lg transition-all duration-200 ease-out active:scale-[0.98]
                              ${currentSessionId === session.id 
                                ? 'bg-white/[0.08] text-white' 
                                : 'text-gray-400 hover:text-gray-200 hover:bg-white/[0.04]'
                              }`}
                        >
                            <span className="truncate">{session.title || 'New Chat'}</span>
                        </button>
                    ))}
                </div>
                {sessions.length === 0 && (
                     <div className="flex flex-col items-center justify-center py-8 sm:py-12 text-center">
                        <SolarChatLineLineDuotone className="text-2xl sm:text-3xl text-gray-600" />
                        <p className="text-xs sm:text-sm text-gray-500">No conversations yet</p>
                     </div>
                )}
            </nav>
            
            {/* Bottom Section */}
            <div className="mt-auto pt-3 sm:pt-4 border-t border-white/[0.06]">
                 <SignedIn>
                     <div className="flex items-center gap-2.5 sm:gap-3 px-1.5 sm:px-2 py-1.5 transition-opacity duration-200">
                        <UserButton 
                          afterSignOutUrl="/" 
                          appearance={{
                            elements: {
                              avatarBox: "w-6 h-6 sm:w-7 sm:h-7"
                            }
                          }}
                        />
                        <span className="text-[12px] sm:text-[13px] text-gray-400">Account</span>
                     </div>
                 </SignedIn>
                 <SignedOut>
                    <SignInButton mode="modal">
                        <button className="flex items-center gap-2 w-full px-2 sm:px-2.5 py-1.5 sm:py-2 text-[12px] sm:text-[13px] text-gray-400 hover:text-white hover:bg-white/[0.04] rounded-lg transition-all duration-200 ease-out active:scale-[0.98]">
                            <span className="material-symbols-outlined text-base sm:text-lg">login</span>
                            <span>Sign in</span>
                        </button>
                    </SignInButton>
                 </SignedOut>
            </div>
        </div>
      </aside>
    </>
  );
};