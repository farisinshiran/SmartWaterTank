export type NotificationSeverity = 'INFO' | 'WARNING' | 'CRITICAL';
export type NotificationStatus = 'NEW' | 'READ' | 'ACKNOWLEDGED' | 'RESOLVED';

export interface UserNotification {
  id: string;
  tankId: string;
  type:
    | 'TEST'
    | 'LOW_LEVEL'
    | 'OVERFLOW'
    | 'SENSOR_OFFLINE'
    | 'TECHNICIAN_REMINDER'
    | 'TECHNICIAN_CONFIRMATION';
  severity: NotificationSeverity;
  title: string;
  body: string;
  status: NotificationStatus;
  actorUid?: string;
  reminderId?: string;
  createdAt: Date | null;
  resolvedAt: Date | null;
}

export interface AlarmSettings {
  enabled: boolean;
}

export interface TechnicianOption {
  uid: string;
  name: string;
}

export interface TankReminder {
  id: string;
  targetUid: string;
  createdByUid: string;
  body: string;
  status: 'PENDING' | 'CONFIRMED';
  createdAt: Date | null;
  confirmedAt: Date | null;
  confirmedByUid: string | null;
}
