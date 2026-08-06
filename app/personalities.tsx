import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function Personalities() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Temporary Personalities (stub)</Text>
      <Text style={styles.desc}>Switch modes like soft/savage/flirting — design pending.</Text>
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, padding: 20 }, title: { fontSize: 20, fontWeight: '700' }, desc: { marginTop: 8, color: '#666' } });
