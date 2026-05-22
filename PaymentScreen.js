import * as WebBrowser from "expo-web-browser";
import { Alert, Button, Text, View } from "react-native";

const API_URL = "https://better-horses-warn.loca.lt";

export default function PaymentScreen() {

  const handlePayment = async () => {
    try {

      const response = await fetch(
        `${API_URL}/api/payments/create-payment`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: 100,
            email: "test@gmail.com",
          }),
        }
      );

      const data = await response.json();

      console.log(data);

      if (data?.data?.link) {
        await WebBrowser.openBrowserAsync(data.data.link);
      } else {
        Alert.alert("Error", "Payment link not found");
      }

    } catch (error) {
      console.log(error);
      Alert.alert("Error", "Failed to fetch");
    }
  };

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Text
        style={{
          fontSize: 24,
          marginBottom: 20,
        }}
      >
        Flutterwave Payment
      </Text>

      <Button title="Pay Now" onPress={handlePayment} />
    </View>
  );
}