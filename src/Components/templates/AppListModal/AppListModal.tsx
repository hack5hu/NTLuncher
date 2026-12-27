import React, {memo, useCallback} from 'react';
import {
  Animated,
  FlatList,
  Modal,
  RefreshControl,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import InputBox from 'atoms/InputBox/InputBox';
import AppListEmptyState from 'molecule/AppListEmptyState/AppListEmptyState';
import AppListItem from 'molecule/AppListItem/AppListItem';
import AppItemActions from 'organism/AppItemActions/AppItemActions';
import {AppItemProps} from '@/Type';
import useAppStore from '@/Store/AppStore';
import {useLocale} from '@/localization';
import {responsiveHeight, useThemeColors} from '@/theme';
import {styles} from './Styles';
import {AppListModalProps} from './Types';
import {useAppListModal} from './useAppListModal';
import {getAppKey} from './useAppQuery';

const AppListModal: React.FC<AppListModalProps> = ({
  onAppSelect,
  closeModal,
  isModalVisible,
  fromSettingsModal = false,
  isSelectingApp = false,
  initialShowHidden = false,
}) => {
  const modal = useAppListModal(
    isModalVisible,
    fromSettingsModal,
    onAppSelect,
    closeModal,
    initialShowHidden,
    isSelectingApp,
  );
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const {t} = useLocale();
  const statusBarOnTop = useAppStore(
    state => state.settingState?.statusBarOnTop !== false,
  );

  const keyExtractor = useCallback(
    (item: AppItemProps) => `${getAppKey(item)}-${item.index}`,
    [],
  );

  const renderAppItem = useCallback(
    ({item}: {item: AppItemProps}) => {
      const appKey = getAppKey(item);
      return (
        <View>
          <View style={modal.dateTimeAlignment}>
            <AppListItem
              onPress={onAppSelect}
              item={item}
              onLongPress={() => modal.selectAppActions(item)}
              index={item.index}
              horizontalAlign={modal.modalHorizontalAlign}
            />
          </View>
          {modal.selectedAppKey === appKey && (
            <AppItemActions
              item={item}
              isRenaming={modal.isRenaming}
              rename={modal.rename}
              setRename={modal.setRename}
              saveRename={modal.handleRename}
              handleRename={modal.renameCallFn}
              handleInfo={modal.handleInfo}
              handleDelete={modal.handleDelete}
              handleToggleHide={modal.handleToggleHide}
              closeActions={modal.closeActions}
            />
          )}
        </View>
      );
    },
    [modal, onAppSelect],
  );

  return (
    <Modal
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      animationType="none"
      onRequestClose={modal.handleClose}
      visible={isModalVisible}>
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={styles.dimOverlay}
          activeOpacity={1}
          onPress={modal.handleClose}
        />
        <Animated.View
          style={[
            styles.modalContainer,
            {
              paddingTop: statusBarOnTop
                ? Math.max(insets.top + responsiveHeight(8), responsiveHeight(20))
                : responsiveHeight(12),
              transform: [{translateY: modal.translateY}],
            },
          ]}>
          {!fromSettingsModal && (
            <View
              collapsable={false}
              style={styles.dragHandle}
              onTouchStart={modal.blurInput}
              {...modal.dragHandlePanResponder.panHandlers}
            />
          )}

          {(isSelectingApp || fromSettingsModal) && (
            <View style={styles.selectAppHeader}>
              <Text
                style={[
                  styles.selectAppTitle,
                  {color: colors.textOnWallpaper},
                ]}>
                {t('selectAnApp')}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t('cancel')}
                style={[
                  styles.selectAppCancelBtn,
                  {backgroundColor: colors.actionPillBg},
                ]}
                onPress={modal.handleClose}>
                <Text
                  style={[
                    styles.selectAppCancelText,
                    {color: colors.textOnWallpaper},
                  ]}>
                  {t('cancel')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={{marginTop: responsiveHeight(12)}}>
            <InputBox
              value={modal.searchQuery}
              onChangeText={modal.setSearchQuery}
              onSubmitEditing={modal.handleSearchSubmit}
              inputRef={modal.inputRef}
              isActive={isModalVisible && !modal.isRenaming}
            />
          </View>

          {modal.showHiddenApps && (
            <TouchableWithoutFeedback onPress={modal.blurInput}>
              <View style={styles.hiddenAppsRow}>
                <TouchableOpacity
                  onPress={() => {
                    modal.blurInput();
                    modal.toggleHiddenView();
                  }}>
                  <Text style={[styles.hiddenAppsText, {color: colors.textMuted}]}>
                    {t('backToAllApps')}
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          )}

          <View
            testID="list-wrapper"
            style={[
              styles.listWrapper,
              modal.keyboardHeight > 0 && {paddingBottom: modal.keyboardHeight},
            ]}
            {...modal.listPanResponder.panHandlers}>
            <FlatList
              ref={modal.scrollRef}
              data={modal.filteredApps}
              extraData={`${modal.selectedAppKey ?? ''}-${modal.isRenaming}-${modal.rename}`}
              keyExtractor={keyExtractor}
              onScroll={modal.handleScroll}
              onScrollToIndexFailed={modal.handleScrollToIndexFailed}
              scrollEventThrottle={16}
              overScrollMode="never"
              bounces={false}
              decelerationRate="normal"
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                styles.listContent,
                {
                  paddingBottom: Math.max(
                    insets.bottom + responsiveHeight(24),
                    responsiveHeight(50),
                  ),
                },
              ]}
              showsVerticalScrollIndicator={false}
              initialNumToRender={16}
              maxToRenderPerBatch={12}
              windowSize={5}
              removeClippedSubviews
              ListEmptyComponent={
                <AppListEmptyState
                  showHiddenApps={modal.showHiddenApps}
                  searchQuery={modal.searchQuery}
                />
              }
              refreshControl={
                !fromSettingsModal ? (
                  <RefreshControl
                    refreshing={false}
                    onRefresh={modal.handleClose}
                    progressViewOffset={-1000}
                    colors={['transparent']}
                    progressBackgroundColor="transparent"
                  />
                ) : undefined
              }
              renderItem={renderAppItem}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

export default memo(AppListModal);
