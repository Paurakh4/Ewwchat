import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../types';
import { SolarFaceScanSquareLineDuotone, SolarCopyLineDuotone, SolarRefreshLineDuotone } from './icons';

interface ChatMessageProps {
  message: Message;
  onCopy?: () => void;
  onRetry?: () => void;
}

// Memoize ChatMessage to prevent re-renders of non-updated messages
const ChatMessageComponent: React.FC<ChatMessageProps> = ({ message, onCopy, onRetry }) => {
  const isModel = message.role === 'assistant';
  const timeString = message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const handleCopy = () => {
    navigator.clipboard.writeText(message.text);
    if (onCopy) onCopy();
  };

  const handleRetry = () => {
    if (onRetry) onRetry();
  };

  return (
    <div className={`flex w-full group ${isModel ? 'justify-start' : 'justify-end'} mb-4 sm:mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300`}>
      <div className={`flex gap-3 sm:gap-4 max-w-[90%] sm:max-w-[85%] ${isModel ? 'flex-row items-start' : 'flex-col items-end'}`}>
        
        {/* Model Avatar */}
        {isModel && (
          <div className="flex-shrink-0 mt-1 h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-surface-dark flex items-center justify-center transition-transform duration-200 hover:scale-105">
            <SolarFaceScanSquareLineDuotone className="text-text-dark-primary text-lg sm:text-xl" />
          </div>
        )}

        <div className="flex flex-col gap-1 min-w-0">
          
          {/* Display attached image if exists */}
          {message.image && (
              <div className={`rounded-lg sm:rounded-xl overflow-hidden mb-1 border border-white/10 transition-transform duration-200 hover:scale-[1.02] ${isModel ? '' : 'self-end'}`}>
                  <img src={message.image} alt="User upload" className="max-w-full max-h-48 sm:max-h-64 object-cover" />
              </div>
          )}

          <div 
            className={`
              text-sm sm:text-base transition-colors duration-200
              ${isModel 
                ? 'bg-transparent text-gray-100' // Model messages - brighter text for better contrast
                : 'px-3 sm:px-4 py-2.5 sm:py-3 bg-user-bubble-dark rounded-xl sm:rounded-2xl rounded-tr-sm text-text-dark-primary'
              }
            `}
          >
            {isModel ? (
               <div className="prose prose-sm sm:prose prose-invert prose-p:leading-relaxed prose-p:text-[#CCC] prose-headings:text-[#CCC] prose-strong:text-[#CCC] prose-pre:bg-[#1e1e1e] prose-pre:p-0 prose-pre:rounded-lg max-w-none">
                 <ReactMarkdown>{message.text}</ReactMarkdown>
                 {message.isStreaming && (
                   <span className="inline-block w-1.5 sm:w-2 h-3.5 sm:h-4 ml-1 align-middle bg-gray-300 animate-pulse rounded-sm"></span>
                 )}
               </div>
            ) : (
              <p className="whitespace-pre-wrap break-words">{message.text}</p>
            )}
          </div>
          
          <div className={`text-[10px] sm:text-xs text-text-dark-secondary mt-1 transition-opacity duration-200 ${isModel ? 'flex items-center gap-2' : 'pr-2 text-right flex items-center justify-end gap-2'}`}>
            {timeString}
            <button
              onClick={handleCopy}
              className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:text-text-dark-primary p-1 rounded"
              title="Copy message"
            >
              <SolarCopyLineDuotone className="w-3 h-3" />
            </button>
            {isModel && (
              <button
                onClick={handleRetry}
                className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:text-text-dark-primary p-1 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                title="Retry message"
                disabled={!onRetry}
              >
                <SolarRefreshLineDuotone className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Use React.memo with custom comparison to prevent unnecessary re-renders
export const ChatMessage = React.memo(ChatMessageComponent, (prevProps, nextProps) => {
  // Return true if props are equal (skip re-render), false if different (do re-render)
  return prevProps.message.id === nextProps.message.id && 
         prevProps.message.text === nextProps.message.text && 
         prevProps.message.isStreaming === nextProps.message.isStreaming &&
         prevProps.message.image === nextProps.message.image &&
         prevProps.onCopy === nextProps.onCopy &&
         prevProps.onRetry === nextProps.onRetry;
});