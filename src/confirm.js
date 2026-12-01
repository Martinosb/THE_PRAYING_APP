import { Alert, Platform } from "react-native";

/**
 * Ask before something that cannot be undone. Resolves true to proceed.
 *
 * @param {object} options
 * @param {string} options.title
 * @param {string} [options.message]
 * @param {string} [options.confirm]
 * @param {boolean} [options.destructive]
 */
export function confirmAction({
  title,
  message = "",
  confirm = "OK",
  destructive = false,
}) {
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
