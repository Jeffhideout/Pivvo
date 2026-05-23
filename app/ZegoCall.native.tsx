import ZegoUIKitPrebuiltCallModule, {
    ONE_ON_ONE_VIDEO_CALL_CONFIG,
    ONE_ON_ONE_VOICE_CALL_CONFIG,
} from '@zegocloud/zego-uikit-prebuilt-call-rn';
import { View } from 'react-native';

export default function ZegoCall({ appID, appSign, userID, userName, callID, onHangUp, type }: any) {
  const ZegoComp = ZegoUIKitPrebuiltCallModule as any;
  const callConfig = type === 'video'
    ? { ...ONE_ON_ONE_VIDEO_CALL_CONFIG, onHangUp }
    : { ...ONE_ON_ONE_VOICE_CALL_CONFIG, onHangUp };

  return (
    <View style={{ flex: 1 }}>
      <ZegoComp
        appID={appID}
        appSign={appSign}
        userID={userID}
        userName={userName}
        callID={callID}
        config={callConfig}
      />
    </View>
  );
}