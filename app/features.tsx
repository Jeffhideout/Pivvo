import { useRouter } from 'expo-router';
import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

const FEATURES = [
  { id: 'mood', title: 'Mood-Based Discovery' },
  { id: 'mystery', title: 'Controlled Mystery' },
  { id: 'presence', title: 'Presence Without Pressure' },
  { id: 'energy', title: 'Energy Matching' },
  { id: 'dynamic', title: 'Dynamic Profiles' },
  { id: 'realness', title: 'Realness Detection' },
  { id: 'voice', title: 'Emotional Voice Notes' },
  { id: 'personalities', title: 'Temporary Personalities' },
  { id: 'tonight', title: 'Tonight Mode' },
  { id: 'chemistry', title: 'Chemistry Before Appearance' },
  { id: 'rpg', title: 'Social RPG System' },
  { id: 'inner', title: 'Inner Circle System' },
  { id: 'aiwing', title: 'AI Wingman' },
  { id: 'viberooms', title: 'Vibe Rooms' },
];

export default function Features() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pivvo Features</Text>
      <FlatList
        data={FEATURES}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <Pressable
            style={styles.item}
            onPress={() => router.push(`/${item.id}` as any)}>
            <Text style={styles.itemText}>{item.title}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 26, fontWeight: '700', marginBottom: 16 },
  item: { padding: 14, borderRadius: 10, backgroundColor: '#f6f7fb', marginBottom: 10 },
  itemText: { fontSize: 16, fontWeight: '600' },
});
