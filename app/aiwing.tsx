import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function AIWing() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>AI Wingman (stub)</Text>
      <Text style={styles.desc}>AI assistance for flirting and conversation — design pending.</Text>
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, padding: 20 }, title: { fontSize: 20, fontWeight: '700' }, desc: { marginTop: 8, color: '#666' } });
