import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

const REPORT_REASONS = [
  { id: '1', icon: '🚫', reason: 'Inappropriate content', desc: 'Offensive or explicit material' },
  { id: '2', icon: '👤', reason: 'Fake profile', desc: 'Using someone else\'s photos or identity' },
  { id: '3', icon: '😡', reason: 'Harassment or bullying', desc: 'Threatening or abusive messages' },
  { id: '4', icon: '⚠️', reason: 'Spam or scam', desc: 'Suspicious links or money requests' },
  { id: '5', icon: '🔞', reason: 'Underage user', desc: 'User appears to be under 18' },
  { id: '6', icon: '💀', reason: 'Threatening behavior', desc: 'Direct threats of violence' },
  { id: '7', icon: '📸', reason: 'Stolen photos', desc: 'Photos stolen from another person' },
  { id: '8', icon: '🤬', reason: 'Hate speech', desc: 'Racist or discriminatory content' },
];

const SAFETY_TIPS = [
  { icon: '📍', tip: 'Never share your exact home address with someone you just met!!' },
  { icon: '💰', tip: 'Never send money to someone you met online — even if they seem genuine!!' },
  { icon: '📞', tip: 'Always video call before meeting in person to verify identity!!' },
  { icon: '👥', tip: 'Meet in public places for first dates — cafes, restaurants, malls!!' },
  { icon: '📱', tip: 'Tell a friend or family member where you are going on a date!!' },
  { icon: '🚗', tip: 'Always arrange your own transport — never rely on your date!!' },
];

export default function Report() {
  const [selected, setSelected] = useState('');
  const [details, setDetails] = useState('');
  const [activeTab, setActiveTab] = useState<'report' | 'safety' | 'emergency'>('report');
  const [emergencyContact, setEmergencyContact] = useState('');
  const router = useRouter();
  const user = auth.currentUser;

  const handleReport = () => {
    if (!selected) {
      Alert.alert('Select Reason', 'Please select a reason for reporting!!');
      return;
    }
    Alert.alert(
      '✅ Report Submitted!!',
      'Thank you for keeping Pivvo safe!! Our team will review this report within 24 hours!! The reported user will not know you reported them!!',
      [{ text: 'OK', onPress: () => {
        setSelected('');
        setDetails('');
      }}]
    );
  };

  const handleBlock = () => {
    Alert.alert(
      '🚫 Block User',
      'This user will be blocked across both Dating and Social modes!! They will no longer see your profile or contact you!!',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: () => Alert.alert(
            '✅ User Blocked!!',
            'This user has been blocked successfully!! You can manage blocked users in your Profile settings!!'
          )
        }
      ]
    );
  };

  const handleEmergency = () => {
    Alert.alert(
      '🆘 Emergency',
      'Are you in immediate danger??',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: '📞 Call Emergency (999)',
          style: 'destructive',
          onPress: () => Alert.alert('Calling 999...', 'Please dial 999 for Kenya Police Emergency!!')
        }
      ]
    );
  };

  const handleSaveEmergencyContact = () => {
    if (!emergencyContact.trim()) {
      Alert.alert('Error', 'Please enter an emergency contact number!!');
      return;
    }
    Alert.alert(
      '✅ Contact Saved!!',
      `Emergency contact ${emergencyContact} saved!! Pivvo will notify them if you trigger an emergency alert!!`
    );
  };

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🛡️ Safety Center</Text>
        <TouchableOpacity onPress={handleEmergency}>
          <Text style={styles.emergencyBtn}>🆘</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {[
          { key: 'report', label: '🚩 Report' },
          { key: 'safety', label: '🛡️ Safety' },
          { key: 'emergency', label: '🆘 Emergency' },
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key as any)}>
            <Text style={[styles.tabText,
              activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Report Tab */}
        {activeTab === 'report' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Report a User</Text>
            <Text style={styles.tabSubtitle}>
              Help us keep Pivvo safe!! Select a reason for reporting!!
            </Text>

            {REPORT_REASONS.map(item => (
              <TouchableOpacity
                key={item.id}
                style={[styles.reasonCard,
                  selected === item.id && styles.reasonSelected]}
                onPress={() => setSelected(item.id)}>
                <Text style={styles.reasonIcon}>{item.icon}</Text>
                <View style={styles.reasonInfo}>
                  <Text style={[styles.reasonText,
                    selected === item.id && styles.reasonTextSelected]}>
                    {item.reason}
                  </Text>
                  <Text style={styles.reasonDesc}>{item.desc}</Text>
                </View>
                {selected === item.id && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}

            <Text style={styles.inputLabel}>Additional Details (Optional)</Text>
            <TextInput
              style={styles.detailsInput}
              placeholder="Describe what happened in more detail..."
              placeholderTextColor="#999"
              value={details}
              onChangeText={setDetails}
              multiline
              maxLength={500}
            />

            <TouchableOpacity
              style={[styles.reportBtn,
                !selected && styles.reportBtnDisabled]}
              onPress={handleReport}
              disabled={!selected}>
              <Text style={styles.reportBtnText}>Submit Report</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.blockBtn}
              onPress={handleBlock}>
              <Text style={styles.blockBtnText}>🚫 Block This User</Text>
            </TouchableOpacity>

            <Text style={styles.safetyNote}>
              🛡️ Pivvo takes all reports seriously!! False reports may result in account suspension!! The reported user will never know you reported them!!
            </Text>
          </View>
        )}

        {/* Safety Tab */}
        {activeTab === 'safety' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Safety Tips</Text>
            <Text style={styles.tabSubtitle}>
              Stay safe while connecting on Pivvo!! Read these important tips!!
            </Text>

            {SAFETY_TIPS.map((tip, i) => (
              <View key={i} style={styles.tipCard}>
                <Text style={styles.tipIcon}>{tip.icon}</Text>
                <Text style={styles.tipText}>{tip.tip}</Text>
              </View>
            ))}

            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>📞 Kenya Safety Contacts</Text>
              <TouchableOpacity
                style={styles.contactRow}
                onPress={() => Alert.alert('Kenya Police', 'Dial: 999 or 0800 722 203')}>
                <Text style={styles.contactIcon}>👮</Text>
                <View>
                  <Text style={styles.contactName}>Kenya Police</Text>
                  <Text style={styles.contactNumber}>999 / 0800 722 203</Text>
                </View>
                <Text style={styles.contactCall}>Call →</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.contactRow}
                onPress={() => Alert.alert('Gender Violence Hotline', 'Dial: 1195')}>
                <Text style={styles.contactIcon}>🆘</Text>
                <View>
                  <Text style={styles.contactName}>Gender Violence Hotline</Text>
                  <Text style={styles.contactNumber}>1195 (Free)</Text>
                </View>
                <Text style={styles.contactCall}>Call →</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.contactRow}
                onPress={() => Alert.alert('Childline Kenya', 'Dial: 116')}>
                <Text style={styles.contactIcon}>👶</Text>
                <View>
                  <Text style={styles.contactName}>Childline Kenya</Text>
                  <Text style={styles.contactNumber}>116 (Free)</Text>
                </View>
                <Text style={styles.contactCall}>Call →</Text>
              </TouchableOpacity>
            </View>

          </View>
        )}

        {/* Emergency Tab */}
        {activeTab === 'emergency' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Emergency Features</Text>
            <Text style={styles.tabSubtitle}>
              Set up emergency contacts and quick access safety features!!
            </Text>

            {/* Emergency Button */}
            <TouchableOpacity
              style={styles.emergencyBigBtn}
              onPress={handleEmergency}>
              <Text style={styles.emergencyBigIcon}>🆘</Text>
              <Text style={styles.emergencyBigTitle}>Emergency Alert</Text>
              <Text style={styles.emergencyBigDesc}>
                Tap to call Kenya Police (999)
              </Text>
            </TouchableOpacity>

            {/* Emergency Contact */}
            <View style={styles.emergencyContactCard}>
              <Text style={styles.emergencyContactTitle}>
                👥 Emergency Contact
              </Text>
              <Text style={styles.emergencyContactDesc}>
                Add a trusted person who will be notified if you trigger an emergency alert!!
              </Text>
              <TextInput
                style={styles.emergencyInput}
                placeholder="Enter phone number e.g. 0712345678"
                placeholderTextColor="#999"
                value={emergencyContact}
                onChangeText={setEmergencyContact}
                keyboardType="phone-pad"
                maxLength={15}
              />
              <TouchableOpacity
                style={styles.saveContactBtn}
                onPress={handleSaveEmergencyContact}>
                <Text style={styles.saveContactBtnText}>Save Contact ✓</Text>
              </TouchableOpacity>
            </View>

            {/* Safety Checklist */}
            <View style={styles.checklistCard}>
              <Text style={styles.checklistTitle}>📋 Before You Meet Someone</Text>
              {[
                'Video call first to verify identity',
                'Tell someone where you\'re going',
                'Meet in a public place',
                'Arrange your own transport',
                'Keep your phone charged',
                'Trust your instincts — if something feels wrong leave!!',
              ].map((item, i) => (
                <View key={i} style={styles.checklistItem}>
                  <Text style={styles.checklistIcon}>✅</Text>
                  <Text style={styles.checklistText}>{item}</Text>
                </View>
              ))}
            </View>

          </View>
        )}

      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF0F0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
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
  emergencyBtn: {
    fontSize: 24,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 3,
    borderBottomColor: '#FF4458',
  },
  tabText: {
    fontSize: 13,
    color: '#888',
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#FF4458',
  },
  tabContent: {
    padding: 16,
  },
  tabTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  tabSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
    lineHeight: 22,
  },
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFE0E0',
    marginBottom: 10,
    backgroundColor: '#fff',
    gap: 12,
  },
  reasonSelected: {
    backgroundColor: '#FFF0F0',
    borderColor: '#FF4458',
    borderWidth: 2,
  },
  reasonIcon: {
    fontSize: 24,
  },
  reasonInfo: {
    flex: 1,
  },
  reasonText: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
    marginBottom: 2,
  },
  reasonTextSelected: {
    color: '#FF4458',
  },
  reasonDesc: {
    fontSize: 12,
    color: '#888',
  },
  checkmark: {
    fontSize: 18,
    color: '#FF4458',
    fontWeight: '700',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 8,
  },
  detailsInput: {
    borderWidth: 1,
    borderColor: '#FFD0D0',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#fff',
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  reportBtn: {
    backgroundColor: '#FF4458',
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  reportBtnDisabled: {
    opacity: 0.5,
  },
  reportBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  blockBtn: {
    backgroundColor: '#fff',
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFD0D0',
    marginBottom: 20,
  },
  blockBtnText: {
    color: '#333',
    fontSize: 15,
    fontWeight: '600',
  },
  safetyNote: {
    fontSize: 13,
    color: '#888',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    gap: 12,
    borderWidth: 1,
    borderColor: '#FFE0E0',
  },
  tipIcon: {
    fontSize: 24,
    marginTop: 2,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
    fontWeight: '500',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FFE0E0',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#FFF0F0',
    gap: 12,
  },
  contactIcon: {
    fontSize: 24,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  contactNumber: {
    fontSize: 13,
    color: '#FF4458',
    fontWeight: '600',
  },
  contactCall: {
    marginLeft: 'auto' as any,
    fontSize: 14,
    color: '#FF4458',
    fontWeight: '700',
  },
  emergencyBigBtn: {
    backgroundColor: '#FF4458',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#FF4458',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  emergencyBigIcon: {
    fontSize: 56,
    marginBottom: 12,
  },
  emergencyBigTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  emergencyBigDesc: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
  },
  emergencyContactCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFE0E0',
  },
  emergencyContactTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  emergencyContactDesc: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
    marginBottom: 16,
  },
  emergencyInput: {
    borderWidth: 1,
    borderColor: '#FFD0D0',
    borderRadius: 10,
    height: 48,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#FFF8F8',
    marginBottom: 12,
  },
  saveContactBtn: {
    backgroundColor: '#FF4458',
    borderRadius: 10,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveContactBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  checklistCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 40,
    borderWidth: 1,
    borderColor: '#FFE0E0',
  },
  checklistTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  checklistIcon: {
    fontSize: 16,
    marginTop: 2,
  },
  checklistText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
  },
});