import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function Inner() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Inner Circle System (stub)</Text>
      <Text style={styles.desc}>Focus on smaller meaningful circles — design pending.</Text>
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, padding: 20 }, title: { fontSize: 20, fontWeight: '700' }, desc: { marginTop: 8, color: '#666' } });
