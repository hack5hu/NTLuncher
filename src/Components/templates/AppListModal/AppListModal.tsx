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
  initialShowHidden = false,
}) => {
  const modal = useAppListModal(
    isModalVisible,
    fromSettingsModal,
    onAppSelect,
    closeModal,
    initialShowHidden,
  );
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const {t} = useLocale();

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
            {paddingTop: insets.top, transform: [{translateY: modal.translateY}]},
          ]}>
          {!fromSettingsModal && (
            <View
              collapsable={false}
              style={styles.dragHandle}
              onTouchStart={modal.blurInput}
              {...modal.dragHandlePanResponder.panHandlers}
            />
          )}

          <InputBox
            value={modal.searchQuery}
            onChangeText={modal.setSearchQuery}
            inputRef={modal.inputRef}
          />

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
            style={styles.listWrapper}
            {...modal.listPanResponder.panHandlers}>
            <FlatList
              ref={modal.scrollRef}
              data={modal.filteredApps}
              keyExtractor={item => `${getAppKey(item)}-${item.index}`}
              onScroll={modal.handleScroll}
              scrollEventThrottle={16}
              overScrollMode="never"
              bounces={false}
              decelerationRate="normal"
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="never"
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
