import React, { useState, useEffect } from 'react';
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { SignedIn, SignedOut, SignInButton, UserButton, useUser } from "@clerk/clerk-react";
import { useNavigate } from 'react-router-dom';
import { SolarSiderbarLineDuotone, SolarSquareShareLineLineDuotone } from './icons';
import { getEnabledModels, getEnabledAgents } from '../services/supabaseClient';
import { AdminModel, Agent } from '../types/database';

const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;
const PopoverContent = PopoverPrimitive.Content;

interface HeaderProps {
    onToggleSidebar: () => void;
    currentModel: string;
    onModelChange: (model: string) => void;
    isSidebarOpen: boolean;
    onAgentSelect?: (agent: Agent | null) => void;
    selectedAgent?: Agent | null;
}



export const Header: React.FC<HeaderProps> = ({ 
    onToggleSidebar, 
    currentModel, 
    onModelChange, 
    isSidebarOpen,
    onAgentSelect,
    selectedAgent 
}) => {
    const [isModelOpen, setIsModelOpen] = useState(false);
    const [isAgentOpen, setIsAgentOpen] = useState(false);
    const [models, setModels] = useState<Array<{ id: string; name: string; description: string }>>([]);
    const [agents, setAgents] = useState<Agent[]>([]);
    const [loadingModels, setLoadingModels] = useState(true);
    const { user } = useUser();
    
    // Check if user is admin
    const isAdmin = user?.publicMetadata?.role === 'admin' || 
                    user?.primaryEmailAddress?.emailAddress?.endsWith('@admin.com') ||
                    true; // For development

    useEffect(() => {
        loadData();
    }, []);

    // Reload models when window regains focus (e.g., after returning from admin)
    useEffect(() => {
        const handleFocus = () => {
            loadData();
        };
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, []);

    const loadData = async () => {
        try {
            setLoadingModels(true);
            const [modelsData, agentsData] = await Promise.all([
                getEnabledModels(),
                getEnabledAgents(),
            ]);
            
            console.log('Loaded models data:', modelsData);
            console.log('Models data length:', modelsData?.length || 0);
            
            if (modelsData && modelsData.length > 0) {
                setModels(modelsData.map((m) => ({
                    id: m.model_id,
                    name: m.name,
                    description: m.description || '',
                })));
            } else {
                // No models enabled
                setModels([]);
            }
            
            setAgents(agentsData || []);
        } catch (err) {
            console.error('Error loading models/agents:', err);
            // No models on error
            setModels([]);
        } finally {
            setLoadingModels(false);
        }
    };

    const selectedModel = models.find(m => m.id === currentModel) || models[0] || { id: '', name: 'No models available', description: 'Please enable models in admin dashboard' };

    const handleShare = () => {
        alert("Link copied to clipboard! (Simulation)");
    };

    const handleAdminClick = () => {
        window.location.href = '/admin';
    };

    return (
        <header className="flex w-full shrink-0 items-center justify-between px-3 sm:px-4 py-2 sm:py-3 z-10 relative bg-landing-bg">
            <div className="flex items-center gap-2 sm:gap-4">
                {!isSidebarOpen && (
                    <button 
                        onClick={onToggleSidebar}
                        className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-all duration-200 ease-out active:scale-95"
                        aria-label="Toggle Sidebar"
                    >
                        <SolarSiderbarLineDuotone className="text-lg sm:text-xl" />
                    </button>
                )}
                
                {/* Model Selector */}
                <Popover open={isModelOpen} onOpenChange={setIsModelOpen}>
                    <PopoverTrigger asChild>
                        <div className="flex items-center gap-1 sm:gap-1.5 cursor-pointer hover:bg-white/5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg transition-all duration-200 ease-out active:scale-[0.98]">
                            <span className="text-sm sm:text-base font-medium text-gray-200 truncate max-w-[120px] sm:max-w-none">
                                {loadingModels ? 'Loading...' : selectedModel.name}
                            </span>
                            <span className="material-symbols-outlined text-lg sm:text-xl text-gray-500 transition-transform duration-200" style={{ transform: isModelOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>expand_more</span>
                        </div>
                    </PopoverTrigger>
                    <PopoverContent className="z-50 w-64 sm:w-72 max-h-80 overflow-y-auto rounded-xl bg-[#303030] p-1.5 text-white shadow-xl border border-white/10 animate-in fade-in zoom-in-95" sideOffset={8} align="start">
                        <div className="flex flex-col gap-0.5">
                            {models.map((model) => (
                                <button
                                    key={model.id}
                                    onClick={() => {
                                        onModelChange(model.id);
                                        setIsModelOpen(false);
                                    }}
                                    className="flex items-center justify-between w-full p-2.5 sm:p-3 text-left hover:bg-[#424242] rounded-lg transition-all duration-150 ease-out group active:scale-[0.98]"
                                >
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-sm font-medium">{model.name}</span>
                                        <span className="text-[11px] sm:text-xs text-gray-400 line-clamp-1">{model.description}</span>
                                    </div>
                                    {currentModel === model.id && (
                                         <span className="material-symbols-outlined text-primary text-lg sm:text-xl transition-transform duration-200">check</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </PopoverContent>
                </Popover>

                {/* Agent Selector */}
                {agents.length > 0 && onAgentSelect && (
                    <Popover open={isAgentOpen} onOpenChange={setIsAgentOpen}>
                        <PopoverTrigger asChild>
                            <div className="flex items-center gap-1 sm:gap-1.5 cursor-pointer hover:bg-white/5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg transition-all duration-200 ease-out active:scale-[0.98]">
                                <span className="text-sm sm:text-base font-medium text-gray-200 truncate max-w-[100px] sm:max-w-none">
                                    {selectedAgent ? selectedAgent.name : 'Default'}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 bg-purple-500/20 text-purple-400 rounded">Agent</span>
                            </div>
                        </PopoverTrigger>
                        <PopoverContent className="z-50 w-64 sm:w-72 max-h-80 overflow-y-auto rounded-xl bg-[#303030] p-1.5 text-white shadow-xl border border-white/10 animate-in fade-in zoom-in-95" sideOffset={8} align="start">
                            <div className="flex flex-col gap-0.5">
                                <button
                                    onClick={() => {
                                        onAgentSelect(null);
                                        setIsAgentOpen(false);
                                    }}
                                    className="flex items-center justify-between w-full p-2.5 sm:p-3 text-left hover:bg-[#424242] rounded-lg transition-all duration-150 ease-out"
                                >
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-sm font-medium">Default Assistant</span>
                                        <span className="text-[11px] sm:text-xs text-gray-400">Standard AI assistant</span>
                                    </div>
                                    {!selectedAgent && (
                                        <span className="material-symbols-outlined text-primary text-lg sm:text-xl">check</span>
                                    )}
                                </button>
                                {agents.map((agent) => (
                                    <button
                                        key={agent.id}
                                        onClick={() => {
                                            onAgentSelect(agent);
                                            onModelChange(agent.model_id);
                                            setIsAgentOpen(false);
                                        }}
                                        className="flex items-center justify-between w-full p-2.5 sm:p-3 text-left hover:bg-[#424242] rounded-lg transition-all duration-150 ease-out"
                                    >
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-sm font-medium">{agent.name}</span>
                                            <span className="text-[11px] sm:text-xs text-gray-400 line-clamp-1">{agent.description || 'Custom agent'}</span>
                                        </div>
                                        {selectedAgent?.id === agent.id && (
                                            <span className="material-symbols-outlined text-primary text-lg sm:text-xl">check</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </PopoverContent>
                    </Popover>
                )}
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
                {/* Admin Link */}
                <SignedIn>
                    {isAdmin && (
                        <button 
                            onClick={handleAdminClick}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg text-xs sm:text-sm transition-all duration-200"
                            title="Admin Dashboard"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="3" y="3" width="7" height="7" rx="1" />
                                <rect x="14" y="3" width="7" height="7" rx="1" />
                                <rect x="14" y="14" width="7" height="7" rx="1" />
                                <rect x="3" y="14" width="7" height="7" rx="1" />
                            </svg>
                            <span className="hidden sm:inline">Admin</span>
                        </button>
                    )}
                </SignedIn>

                <button 
                    onClick={handleShare}
                    className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 text-gray-400 hover:text-gray-200 transition-all duration-200 ease-out hover:bg-white/5 rounded-full active:scale-95"
                    title="Share chat"
                >
                    <SolarSquareShareLineLineDuotone className="text-lg sm:text-xl" />
                </button>
                
                <SignedOut>
                    <SignInButton mode="modal">
                        <button className="px-3 sm:px-4 py-1.5 sm:py-2 bg-primary hover:bg-blue-700 text-white rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 ease-out active:scale-95">
                            Sign In
                        </button>
                    </SignInButton>
                </SignedOut>
                
                <SignedIn>
                    <div className="flex items-center justify-center transition-transform duration-200 hover:scale-105">
                        <UserButton afterSignOutUrl="/" />
                    </div>
                </SignedIn>
            </div>
        </header>
    );
};