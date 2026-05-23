import { useEffect } from 'react';
import { Alert, View } from 'react-native';

export default function ZegoCall({ onHangUp, type }: any) {
  useEffect(() => {
    Alert.alert(
      type === 'video' ? '📹 Video Call' : '📞 Voice Call',
      'Calls are available on the Pivvo mobile app!'
    );
    onHangUp?.();
  }, []);

  return <View />;
}