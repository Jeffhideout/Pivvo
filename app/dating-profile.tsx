import { useRouter } from 'expo-router';
import { ref, set } from 'firebase/database';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../firebaseConfig';

const INTERESTS = [
  'Music', 'Travel', 'Food', 'Sports', 'Gaming',
  'Movies', 'Reading', 'Fitness', 'Art', 'Fashion',
  'Photography', 'Dancing', 'Cooking', 'Nature', 'Tech'
];

export default function DatingProfile() {
  const [bio, setBio] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [lookingFor, setLookingFor] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const toggleInterest = (interest: string) => {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(selectedInterests.filter(i => i !== interest));
    } else {
      if (selectedInterests.length >= 10) {
        Alert.alert('Maximum', 'You can select up to 10 interests');
        return;
      }
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  const handleSave = async () => {
    if (!bio || !age || !gender || !lookingFor) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (selectedInterests.length < 3) {
      Alert.alert('Error', 'Please select at least 3 interests');
      return;
    }

    setLoading(true);
    try {
      const user = auth.currentUser;
await set(ref(db, 'dating_profiles/' + user!.uid), {
  uid: user!.uid,
  username: user!.displayName,
  bio,
  age: parseInt(age),
  gender,
  lookingFor,
  interests: selectedInterests,
  createdAt: new Date().toISOString(),
});
      Alert.alert('Success', 'Dating profile created!!');
      router.push('/home' as any);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>💘 Dating Profile</Text>
      <Text style={styles.subtitle}>Tell people about yourself</Text>

      <Text style={styles.label}>Bio</Text>
      <TextInput
        style={styles.bioInput}
        placeholder="Write something about yourself..."
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={150}
      />

      <Text style={styles.label}>Age</Text>
      <TextInput
        style={styles.input}
        placeholder="Your age"
        value={age}
        onChangeText={setAge}
        keyboardType="numeric"
        maxLength={2}
      />

      <Text style={styles.label}>I am a</Text>
      <View style={styles.optionRow}>
        {['Man', 'Woman', 'Other'].map(g => (
          <TouchableOpacity
            key={g}
            style={[styles.optionBtn, gender === g && styles.optionActive]}
            onPress={() => setGender(g)}>
            <Text style={[styles.optionText, gender === g && styles.optionTextActive]}>
              {g}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Looking for</Text>
      <View style={styles.optionRow}>
        {['Men', 'Women', 'Everyone'].map(l => (
          <TouchableOpacity
            key={l}
            style={[styles.optionBtn, lookingFor === l && styles.optionActive]}
            onPress={() => setLookingFor(l)}>
            <Text style={[styles.optionText, lookingFor === l && styles.optionTextActive]}>
              {l}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>
        Interests ({selectedInterests.length}/10)
      </Text>
      <View style={styles.interestsGrid}>
        {INTERESTS.map(interest => (
          <TouchableOpacity
            key={interest}
            style={[styles.interestBtn,
              selectedInterests.includes(interest) && styles.interestActive]}
            onPress={() => toggleInterest(interest)}>
            <Text style={[styles.interestText,
              selectedInterests.includes(interest) && styles.interestTextActive]}>
              {interest}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.saveBtn, loading && { opacity: 0.7 }]}
        onPress={handleSave}
        disabled={loading}>
        <Text style={styles.saveBtnText}>
          {loading ? 'Saving...' : 'Save Dating Profile'}
        </Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 32,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    width: '100%',
    height: 52,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  bioInput: {
    width: '100%',
    height: 100,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  optionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  optionBtn: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionActive: {
    backgroundColor: '#FF4458',
    borderColor: '#FF4458',
  },
  optionText: {
    fontSize: 15,
    color: '#666',
    fontWeight: '600',
  },
  optionTextActive: {
    color: '#fff',
  },
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 32,
  },
  interestBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f9f9f9',
  },
  interestActive: {
    backgroundColor: '#FF4458',
    borderColor: '#FF4458',
  },
  interestText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  interestTextActive: {
    color: '#fff',
  },
  saveBtn: {
    width: '100%',
    height: 52,
    backgroundColor: '#FF4458',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});