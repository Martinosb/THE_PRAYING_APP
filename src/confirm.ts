import { Alert, Platform } from "react-native";

export type confirmActionOptions = {
  title: string;
  message?: string;
  confirm?: string;
  destructive?: boolean;
};

/**
 * Ask before something that cannot be undone. Resolves true to proceed.
 */
export function confirmAction({
  title,
  message = "",
  confirm = "OK",
  destructive = false,
}: confirmActionOptions) {
  if (Platform.OS === "web")
    return Promise.resolve(
      typeof window !== "undefined"
        ? window.confirm(message ? `${title}\n\n${message}` : title)
        : false,
    );
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        {
          text: confirm,
          style: destructive ? "destructive" : "default",
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
