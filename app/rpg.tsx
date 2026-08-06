import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function RPG() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Social RPG System (stub)</Text>
      <Text style={styles.desc}>Level up social skills and confidence — design pending.</Text>
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, padding: 20 }, title: { fontSize: 20, fontWeight: '700' }, desc: { marginTop: 8, color: '#666' } });
