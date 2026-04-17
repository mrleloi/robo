import React from 'react';

import { Button } from '@heroui/react';

export interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  confirmText?: string;
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  isOpen,
  onClose,
  title = 'Notification',
  message,
  confirmText = 'OK',
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <button
        type="button"
        className="absolute inset-0 bg-black/50 cursor-default"
        onClick={onClose}
        aria-label="Close modal"
      />

      <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
        <div className="flex flex-col items-center text-center">
          <h2 className="text-xl font-semibold mb-3 text-gray-800">{title}</h2>

          <p className="mb-6 text-gray-700 text-center whitespace-pre-line">{message}</p>

          <Button
            className="px-8 py-2 bg-primary text-white rounded-lg shadow hover:bg-primary-darker transition-all"
            onPress={onClose}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotificationModal;
