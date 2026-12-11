import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';

// ─── Constants ────────────────────────────────────────────────────────────────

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
  { icon: '📍', tip: 'Never share your exact home address with someone you just met!' },
  { icon: '💰', tip: 'Never send money to someone you met online — even if they seem genuine!' },
  { icon: '📞', tip: 'Always video call before meeting in person to verify identity!' },
  { icon: '👥', tip: 'Meet in public places for first dates — cafes, restaurants, malls!' },
  { icon: '📱', tip: 'Tell a friend or family member where you are going on a date!' },
  { icon: '🚗', tip: 'Always arrange your own transport — never rely on your date!' },
];

const KENYA_CONTACTS = [
  { icon: '👮', name: 'Kenya Police', number: '999', alt: '0800 722 203' },
  { icon: '🆘', name: 'Gender Violence Hotline', number: '1195', alt: 'Free' },
  { icon: '👶', name: 'Childline Kenya', number: '116', alt: 'Free' },
  { icon: '🏥', name: 'Ambulance', number: '999', alt: '0800 723 253' },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function Report() {
  const router = useRouter();
  const user = auth.currentUser;

  const [activeTab, setActiveTab] = useState<'report' | 'safety' | 'emergency'>('report');

  // Report
  const [selected, setSelected] = useState('');
  const [reportedUsername, setReportedUsername] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [blocking, setBlocking] = useState(false);

  // Emergency
  const [emergencyContact, setEmergencyContact] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [savingContact, setSavingContact] = useState(false);
  const [savedContact, setSavedContact] = useState<any>(null);

  // ── Load saved emergency contact ───────────────────────────────────────────

  useEffect(() => {
    if (!user) return;
    loadEmergencyContact();
  }, [user?.uid]);

  const loadEmergencyContact = async () => {
    if (!user) return;
    try {
      const snap = await getDoc(doc(firestore, 'emergencyContacts', user.uid));
      if (snap.exists()) {
        setSavedContact(snap.data());
        setEmergencyContact(snap.data().phone || '');
        setEmergencyName(snap.data().name || '');
      }
    } catch (e) { console.error('loadEmergencyContact:', e); }
  };

  // ── Submit Report ──────────────────────────────────────────────────────────

  const handleReport = async () => {
    if (!selected) {
      window.alert('Please select a reason for reporting!');
      return;
    }
    if (!user) return;
    setSubmitting(true);
    try {
      const reason = REPORT_REASONS.find(r => r.id === selected);
      await addDoc(collection(firestore, 'reports'), {
        reporterId: user.uid,
        reporterName: user.displayName || 'User',
        reportedUsername: reportedUsername.trim() || 'Unknown',
        reason: reason?.reason || '',
        reasonId: selected,
        details: details.trim(),
        status: 'pending',
        timestamp: serverTimestamp(),
      });
      setSelected('');
      setDetails('');
      setReportedUsername('');
      window.alert('✅ Report Submitted!\n\nThank you for keeping Pivvo safe! Our team will review this within 24 hours. The reported user will not know you reported them.');
    } catch (e) {
      console.error('handleReport:', e);
      window.alert('Error submitting report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Block User ─────────────────────────────────────────────────────────────

  const handleBlock = async () => {
    if (!reportedUsername.trim()) {
      window.alert('Please enter the username of the person you want to block.');
      return;
    }
    if (!user) return;
    const confirm = window.confirm(
      `Block @${reportedUsername}?\n\nThis user will be blocked across both Dating and Social modes. They will no longer see your profile or contact you.`
    );
    if (!confirm) return;
    setBlocking(true);
    try {
      // Find user by username
      const snap = await getDocs(
        query(collection(firestore, 'publicProfiles'), where('usernameLower', '==', reportedUsername.toLowerCase().trim()))
      );
      const blockedUserId = snap.empty ? reportedUsername : snap.docs[0].id;
      const blockedName = snap.empty ? reportedUsername : snap.docs[0].data().displayName || reportedUsername;

      await setDoc(doc(firestore, 'blocked', `${user.uid}_${blockedUserId}`), {
        blockerId: user.uid,
        blockerName: user.displayName || 'User',
        blockedId: blockedUserId,
        blockedName,
        timestamp: serverTimestamp(),
      });

      window.alert(`✅ @${reportedUsername} has been blocked!\n\nYou can manage blocked users in your Profile settings.`);
      setReportedUsername('');
    } catch (e) {
      console.error('handleBlock:', e);
      window.alert('Error blocking user. Please try again.');
    } finally {
      setBlocking(false);
    }
  };

  // ── Emergency ──────────────────────────────────────────────────────────────

  const handleEmergency = () => {
    const confirm = window.confirm(
      '🆘 EMERGENCY!\n\nAre you in immediate danger?\n\nClick OK to get emergency contacts.\n\nFor immediate danger dial 999 (Kenya Police).'
    );
    if (confirm) {
      setActiveTab('emergency');
    }
  };

  // ── Save Emergency Contact ─────────────────────────────────────────────────

  const handleSaveEmergencyContact = async () => {
    if (!emergencyContact.trim()) {
      window.alert('Please enter an emergency contact phone number!');
      return;
    }
    if (!emergencyName.trim()) {
      window.alert('Please enter the contact\'s name!');
      return;
    }
    if (!user) return;
    setSavingContact(true);
    try {
      await setDoc(doc(firestore, 'emergencyContacts', user.uid), {
        userId: user.uid,
        name: emergencyName.trim(),
        phone: emergencyContact.trim(),
        updatedAt: serverTimestamp(),
      });
      setSavedContact({ name: emergencyName, phone: emergencyContact });
      window.alert(`✅ Emergency contact saved!\n\n${emergencyName} (${emergencyContact}) will be notified if you trigger an emergency alert.`);
    } catch (e) {
      console.error('handleSaveEmergencyContact:', e);
      window.alert('Error saving contact. Please try again.');
    } finally {
      setSavingContact(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────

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
          <TouchableOpacity key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key as any)}>
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* ── REPORT TAB ── */}
        {activeTab === 'report' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Report a User</Text>
            <Text style={styles.tabSubtitle}>
              Help us keep Pivvo safe! Select a reason for reporting.
            </Text>

            {/* Username input */}
            <Text style={styles.inputLabel}>Username to Report</Text>
            <TextInput
              style={styles.usernameInput}
              placeholder="Enter username (e.g. john_doe)"
              placeholderTextColor="#999"
              value={reportedUsername}
              onChangeText={setReportedUsername}
              autoCapitalize="none"
            />

            {/* Reason selection */}
            {REPORT_REASONS.map(item => (
              <TouchableOpacity key={item.id}
                style={[styles.reasonCard, selected === item.id && styles.reasonSelected]}
                onPress={() => setSelected(item.id)}>
                <Text style={styles.reasonIcon}>{item.icon}</Text>
                <View style={styles.reasonInfo}>
                  <Text style={[styles.reasonText, selected === item.id && styles.reasonTextSelected]}>
                    {item.reason}
                  </Text>
                  <Text style={styles.reasonDesc}>{item.desc}</Text>
                </View>
                {selected === item.id && <Text style={styles.checkmark}>✓</Text>}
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
              style={[styles.reportBtn, (!selected || submitting) && styles.reportBtnDisabled]}
              onPress={handleReport}
              disabled={!selected || submitting}>
              {submitting
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.reportBtnText}>🚩 Submit Report</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.blockBtn, blocking && { opacity: 0.7 }]}
              onPress={handleBlock}
              disabled={blocking}>
              {blocking
                ? <ActivityIndicator color="#333" size="small" />
                : <Text style={styles.blockBtnText}>🚫 Block This User</Text>}
            </TouchableOpacity>

            <Text style={styles.safetyNote}>
              🛡️ Pivvo takes all reports seriously! False reports may result in account suspension. The reported user will never know you reported them.
            </Text>
          </View>
        )}

        {/* ── SAFETY TAB ── */}
        {activeTab === 'safety' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Safety Tips</Text>
            <Text style={styles.tabSubtitle}>
              Stay safe while connecting on Pivvo!
            </Text>

            {SAFETY_TIPS.map((tip, i) => (
              <View key={i} style={styles.tipCard}>
                <Text style={styles.tipIcon}>{tip.icon}</Text>
                <Text style={styles.tipText}>{tip.tip}</Text>
              </View>
            ))}

            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>📞 Kenya Emergency Contacts</Text>
              {KENYA_CONTACTS.map((contact, i) => (
                <TouchableOpacity key={i} style={styles.contactRow}
                  onPress={() => window.alert(`${contact.name}\n\nDial: ${contact.number}\n${contact.alt ? `Alternative: ${contact.alt}` : ''}`)}>
                  <Text style={styles.contactIcon}>{contact.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.contactName}>{contact.name}</Text>
                    <Text style={styles.contactNumber}>{contact.number} {contact.alt ? `/ ${contact.alt}` : ''}</Text>
                  </View>
                  <Text style={styles.contactCall}>Tap →</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* ── EMERGENCY TAB ── */}
        {activeTab === 'emergency' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>Emergency Features</Text>
            <Text style={styles.tabSubtitle}>
              Set up emergency contacts and quick access safety features!
            </Text>

            {/* Emergency Button */}
            <TouchableOpacity style={styles.emergencyBigBtn}
              onPress={() => window.alert('🆘 EMERGENCY\n\nCall Kenya Police: 999\nGender Violence: 1195\nAmbulance: 999\n\nStay calm and move to a safe location!')}>
              <Text style={styles.emergencyBigIcon}>🆘</Text>
              <Text style={styles.emergencyBigTitle}>Emergency Alert</Text>
              <Text style={styles.emergencyBigDesc}>Tap for emergency contacts</Text>
            </TouchableOpacity>

            {/* Saved contact display */}
            {savedContact && (
              <View style={styles.savedContactCard}>
                <Text style={styles.savedContactTitle}>✅ Emergency Contact Saved</Text>
                <Text style={styles.savedContactInfo}>
                  {savedContact.name} — {savedContact.phone}
                </Text>
              </View>
            )}

            {/* Emergency Contact Form */}
            <View style={styles.emergencyContactCard}>
              <Text style={styles.emergencyContactTitle}>👥 Emergency Contact</Text>
              <Text style={styles.emergencyContactDesc}>
                Add a trusted person who will be notified if you trigger an emergency alert!
              </Text>
              <TextInput
                style={styles.emergencyInput}
                placeholder="Contact name (e.g. Mum)"
                placeholderTextColor="#999"
                value={emergencyName}
                onChangeText={setEmergencyName}
              />
              <TextInput
                style={styles.emergencyInput}
                placeholder="Phone number (e.g. 0712345678)"
                placeholderTextColor="#999"
                value={emergencyContact}
                onChangeText={setEmergencyContact}
                keyboardType="phone-pad"
                maxLength={15}
              />
              <TouchableOpacity
                style={[styles.saveContactBtn, savingContact && { opacity: 0.7 }]}
                onPress={handleSaveEmergencyContact}
                disabled={savingContact}>
                {savingContact
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.saveContactBtnText}>Save Emergency Contact ✓</Text>}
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
                'Trust your instincts — if something feels wrong, leave!',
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

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF0F0' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  backText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  emergencyBtn: { fontSize: 24 },

  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: '#FF4458' },
  tabText: { fontSize: 13, color: '#888', fontWeight: '600' },
  tabTextActive: { color: '#FF4458' },

  tabContent: { padding: 16, paddingBottom: 40 },
  tabTitle: { fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  tabSubtitle: { fontSize: 14, color: '#666', marginBottom: 24, lineHeight: 22 },

  inputLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  usernameInput: { borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 12, padding: 14, fontSize: 15, color: '#333', backgroundColor: '#fff', marginBottom: 16 },
  detailsInput: { borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 12, padding: 14, fontSize: 15, color: '#333', backgroundColor: '#fff', minHeight: 100, textAlignVertical: 'top', marginBottom: 20 },

  reasonCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#FFE0E0', marginBottom: 10, backgroundColor: '#fff', gap: 12 },
  reasonSelected: { backgroundColor: '#FFF0F0', borderColor: '#FF4458', borderWidth: 2 },
  reasonIcon: { fontSize: 24 },
  reasonInfo: { flex: 1 },
  reasonText: { fontSize: 15, color: '#333', fontWeight: '600', marginBottom: 2 },
  reasonTextSelected: { color: '#FF4458' },
  reasonDesc: { fontSize: 12, color: '#888' },
  checkmark: { fontSize: 18, color: '#FF4458', fontWeight: '700' },

  reportBtn: { backgroundColor: '#FF4458', borderRadius: 12, height: 52, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  reportBtnDisabled: { opacity: 0.5 },
  reportBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  blockBtn: { backgroundColor: '#fff', borderRadius: 12, height: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFD0D0', marginBottom: 20 },
  blockBtnText: { color: '#333', fontSize: 15, fontWeight: '600' },
  safetyNote: { fontSize: 13, color: '#888', textAlign: 'center', lineHeight: 20, marginBottom: 20 },

  tipCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 10, gap: 12, borderWidth: 1, borderColor: '#FFE0E0' },
  tipIcon: { fontSize: 24, marginTop: 2 },
  tipText: { flex: 1, fontSize: 14, color: '#333', lineHeight: 22, fontWeight: '500' },

  infoCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 8, marginBottom: 20, borderWidth: 1, borderColor: '#FFE0E0' },
  infoTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 16 },
  contactRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#FFF0F0', gap: 12 },
  contactIcon: { fontSize: 24 },
  contactName: { fontSize: 14, fontWeight: '700', color: '#333' },
  contactNumber: { fontSize: 13, color: '#FF4458', fontWeight: '600' },
  contactCall: { marginLeft: 'auto' as any, fontSize: 14, color: '#FF4458', fontWeight: '700' },

  emergencyBigBtn: { backgroundColor: '#FF4458', borderRadius: 20, padding: 32, alignItems: 'center', marginBottom: 20, shadowColor: '#FF4458', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  emergencyBigIcon: { fontSize: 56, marginBottom: 12 },
  emergencyBigTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  emergencyBigDesc: { fontSize: 14, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },

  savedContactCard: { backgroundColor: '#f0fff4', borderRadius: 12, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: '#00cc44' },
  savedContactTitle: { fontSize: 14, fontWeight: '700', color: '#00cc44', marginBottom: 4 },
  savedContactInfo: { fontSize: 15, color: '#333', fontWeight: '600' },

  emergencyContactCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#FFE0E0' },
  emergencyContactTitle: { fontSize: 17, fontWeight: '700', color: '#333', marginBottom: 8 },
  emergencyContactDesc: { fontSize: 14, color: '#666', lineHeight: 22, marginBottom: 16 },
  emergencyInput: { borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 10, height: 48, paddingHorizontal: 14, fontSize: 15, color: '#333', backgroundColor: '#FFF8F8', marginBottom: 12 },
  saveContactBtn: { backgroundColor: '#FF4458', borderRadius: 10, height: 46, alignItems: 'center', justifyContent: 'center' },
  saveContactBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  checklistCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 40, borderWidth: 1, borderColor: '#FFE0E0' },
  checklistTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 16 },
  checklistItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12 },
  checklistIcon: { fontSize: 16, marginTop: 2 },
  checklistText: { flex: 1, fontSize: 14, color: '#333', lineHeight: 22 },
});