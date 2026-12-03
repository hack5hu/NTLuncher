import React, {memo} from 'react';
import {Linking, Text, TouchableOpacity, View} from 'react-native';
import {useLocale} from '@/localization';
import {useThemeColors} from '@/theme';
import {styles} from 'templates/AppListModal/Styles';

export interface AppListEmptyStateProps {
  showHiddenApps: boolean;
  searchQuery: string;
}

const AppListEmptyState: React.FC<AppListEmptyStateProps> = ({
  showHiddenApps,
  searchQuery,
}) => {
  const colors = useThemeColors();
  const {t} = useLocale();
  const trimmed = searchQuery.trim();

  const openWebSearch = () => {
    if (!trimmed) return;
    Linking.openURL(
      `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`,
    ).catch(err => console.error('Web search error:', err));
  };

  return (
    <View style={styles.emptyState}>
      <Text style={[styles.emptyStateText, {color: colors.textMuted}]}>
        {showHiddenApps ? t('noHiddenApps') : t('noMatchingApps')}
      </Text>
      {!showHiddenApps && trimmed.length > 0 && (
        <TouchableOpacity
          style={[
            styles.webSearchButton,
            {backgroundColor: colors.actionPillBg},
          ]}
          onPress={openWebSearch}>
          <Text style={[styles.webSearchText, {color: colors.textPrimary}]}>
            {t('searchOnWeb', {query: trimmed})}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default memo(AppListEmptyState);
