import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';

const PERSONAS = [
  { id: 'soft', emoji: '🌸', label: 'Soft Mode', desc: 'Gentle, warm, nurturing energy', color: '#EC4899', bg: '#FDF2F8' },
  { id: 'savage', emoji: '🔥', label: 'Savage Mode', desc: 'Bold, direct, no-filter vibes', color: '#FF4458', bg: '#FFF0F0' },
  { id: 'flirty', emoji: '😏', label: 'Flirty Mode', desc: 'Playful, charming, fun energy', color: '#F97316', bg: '#FFF7ED' },
  { id: 'intellectual', emoji: '🧠', label: 'Thinker Mode', desc: 'Deep, curious, philosophical', color: '#6366F1', bg: '#EEF2FF' },
  { id: 'mysterious', emoji: '🕵️', label: 'Mystery Mode', desc: 'Enigmatic, intriguing energy', color: '#1a1a2e', bg: '#f5f5f5' },
  { id: 'hype', emoji: '⚡', label: 'Hype Mode', desc: 'Energetic, enthusiastic, loud', color: '#FFD700', bg: '#FFFBF0' },
  { id: 'chill', emoji: '😎', label: 'Chill Mode', desc: 'Laid-back, easy-going vibes', color: '#22C55E', bg: '#F0FFF4' },
  { id: 'creative', emoji: '🎨', label: 'Creative Mode', desc: 'Artsy, imaginative, expressive', color: '#8B5CF6', bg: '#F5F3FF' },
];

export default function Personalities() {
  const user = auth.currentUser;
  const [activePersona, setActivePersona] = useState<any>(null);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [others, setOthers] = useState<any[]>([]);
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    if (!user) return;
    // Listen to my active persona
    const q = query(collection(firestore, 'activePersonas'), where('userId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        const data = snap.docs[0].data();
        setActiveDocId(snap.docs[0].id);
        const persona = PERSONAS.find(p => p.id === data.personaId) || { id: data.personaId, emoji: '✨', label: data.customName || data.personaId, desc: 'Custom persona', color: '#FF4458', bg: '#FFF0F0' };
        setActivePersona({ ...persona, expiresAt: data.expiresAt });
      } else {
        setActiveDocId(null);
        setActivePersona(null);
      }
    });

    // Listen to others' active personas
    const othersQ = query(collection(firestore, 'activePersonas'));
    const othersUnsub = onSnapshot(othersQ, (snap) => {
      setOthers(
        snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter((p: any) => p.userId !== user.uid)
      );
    });

    return () => { unsub(); othersUnsub(); };
  }, [user]);

  // Countdown timer
  useEffect(() => {
    if (!activePersona?.expiresAt) return;
    const interval = setInterval(() => {
      const now = Date.now();
      const expires = activePersona.expiresAt?.toMillis?.() || activePersona.expiresAt;
      const diff = expires - now;
      if (diff <= 0) {
        setTimeLeft('Expired');
        clearInterval(interval);
        return;
      }
      const hours = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${hours}h ${mins}m ${secs}s`);
    }, 1000);
    return () => clearInterval(interval);
  }, [activePersona]);

  const activatePersona = async (persona: any, customLabel?: string) => {
    if (!user) { Alert.alert('Sign in required'); return; }
    try {
      // Remove old persona
      if (activeDocId) await deleteDoc(doc(firestore, 'activePersonas', activeDocId));

      const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours
      await addDoc(collection(firestore, 'activePersonas'), {
        userId: user.uid,
        displayName: customLabel || persona.label,
        originalName: user.displayName || 'Anon',
        personaId: persona.id,
        customName: customLabel || null,
        emoji: persona.emoji,
        color: persona.color,
        expiresAt,
        timestamp: serverTimestamp(),
      });
      setShowCustom(false);
      setCustomName('');
      Alert.alert(`${persona.emoji} Activated!`, `You are now in ${customLabel || persona.label} for 2 hours!`);
    } catch (e) {
      console.error('activatePersona:', e);
      Alert.alert('Error', 'Could not activate persona. Please try again.');
    }
  };

  const deactivatePersona = async () => {
    if (!activeDocId) return;
    try {
      await deleteDoc(doc(firestore, 'activePersonas', activeDocId));
      Alert.alert('Back to yourself!', 'Your persona has been removed.');
    } catch (e) {
      Alert.alert('Error', 'Could not deactivate. Please try again.');
    }
  };

  const getPersonaForOther = (p: any) => PERSONAS.find(pr => pr.id === p.personaId) || { emoji: '✨', label: p.displayName, color: '#FF4458', bg: '#FFF0F0' };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>🦸 Identity Play</Text>
        <Text style={styles.subtitle}>Try a temporary persona for 2 hours. Be yourself — just a different version.</Text>
      </View>

      {/* Active persona */}
      {activePersona && (
        <View style={[styles.activeCard, { backgroundColor: activePersona.bg, borderColor: activePersona.color }]}>
          <Text style={styles.activeEmoji}>{activePersona.emoji}</Text>
          <View style={styles.activeInfo}>
            <Text style={styles.activeLabel}>Active Persona</Text>
            <Text style={[styles.activeName, { color: activePersona.color }]}>{activePersona.label}</Text>
            <Text style={styles.activeTimer}>⏱ {timeLeft} remaining</Text>
          </View>
          <TouchableOpacity style={styles.deactivateBtn} onPress={deactivatePersona}>
            <Text style={styles.deactivateBtnText}>End</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Persona grid */}
      <Text style={styles.sectionTitle}>Choose a Persona</Text>
      <View style={styles.personaGrid}>
        {PERSONAS.map(persona => (
          <TouchableOpacity
            key={persona.id}
            style={[styles.personaCard, { backgroundColor: persona.bg, borderColor: persona.color }, activePersona?.id === persona.id && styles.personaCardActive]}
            onPress={() => activatePersona(persona)}
            activeOpacity={0.85}>
            <Text style={styles.personaEmoji}>{persona.emoji}</Text>
            <Text style={[styles.personaLabel, { color: persona.color }]}>{persona.label}</Text>
            <Text style={styles.personaDesc}>{persona.desc}</Text>
            {activePersona?.id === persona.id && (
              <View style={[styles.activeBadge, { backgroundColor: persona.color }]}>
                <Text style={styles.activeBadgeText}>Active</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Custom persona */}
      <TouchableOpacity style={styles.customBtn} onPress={() => setShowCustom(!showCustom)}>
        <Text style={styles.customBtnText}>✨ Create Custom Persona</Text>
      </TouchableOpacity>

      {showCustom && (
        <View style={styles.customCard}>
          <Text style={styles.customLabel}>Custom Persona Name:</Text>
          <TextInput
            style={styles.customInput}
            placeholder="e.g. The Philosopher, Night Owl..."
            placeholderTextColor="#999"
            value={customName}
            onChangeText={setCustomName}
            maxLength={30}
          />
          <TouchableOpacity
            style={[styles.customActivateBtn, !customName.trim() && { opacity: 0.5 }]}
            onPress={() => customName.trim() && activatePersona({ id: 'custom', emoji: '✨', label: customName, color: '#FF4458', bg: '#FFF0F0' }, customName)}
            disabled={!customName.trim()}>
            <Text style={styles.customActivateBtnText}>✨ Activate Custom</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Others currently in persona */}
      {others.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>People in Persona Mode</Text>
          {others.map(other => {
            const persona = getPersonaForOther(other);
            return (
              <View key={other.id} style={[styles.otherCard, { borderColor: persona.color + '44' }]}>
                <Text style={styles.otherEmoji}>{persona.emoji || '✨'}</Text>
                <View style={styles.otherInfo}>
                  <Text style={styles.otherName}>{other.displayName}</Text>
                  <Text style={[styles.otherPersona, { color: persona.color }]}>{persona.label}</Text>
                </View>
                <View style={[styles.otherBadge, { backgroundColor: persona.color + '22' }]}>
                  <Text style={[styles.otherBadgeText, { color: persona.color }]}>Live</Text>
                </View>
              </View>
            );
          })}
        </>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#fff', padding: 20, paddingTop: 56, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  title: { fontSize: 24, fontWeight: '800', color: '#111', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#666', lineHeight: 22 },
  activeCard: { margin: 16, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2 },
  activeEmoji: { fontSize: 36 },
  activeInfo: { flex: 1 },
  activeLabel: { fontSize: 12, color: '#888', fontWeight: '600' },
  activeName: { fontSize: 18, fontWeight: '800' },
  activeTimer: { fontSize: 12, color: '#888', marginTop: 2 },
  deactivateBtn: { backgroundColor: '#f5f5f5', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 14 },
  deactivateBtnText: { fontSize: 13, color: '#666', fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', paddingHorizontal: 16, marginTop: 16, marginBottom: 12 },
  personaGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 8 },
  personaCard: { width: '47%', borderRadius: 16, padding: 16, borderWidth: 1.5, position: 'relative' },
  personaCardActive: { borderWidth: 2.5 },
  personaEmoji: { fontSize: 28, marginBottom: 8 },
  personaLabel: { fontSize: 14, fontWeight: '800', marginBottom: 4 },
  personaDesc: { fontSize: 12, color: '#666', lineHeight: 18 },
  activeBadge: { position: 'absolute', top: 8, right: 8, borderRadius: 8, paddingVertical: 2, paddingHorizontal: 8 },
  activeBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  customBtn: { margin: 16, backgroundColor: '#fff', borderRadius: 16, paddingVertical: 16, alignItems: 'center', borderWidth: 1.5, borderColor: '#FF4458', borderStyle: 'dashed' },
  customBtnText: { fontSize: 15, color: '#FF4458', fontWeight: '700' },
  customCard: { marginHorizontal: 16, backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#f0f0f0' },
  customLabel: { fontSize: 13, fontWeight: '700', color: '#333', marginBottom: 10 },
  customInput: { borderWidth: 1, borderColor: '#eee', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#333', backgroundColor: '#f9f9f9', marginBottom: 12 },
  customActivateBtn: { backgroundColor: '#FF4458', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  customActivateBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  otherCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 16, marginHorizontal: 16, marginBottom: 10, gap: 12, borderWidth: 1 },
  otherEmoji: { fontSize: 28 },
  otherInfo: { flex: 1 },
  otherName: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 2 },
  otherPersona: { fontSize: 13, fontWeight: '600' },
  otherBadge: { borderRadius: 10, paddingVertical: 4, paddingHorizontal: 10 },
  otherBadgeText: { fontSize: 12, fontWeight: '700' },
});
