import { useCallback, useState } from 'react';

interface NotificationState {
  isOpen: boolean;
  title?: string;
  message: string;
  confirmText?: string;
}

export const useNotification = () => {
  const [notification, setNotification] = useState<NotificationState>({
    isOpen: false,
    message: '',
  });

  const showNotification = useCallback((message: string, title?: string, confirmText?: string) => {
    setNotification({
      isOpen: true,
      title,
      message,
      confirmText,
    });
  }, []);

  const closeNotification = useCallback(() => {
    setNotification({ isOpen: false, message: '' });
  }, []);

  return {
    notification,
    showNotification,
    closeNotification,
  };
};
