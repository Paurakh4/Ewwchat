import React, { useState } from 'react';
import { PromptBox } from './ui/chatgpt-prompt-input';

interface InputAreaProps {
  onSend: (text: string, image: string | null) => void;
  disabled?: boolean;
}

export const InputArea: React.FC<InputAreaProps> = ({ onSend, disabled }) => {
  const [inputText, setInputText] = useState('');
  const [inputImage, setInputImage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((inputText.trim() || inputImage) && !disabled) {
      onSend(inputText, inputImage);
      setInputText('');
      setInputImage(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  return (
    <footer className="w-full shrink-0 px-2 sm:px-4 pt-2 pb-3 sm:pb-4 z-20">
      <div className="mx-auto max-w-3xl">
        <form onSubmit={handleSubmit} className="relative w-full transition-transform duration-200">
          <PromptBox 
            name="message"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            image={inputImage}
            onImageChange={setInputImage}
          />
        </form>
      </div>
    </footer>
  );
};