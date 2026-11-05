import { createContext } from 'react';
import type { UserNotification } from '../../data/services/NotificationTypes';

export interface NotificationContextValue {
  isManager: boolean;
  notifications: UserNotification[];
}

export const NotificationContext = createContext<NotificationContextValue>({
  isManager: false,
  notifications: [],
});
