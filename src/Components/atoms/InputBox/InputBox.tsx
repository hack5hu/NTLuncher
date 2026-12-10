import React, {memo, useEffect, useRef} from 'react';
import {
  Animated,
  StyleProp,
  Text,
  TextInput,
  TextStyle,
  TouchableOpacity,
  View,
} from 'react-native';
import {useLocale} from '@/localization';
import {useThemeColors} from '@/theme';
import {styles} from './styles';

interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmitEditing?: () => void;
  inputRef?: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
  placeholder?: string;
  customStyle?: StyleProp<TextStyle>;
  isActive?: boolean;
}

const InputBox: React.FC<SearchInputProps> = ({
  value,
  onChangeText,
  onSubmitEditing,
  inputRef,
  placeholder,
  customStyle,
  isActive = true,
}) => {
  const fallbackRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const resolvedRef = inputRef ?? fallbackRef;
  const cursorOpacity = useRef(new Animated.Value(1)).current;
  const colors = useThemeColors();
  const {t} = useLocale();
  const isEmpty = value.length === 0;

  useEffect(() => {
    if (!isActive) {
      cursorOpacity.setValue(0);
      return;
    }
    cursorOpacity.setValue(1);
    const blink = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorOpacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(cursorOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    );
    blink.start();
    return () => blink.stop();
  }, [isActive, cursorOpacity]);

  return (
    <View style={styles.container}>
      <View style={styles.wrapper}>
        <Text style={[styles.promptText, {color: colors.terminalPrompt}]}>
          {'~ $'}
        </Text>
        <View style={styles.inputContainer}>
          <TextInput
            ref={resolvedRef}
            style={[styles.inputStyle, {color: colors.textPrimary}, customStyle]}
            accessibilityLabel={placeholder ?? t('searchAppsPlaceholder')}
            placeholder={placeholder}
            placeholderTextColor={colors.inputPlaceholder}
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={onSubmitEditing}
            caretHidden={true}
            autoFocus={false}
            returnKeyType="search"
          />
          <View pointerEvents="none" style={styles.cursorOverlay}>
            <Text style={styles.measureText} numberOfLines={1}>
              {value}
            </Text>
            <Animated.View
              style={[
                styles.cursorBlock,
                {
                  backgroundColor: colors.textOnWallpaper,
                  opacity: cursorOpacity,
                },
              ]}
            />
          </View>
        </View>
        {!isEmpty && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('clearSearchLabel')}
            style={styles.clearButton}
            onPress={() => onChangeText('')}>
            <Text style={[styles.clearText, {color: colors.inputPlaceholder}]}>
              ✕
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default memo(InputBox);
