import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  View,
  ViewStyle,
} from 'react-native';
import { ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  maxHeightPercent?: number;
  contentStyle?: ViewStyle;
}

export function BottomSheetModal({
  visible,
  onClose,
  children,
  maxHeightPercent = 0.9,
  contentStyle,
}: BottomSheetModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}>
      <Pressable
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
        }}
        onPress={onClose}
      />
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <KeyboardAvoidingView
          style={{ maxHeight: `${maxHeightPercent * 100}%` }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={insets.top}>
          <Pressable
            style={[
              {
                backgroundColor: '#151718',
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                paddingBottom: insets.bottom,
              },
              contentStyle,
            ]}
            onPress={(e) => e.stopPropagation()}>
            {children}
          </Pressable>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

