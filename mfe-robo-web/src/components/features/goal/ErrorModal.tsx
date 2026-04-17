import React from 'react';

import { Button } from '@heroui/react';

interface ErrorModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  messages: string[];
  textAlign?: 'text-left' | 'text-center';
}

export const ErrorModal: React.FC<ErrorModalProps> = ({
  isOpen,
  onClose,
  title = 'Error',
  messages,
  textAlign = 'text-left',
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button
        type="button"
        className="absolute inset-0 bg-black opacity-40 cursor-default"
        onClick={onClose}
        aria-label="Close modal"
      />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 z-10 animate-fadeIn">
        <h2 className="text-xl font-extrabold text-red-600 mb-4 text-center">{title}</h2>

        <div className="mb-6 text-gray-700 space-y-2 text-center">
          {messages.map((msg, idx) => (
            <p key={idx} className={textAlign}>
              {msg}
            </p>
          ))}
        </div>

        <div className="flex justify-center">
          <Button
            className="px-6 py-2 bg-primary text-white rounded-xl shadow hover:bg-primary-darker transition-all"
            onPress={onClose}
          >
            OK
          </Button>
        </div>
      </div>
    </div>
  );
};
