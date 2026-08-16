import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";
import { Alert, Button, Text, View } from "react-native";

const API_URL = "https://pivvo-backend.onrender.com";

const wakeUpBackend = async () => {
  try {
    await fetch(`${API_URL}/health`);
  } catch (e) {}
};

export default function PaymentScreen() {

  useEffect(() => {
    wakeUpBackend();
  }, []);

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

      const data = await response.json().catch(() => ({}));

      console.log(data);

      if (!response.ok) {
        throw new Error(data?.details || data?.message || "Payment could not be created");
      }

      if (data?.data?.link) {
        await WebBrowser.openBrowserAsync(data.data.link);
      } else {
        Alert.alert("Payment error", data?.message || "Payment link not found");
      }

    } catch (error) {
      console.log(error);
      if (error.message?.includes('fetch')) {
        Alert.alert(
          "Server Starting Up",
          "Our server is waking up, please wait 30 seconds and try again!"
        );
      } else {
        Alert.alert("Payment error", error.message || "Payment failed. Please try again.");
      }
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