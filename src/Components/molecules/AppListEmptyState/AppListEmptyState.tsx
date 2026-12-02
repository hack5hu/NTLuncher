import React, {memo} from 'react';
import {Linking, Text, TouchableOpacity, View} from 'react-native';
import {useThemeColors} from '../../../theme';
import {styles} from '../../templates/AppListModal/Styles';

interface AppListEmptyStateProps {
  showHiddenApps: boolean;
  searchQuery: string;
}

const AppListEmptyState: React.FC<AppListEmptyStateProps> = ({
  showHiddenApps,
  searchQuery,
}) => {
  const colors = useThemeColors();
  const trimmedQuery = searchQuery.trim();

  const openWebSearch = () => {
    if (!trimmedQuery) return;
    Linking.openURL(
      `https://www.google.com/search?q=${encodeURIComponent(trimmedQuery)}`,
    ).catch(err => console.warn('Web search error:', err));
  };

  return (
    <View style={styles.emptyState}>
      <Text style={[styles.emptyStateText, {color: colors.textMuted}]}>
        {showHiddenApps ? 'No hidden apps' : 'No matching apps found'}
      </Text>
      {!showHiddenApps && trimmedQuery.length > 0 && (
        <TouchableOpacity
          style={[
            styles.webSearchButton,
            {backgroundColor: colors.actionPillBg},
          ]}
          onPress={openWebSearch}>
          <Text style={[styles.webSearchText, {color: colors.textPrimary}]}>
            Search "{trimmedQuery}" on Web
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default memo(AppListEmptyState);

