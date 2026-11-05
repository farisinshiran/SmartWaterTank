import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  listTechnicians,
  sendTechnicianReminder,
  subscribeToReminders,
  type TankReminder,
  type TechnicianOption,
  type UserNotification,
} from '../../data/services/NotificationService';
import { FIRESTORE_CONFIG } from '../../data/services/firestoreTypes';

interface AdminMessagingPanelProps {
  notifications: UserNotification[];
}

const tankId = FIRESTORE_CONFIG.defaultTankId;

function formatTime(date: Date | null): string {
  return date
    ? date.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : 'Waktu tidak tersedia';
}

export const AdminMessagingPanel = ({ notifications }: AdminMessagingPanelProps) => {
  const [technicians, setTechnicians] = useState<TechnicianOption[]>([]);
  const [selectedUid, setSelectedUid] = useState('');
  const [message, setMessage] = useState('Mohon cek toren dan isi hingga mencapai 90%.');
  const [reminders, setReminders] = useState<TankReminder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void listTechnicians()
      .then((items) => {
        if (!active) return;
        setTechnicians(items);
        setSelectedUid((current) => current || items[0]?.uid || '');
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Gagal memuat daftar teknisi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = subscribeToReminders(
      tankId,
      setReminders,
      (cause) => setError(cause.message),
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const sendReminder = async () => {
    if (!selectedUid || !message.trim()) {
      setError('Pilih teknisi dan isi pesan reminder.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const delivery = await sendTechnicianReminder(selectedUid, message);
      setNotice(
        delivery.pushFailed
          ? 'Reminder tersimpan, tetapi pengiriman push gagal. Teknisi tetap dapat melihatnya di riwayat notifikasi saat tersambung.'
          : delivery.deviceCount > 0
          ? `Reminder tersimpan dan push terkirim ke ${delivery.deviceCount} perangkat.`
          : 'Reminder tersimpan. Teknisi akan melihatnya di riwayat notifikasi saat perangkat tersambung.',
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Reminder gagal dikirim.');
    } finally {
      setBusy(false);
    }
  };

  const confirmations = notifications.filter((item) => item.type === 'TECHNICIAN_CONFIRMATION');

  return (
    <View style={{ padding: 16, gap: 12 }}>
      <View style={styles.card}>
        <Text style={styles.title}>Kirim reminder ke teknisi</Text>
        {loading ? (
          <ActivityIndicator color="#0369A1" />
        ) : technicians.length === 0 ? (
          <Text style={styles.muted}>Belum ada akun teknisi aktif pada toren ini.</Text>
        ) : (
          <>
            <Text style={styles.label}>Pilih teknisi</Text>
            <View style={styles.technicianList}>
              {technicians.map((technician) => (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedUid === technician.uid }}
                  key={technician.uid}
                  onPress={() => setSelectedUid(technician.uid)}
                  style={[styles.technician, selectedUid === technician.uid && styles.technicianSelected]}
                >
                  <Text style={{ color: selectedUid === technician.uid ? '#FFFFFF' : '#1F2937' }}>
                    {technician.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              accessibilityLabel="Pesan reminder"
              maxLength={500}
              multiline
              onChangeText={setMessage}
              placeholder="Tulis reminder untuk teknisi"
              style={styles.input}
              value={message}
            />
            <Text style={styles.muted}>{message.length}/500 karakter</Text>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={busy || technicians.length === 0}
              onPress={() => void sendReminder()}
              style={[styles.button, (busy || technicians.length === 0) && styles.buttonDisabled]}
            >
              <Text style={styles.buttonText}>{busy ? 'Mengirim...' : 'Kirim reminder'}</Text>
            </TouchableOpacity>
          </>
        )}
        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {notice && <Text style={styles.success}>{notice}</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Konfirmasi dari teknisi</Text>
        {confirmations.length === 0 ? (
          <Text style={styles.muted}>Belum ada konfirmasi level 90%.</Text>
        ) : confirmations.slice(0, 10).map((item) => (
          <View key={item.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.body}>{item.body}</Text>
              <Text style={styles.muted}>{formatTime(item.createdAt)}</Text>
            </View>
            <Text style={styles.confirmed}>Dikonfirmasi</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Status reminder</Text>
        {reminders.length === 0 ? (
          <Text style={styles.muted}>Belum ada reminder terkirim.</Text>
        ) : (
          <ScrollView style={{ maxHeight: 220 }}>
            {reminders.map((reminder) => (
              <View key={reminder.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.body}>{reminder.body}</Text>
                  <Text style={styles.muted}>
                    {technicians.find((item) => item.uid === reminder.targetUid)?.name ?? 'Teknisi'} · {formatTime(reminder.createdAt)}
                  </Text>
                </View>
                <Text style={reminder.status === 'CONFIRMED' ? styles.confirmed : styles.pending}>
                  {reminder.status === 'CONFIRMED' ? 'Dikonfirmasi' : 'Menunggu'}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
};

const styles = {
  card: { backgroundColor: '#FFFFFF', borderColor: '#DDE5EB', borderWidth: 1, borderRadius: 14, padding: 16 },
  title: { color: '#0F2A3A', fontSize: 16, fontWeight: '700' as const, marginBottom: 8 },
  label: { color: '#374151', fontSize: 13, marginTop: 6 },
  muted: { color: '#6B7280', fontSize: 12, marginTop: 5 },
  technicianList: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8, marginTop: 8 },
  technician: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 },
  technicianSelected: { backgroundColor: '#0369A1', borderColor: '#0369A1' },
  input: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, minHeight: 80, padding: 10, marginTop: 10, textAlignVertical: 'top' as const },
  button: { backgroundColor: '#0369A1', borderRadius: 8, alignItems: 'center' as const, padding: 11, marginTop: 10 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontWeight: '700' as const },
  error: { color: '#B91C1C', fontSize: 12, marginTop: 8 },
  success: { color: '#166534', fontSize: 12, marginTop: 8 },
  row: { borderTopWidth: 1, borderColor: '#E5E7EB', paddingVertical: 10, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  body: { color: '#374151', fontSize: 13 },
  confirmed: { color: '#047857', fontSize: 12, fontWeight: '700' as const },
  pending: { color: '#B45309', fontSize: 12, fontWeight: '700' as const },
};
