import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const REPORT_REASONS = [
  { id: '1', icon: '🚫', reason: 'Inappropriate content' },
  { id: '2', icon: '👤', reason: 'Fake profile' },
  { id: '3', icon: '😡', reason: 'Harassment or bullying' },
  { id: '4', icon: '⚠️', reason: 'Spam or scam' },
  { id: '5', icon: '🔞', reason: 'Underage user' },
  { id: '6', icon: '💀', reason: 'Threatening behavior' },
  { id: '7', icon: '📸', reason: 'Stolen photos' },
  { id: '8', icon: '🤬', reason: 'Hate speech' },
];

export default function Report() {
  const [selected, setSelected] = useState('');
  const router = useRouter();

  const handleReport = () => {
    if (!selected) {
      Alert.alert('Please select a reason');
      return;
    }
    Alert.alert(
      'Report Submitted',
      'Thank you for keeping Pivvo safe!! Our team will review this report within 24 hours.',
      [{ text: 'OK', onPress: () => router.push('/home' as any) }]
    );
  };

  const handleBlock = () => {
    Alert.alert(
      'Block User',
      'This user will be blocked and will no longer be able to see your profile or contact you.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: () => {
            Alert.alert('User Blocked', 'This user has been blocked successfully!!');
            router.push('/home' as any);
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Report User</Text>
        <View style={{ width: 60 }} />
      </View>

      <Text style={styles.subtitle}>
        Help us keep Pivvo safe!! Select a reason for reporting:
      </Text>

      {REPORT_REASONS.map(item => (
        <TouchableOpacity
          key={item.id}
          style={[styles.reasonCard,
            selected === item.id && styles.reasonSelected]}
          onPress={() => setSelected(item.id)}>
          <Text style={styles.reasonIcon}>{item.icon}</Text>
          <Text style={[styles.reasonText,
            selected === item.id && styles.reasonTextSelected]}>
            {item.reason}
          </Text>
          {selected === item.id && (
            <Text style={styles.checkmark}>✓</Text>
          )}
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={styles.reportBtn}
        onPress={handleReport}>
        <Text style={styles.reportBtnText}>Submit Report</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.blockBtn}
        onPress={handleBlock}>
        <Text style={styles.blockBtnText}>🚫 Block This User</Text>
      </TouchableOpacity>

      <Text style={styles.safetyNote}>
        🛡️ Pivvo takes all reports seriously. False reports may result in account suspension.
      </Text>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  backText: {
    fontSize: 16,
    color: '#FF4458',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 24,
    lineHeight: 22,
  },
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 10,
    backgroundColor: '#f9f9f9',
    gap: 12,
  },
  reasonSelected: {
    backgroundColor: '#FFF0F0',
    borderColor: '#FF4458',
  },
  reasonIcon: {
    fontSize: 22,
  },
  reasonText: {
    flex: 1,
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  reasonTextSelected: {
    color: '#FF4458',
    fontWeight: '700',
  },
  checkmark: {
    fontSize: 18,
    color: '#FF4458',
    fontWeight: '700',
  },
  reportBtn: {
    backgroundColor: '#FF4458',
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  reportBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  blockBtn: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 24,
  },
  blockBtnText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  safetyNote: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  },
});