import React, {memo} from 'react';
import {TextInput, View} from 'react-native';
import AppDetailsIcon from 'atoms/AppDetailsIcon/AppDetailsIcon';
import images from '@/Assets/Assets';
import {useLocale} from '@/localization';
import {useThemeColors} from '@/theme';
import {AppItemProps} from '@/Type';
import {styles} from './styles';

interface RenameRowProps {
  item: AppItemProps;
  rename: string;
  setRename: (name: string) => void;
  handleRename: (item: AppItemProps) => void;
  closeActions: () => void;
}

const RenameRow: React.FC<RenameRowProps> = ({
  item,
  rename,
  setRename,
  handleRename,
  closeActions,
}) => {
  const colors = useThemeColors();
  const {t} = useLocale();

  return (
    <View style={[styles.container, {backgroundColor: colors.floatingCard}]}>
      <TextInput
        value={rename}
        onChangeText={name => {
          const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
          setRename(capitalized);
        }}
        style={[
          styles.input,
          {backgroundColor: colors.inputSubtleBg, color: colors.textPrimary},
        ]}
        placeholder={t('renamePlaceholder')}
        placeholderTextColor={colors.inputPlaceholder}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => handleRename(item)}
      />
      <View style={styles.buttonsRow}>
        <AppDetailsIcon
          image={images.edit}
          label={t('done')}
          onPress={() => handleRename(item)}
          item={item}
          tintColor={colors.textPrimary}
        />
        <AppDetailsIcon
          image={images.close}
          label={t('cancel')}
          onPress={closeActions}
          item={item}
          tintColor={colors.textPrimary}
        />
      </View>
    </View>
  );
};

export default memo(RenameRow);
