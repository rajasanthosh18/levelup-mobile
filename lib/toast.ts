import { Alert } from 'react-native';

export function showSuccessToast(message: string) {
  Alert.alert('Success', message);
}

export function showErrorToast(message: string) {
  Alert.alert('Something went wrong', message);
}

