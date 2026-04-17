import React, { useCallback, useEffect, useState } from 'react';

import { Button } from '@heroui/react';

export interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (inputValue?: string) => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'danger' | 'success';
  showInput?: boolean;
  inputLabel?: string;
  inputPlaceholder?: string;
  isLoading?: boolean;
}

const variantStyles: Record<string, string> = {
  default: 'bg-blue-600 hover:bg-blue-700',
  danger: 'bg-red-600 hover:bg-red-700',
  success: 'bg-green-600 hover:bg-green-700',
};

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'default',
  showInput = false,
  inputLabel,
  inputPlaceholder,
  isLoading = false,
}) => {
  const [inputValue, setInputValue] = useState('');

  const handleClose = useCallback(() => {
    setInputValue('');
    onClose();
  }, [onClose]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  const handleConfirm = useCallback(() => {
    onConfirm(showInput ? inputValue : undefined);
  }, [showInput, inputValue, onConfirm]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <button
        type="button"
        className="absolute inset-0 bg-black/50 cursor-default"
        onClick={handleClose}
        aria-label="Close dialog"
      />

      {/* Card */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
        <h2 className="text-lg font-semibold mb-2">{title}</h2>

        <p className="text-sm text-gray-600 mb-4">{message}</p>

        {showInput && (
          <div className="mb-4">
            {inputLabel && (
              <label className="block text-sm font-medium text-gray-700 mb-1">{inputLabel}</label>
            )}
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={inputPlaceholder}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              autoFocus
            />
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <Button
            className="px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg hover:bg-gray-50"
            onPress={handleClose}
            isDisabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button
            className={`px-4 py-2 text-white rounded-lg disabled:opacity-50 ${variantStyles[variant]}`}
            onPress={handleConfirm}
            isDisabled={isLoading}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationDialog;
