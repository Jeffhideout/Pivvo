import React from 'react';
import { Alert, Button, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

const ROOMS = [
  { id: 'study', title: 'Study & Focus', desc: 'Quietly be together while studying or working.' },
  { id: 'music', title: 'Listen Together', desc: 'Share a vibe and listen to music silently.' },
  { id: 'midnight', title: 'Midnight Energy', desc: 'Late-night honest conversations and vibes.' },
  { id: 'deep', title: 'Deep Thoughts', desc: 'Space for reflective, meaningful presence.' },
  { id: 'heartbreak', title: 'Heartbreak Room', desc: 'A gentle space to process feelings together.' },
];

export default function VibeRooms() {
  const enterRoom = (room: { id: string; title: string }) => {
    // Non-invasive placeholder — alert for now to avoid changing app state
    Alert.alert('Enter Room', `Entering: ${room.title}`);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Vibe Rooms</Text>

      <FlatList
        data={ROOMS}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => enterRoom(item)}>
            <View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc}>{item.desc}</Text>
            </View>
            <Button title="Enter" onPress={() => enterRoom(item)} />
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 16 },
  card: {
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#f7f7f8',
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  cardDesc: { fontSize: 13, color: '#666', marginTop: 6 },
});
