import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function Dynamic() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Dynamic Profiles (stub)</Text>
      <Text style={styles.desc}>Profiles that evolve with mood and activity — design pending.</Text>
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, padding: 20 }, title: { fontSize: 20, fontWeight: '700' }, desc: { marginTop: 8, color: '#666' } });
