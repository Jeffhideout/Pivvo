import { Audio } from 'expo-av';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';
import { uploadToCloudinary } from '../imageUpload';

const MOOD_TAGS = ['😊 Happy', '😢 Sad', '🔥 Hyped', '😌 Chill', '😤 Venting', '💭 Reflective'];

export default function Voice() {
  const user = auth.currentUser;
  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedMood, setSelectedMood] = useState('😊 Happy');
  const [notes, setNotes] = useState<any[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const durationRef = useRef<any>(null);

  useEffect(() => {
    requestPermission();
    fetchNotes();
    return () => { stopEverything(); };
  }, []);

  const requestPermission = async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      setPermissionGranted(granted);
      if (granted) {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
        });
      }
    } catch (e) { console.error('permission error', e); }
  };

  const stopEverything = async () => {
    try {
      if (recordingRef.current) { await recordingRef.current.stopAndUnloadAsync(); recordingRef.current = null; }
      if (soundRef.current) { await soundRef.current.unloadAsync(); soundRef.current = null; }
    } catch {}
    if (durationRef.current) clearInterval(durationRef.current);
  };

  const fetchNotes = async () => {
    try {
      const snap = await getDocs(query(collection(firestore, 'voiceNotes'), orderBy('timestamp', 'desc'), limit(20)));
      setNotes(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error('fetchNotes:', e); }
    finally { setLoadingNotes(false); }
  };

  const startRecording = async () => {
    if (!permissionGranted) {
      Alert.alert('Permission Required', 'Microphone access is needed to record voice notes.');
      return;
    }
    try {
      await stopEverything();
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync({
        android: { extension: '.m4a', outputFormat: 2, audioEncoder: 3, sampleRate: 44100, numberOfChannels: 2, bitRate: 128000 },
        ios: { extension: '.m4a', audioQuality: 0x60, sampleRate: 44100, numberOfChannels: 2, bitRate: 128000, linearPCMBitDepth: 16, linearPCMIsBigEndian: false, linearPCMIsFloat: false },
        web: { mimeType: 'audio/webm', bitsPerSecond: 128000 },
      });
      await recording.startAsync();
      recordingRef.current = recording;
      setIsRecording(true);
      setRecordedUri(null);
      setRecordingDuration(0);
      durationRef.current = setInterval(() => setRecordingDuration(d => d + 1), 1000);
    } catch (e) {
      console.error('startRecording:', e);
      Alert.alert('Error', 'Could not start recording. Please try again.');
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    if (durationRef.current) clearInterval(durationRef.current);
    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      setIsRecording(false);
      setRecordedUri(uri);
    } catch (e) { console.error('stopRecording:', e); }
  };

  const playRecording = async (uri: string) => {
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
        setIsPlaying(false);
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: true });
      soundRef.current = sound;
      setIsPlaying(true);
      sound.setOnPlaybackStatusUpdate((status: any) => {
        if (status.didJustFinish) { setIsPlaying(false); soundRef.current = null; }
      });
    } catch (e) {
      console.error('playRecording:', e);
      Alert.alert('Error', 'Could not play recording.');
    }
  };

  const publishNote = async () => {
    if (!recordedUri || !user) return;
    setUploading(true);
    try {
      const url = await uploadToCloudinary(recordedUri, 'video');
      await addDoc(collection(firestore, 'voiceNotes'), {
        userId: user.uid,
        displayName: user.displayName || 'Anon',
        avatar: user.displayName?.[0]?.toUpperCase() || 'A',
        audioUrl: url,
        mood: selectedMood,
        duration: recordingDuration,
        timestamp: serverTimestamp(),
      });
      setRecordedUri(null);
      setRecordingDuration(0);
      Alert.alert('🎙️ Published!', 'Your voice note is live!');
      fetchNotes();
    } catch (e) {
      console.error('publishNote:', e);
      Alert.alert('Error', 'Could not publish voice note. Please try again.');
    } finally { setUploading(false); }
  };

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🎙️ Voice Notes</Text>
        <Text style={styles.subtitle}>Share emotive audio snaps with the Pivvo community.</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Recorder */}
        <View style={styles.recorderCard}>
          <Text style={styles.sectionLabel}>Your mood:</Text>
          <View style={styles.moodRow}>
            {MOOD_TAGS.map(mood => (
              <TouchableOpacity
                key={mood}
                style={[styles.moodChip, selectedMood === mood && styles.moodChipActive]}
                onPress={() => setSelectedMood(mood)}>
                <Text style={[styles.moodChipText, selectedMood === mood && styles.moodChipTextActive]}>{mood}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.recordBtn, isRecording && styles.recordBtnActive]}
            onPress={isRecording ? stopRecording : startRecording}>
            <Text style={styles.recordBtnEmoji}>{isRecording ? '⏹️' : '🎙️'}</Text>
            <Text style={styles.recordBtnText}>
              {isRecording ? `Stop · ${formatDuration(recordingDuration)}` : 'Tap to Record'}
            </Text>
          </TouchableOpacity>

          {recordedUri && (
            <View style={styles.previewRow}>
              <TouchableOpacity style={styles.playBtn} onPress={() => playRecording(recordedUri)}>
                <Text style={styles.playBtnText}>{isPlaying ? '⏸️ Pause' : '▶️ Preview'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.publishBtn, uploading && { opacity: 0.6 }]}
                onPress={publishNote}
                disabled={uploading}>
                {uploading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.publishBtnText}>🚀 Publish</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={styles.discardBtn} onPress={() => setRecordedUri(null)}>
                <Text style={styles.discardBtnText}>🗑️</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <Text style={styles.feedLabel}>Community Voice Notes</Text>
        {loadingNotes ? (
          <ActivityIndicator color="#F43F5E" size="large" style={{ marginTop: 20 }} />
        ) : notes.length === 0 ? (
          <Text style={styles.emptyText}>No voice notes yet. Be the first to share!</Text>
        ) : (
          notes.map(item => (
            <View key={item.id} style={styles.noteCard}>
              <View style={styles.noteAvatar}>
                <Text style={styles.noteAvatarText}>{item.avatar}</Text>
              </View>
              <View style={styles.noteInfo}>
                <Text style={styles.noteName}>{item.displayName}</Text>
                <Text style={styles.noteMood}>{item.mood}</Text>
                {item.duration && <Text style={styles.noteDuration}>⏱ {formatDuration(item.duration)}</Text>}
              </View>
              <TouchableOpacity
                style={styles.notePlayBtn}
                onPress={() => item.audioUrl && playRecording(item.audioUrl)}>
                <Text style={styles.notePlayBtnText}>▶️</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#fff', padding: 20, paddingTop: 56, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  title: { fontSize: 24, fontWeight: '800', color: '#111', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#666', lineHeight: 22 },
  recorderCard: { backgroundColor: '#fff', margin: 16, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#f0f0f0' },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#333', marginBottom: 10 },
  moodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  moodChip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#f5f5f5', borderWidth: 1, borderColor: '#eee' },
  moodChipActive: { backgroundColor: '#F43F5E', borderColor: '#F43F5E' },
  moodChipText: { fontSize: 12, color: '#555', fontWeight: '600' },
  moodChipTextActive: { color: '#fff' },
  recordBtn: { backgroundColor: '#F43F5E', borderRadius: 16, paddingVertical: 18, alignItems: 'center', marginBottom: 16 },
  recordBtnActive: { backgroundColor: '#D61A4A' },
  recordBtnEmoji: { fontSize: 32, marginBottom: 8 },
  recordBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  previewRow: { flexDirection: 'row', gap: 8 },
  playBtn: { flex: 1, backgroundColor: '#f5f5f5', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  playBtnText: { fontWeight: '700', color: '#333', fontSize: 13 },
  publishBtn: { flex: 1, backgroundColor: '#F43F5E', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  publishBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  discardBtn: { width: 48, backgroundColor: '#f5f5f5', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  discardBtnText: { fontSize: 20 },
  feedLabel: { fontSize: 16, fontWeight: '700', color: '#333', paddingHorizontal: 16, marginTop: 8, marginBottom: 12 },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 40, fontSize: 15 },
  noteCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginHorizontal: 16, marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#f0f0f0' },
  noteAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F43F5E', alignItems: 'center', justifyContent: 'center' },
  noteAvatarText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  noteInfo: { flex: 1 },
  noteName: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 4 },
  noteMood: { fontSize: 13, color: '#F43F5E', fontWeight: '600', marginBottom: 2 },
  noteDuration: { fontSize: 12, color: '#888' },
  notePlayBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF0F2', alignItems: 'center', justifyContent: 'center' },
  notePlayBtnText: { fontSize: 20 },
});
