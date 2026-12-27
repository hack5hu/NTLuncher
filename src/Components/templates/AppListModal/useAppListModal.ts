import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  AppState,
  Dimensions,
  FlatList,
  Keyboard,
  Linking,
  Platform,
  TextInput,
} from 'react-native';
import useAppStore from '@/Store/AppStore';
import {AppItemProps} from '@/Type';
import {authenticateHiddenApps} from '@/helper/gestureHelper';
import {resolveHorizontalAlignment} from '@/helper/getAlignmentStyle';
import {useAppActions} from './useAppActions';
import {getAppKey, useAppQuery} from './useAppQuery';
import {useModalGestures} from './useModalGestures';

const {height} = Dimensions.get('window');

export const useAppListModal = (
  isModalVisible: boolean,
  fromSettingsModal: boolean,
  onAppSelect: (item: AppItemProps) => void,
  closeModal: () => void,
  initialShowHidden: boolean = false,
  isSelectingApp: boolean = false,
) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showHiddenApps, setShowHiddenApps] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const translateY = useRef(new Animated.Value(height)).current;
  const {settingState} = useAppStore();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const scrollRef = useRef<FlatList<AppItemProps>>(null);
  const scrollOffsetRef = useRef(0);
  const isClosingRef = useRef(false);
  const isUnlockingHiddenRef = useRef(false);

  const actions = useAppActions();
  const {closeActions, isRenaming, selectedAppKey} = actions;
  const isRenamingRef = useRef(isRenaming);
  isRenamingRef.current = isRenaming;
  const {filteredApps, fetchInstalledApps} = useAppQuery(
    searchQuery,
    showHiddenApps,
  );

  useEffect(() => {
    if (!isModalVisible) return;
    isClosingRef.current = false;
    if (initialShowHidden && !fromSettingsModal) {
      setShowHiddenApps(true);
    }
    const hasCachedApps = (useAppStore.getState().apps || []).length > 0;
    if (!hasCachedApps) {
      fetchInstalledApps();
    }
    translateY.setValue(height);
    Animated.spring(translateY, {
      toValue: 0,
      damping: 26,
      stiffness: 380,
      mass: 0.7,
      useNativeDriver: true,
    }).start();
  }, [
    isModalVisible,
    initialShowHidden,
    fromSettingsModal,
    translateY,
    fetchInstalledApps,
  ]);

  useEffect(() => {
    if (isModalVisible && settingState.autoShowKeyboard) {
      const timer = setTimeout(() => {
        if (!isRenamingRef.current) {
          inputRef.current?.focus();
        }
      }, 400);
      return () => clearTimeout(timer);
    }
    if (!isModalVisible) {
      Keyboard.dismiss();
      setSearchQuery('');
      closeActions();
      setShowHiddenApps(false);
      setKeyboardHeight(0);
    }
  }, [isModalVisible, settingState.autoShowKeyboard, closeActions]);

  useEffect(() => {
    if (!isModalVisible || !settingState.autoShowKeyboard) return;
    let focusTimer: ReturnType<typeof setTimeout> | null = null;
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active' && !isRenamingRef.current) {
        if (focusTimer) clearTimeout(focusTimer);
        focusTimer = setTimeout(() => {
          if (!isRenamingRef.current) {
            inputRef.current?.focus();
          }
        }, 250);
      }
    });
    return () => {
      if (focusTimer) clearTimeout(focusTimer);
      sub.remove();
    };
  }, [isModalVisible, settingState.autoShowKeyboard]);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, e => {
      setKeyboardHeight(e.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const scrollToRenamingItem = useCallback(() => {
    if (!isRenaming || !selectedAppKey) return;
    const index = filteredApps.findIndex(
      app => getAppKey(app) === selectedAppKey,
    );
    if (index >= 0) {
      scrollRef.current?.scrollToIndex({
        index,
        animated: true,
        viewPosition: 0.5,
      });
    }
  }, [filteredApps, isRenaming, selectedAppKey]);

  useEffect(() => {
    if (!isModalVisible || !isRenaming || !selectedAppKey) return;
    const timer = setTimeout(scrollToRenamingItem, 100);
    const sub = Keyboard.addListener('keyboardDidShow', scrollToRenamingItem);
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [isModalVisible, isRenaming, selectedAppKey, scrollToRenamingItem]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    const isComposingCjk = /[\u1100-\u11FF\u3100-\u318F]/.test(searchQuery);
    if (
      settingState.autoLaunchSearch &&
      !searchQuery.startsWith(' ') &&
      !trimmed.startsWith('!') &&
      !isComposingCjk &&
      trimmed.length >= 2 &&
      filteredApps.length === 1 &&
      isModalVisible &&
      !fromSettingsModal &&
      !isSelectingApp &&
      !actions.selectedAppKey &&
      !actions.isRenaming &&
      !showHiddenApps
    ) {
      const targetApp = filteredApps[0];
      const timer = setTimeout(() => {
        onAppSelect(targetApp);
        closeModal();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [
    filteredApps,
    searchQuery,
    settingState.autoLaunchSearch,
    isModalVisible,
    fromSettingsModal,
    isSelectingApp,
    actions.selectedAppKey,
    actions.isRenaming,
    showHiddenApps,
    onAppSelect,
    closeModal,
  ]);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    Keyboard.dismiss();
    Animated.timing(translateY, {
      toValue: height,
      duration: 180,
      useNativeDriver: true,
    }).start(() => closeModal());
  }, [closeModal, translateY]);

  const toggleHiddenView = useCallback(() => {
    actions.closeActions();
    setShowHiddenApps(prev => !prev);
  }, [actions]);

  const unlockHiddenApps = useCallback(async () => {
    if (isUnlockingHiddenRef.current || showHiddenApps || fromSettingsModal) {
      return;
    }
    isUnlockingHiddenRef.current = true;
    try {
      const verified = await authenticateHiddenApps();
      if (verified) {
        actions.closeActions();
        setShowHiddenApps(true);
      }
    } finally {
      isUnlockingHiddenRef.current = false;
    }
  }, [actions, fromSettingsModal, showHiddenApps]);

  const blurInput = useCallback(() => {
    inputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  const handleSearchSubmit = useCallback(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('!')) {
      const bangQuery = trimmed.slice(1).trim() || trimmed;
      Linking.openURL(`https://duck.co/?q=${encodeURIComponent(bangQuery)}`).catch(() => {});
      handleClose();
      return;
    }
    if (filteredApps.length > 0 && !fromSettingsModal) {
      onAppSelect(filteredApps[0]);
      handleClose();
      return;
    }
    if (filteredApps.length === 0) {
      Linking.openURL(
        `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`,
      ).catch(() => {});
      handleClose();
    }
  }, [searchQuery, filteredApps, fromSettingsModal, onAppSelect, handleClose]);

  const {dragHandlePanResponder, listPanResponder} = useModalGestures({
    fromSettingsModal,
    showHiddenApps,
    translateY,
    scrollOffsetRef,
    handleClose,
    unlockHiddenApps,
  });

  const handleScroll = useCallback(
    (event: {nativeEvent: {contentOffset: {y: number}}}) => {
      scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
    },
    [],
  );

  const handleScrollToIndexFailed = useCallback(
    (info: {index: number; averageItemLength: number}) => {
      scrollRef.current?.scrollToOffset({
        offset: info.averageItemLength * info.index,
        animated: true,
      });
    },
    [],
  );

  const modalHorizontalAlign = String(
    settingState.modalAlignmentHorizontal ?? 'Left',
  );

  const dateTimeAlignment = useMemo(
    () => ({
      alignItems: resolveHorizontalAlignment(modalHorizontalAlign).alignItems,
    }),
    [modalHorizontalAlign],
  );

  return {
    ...actions,
    searchQuery,
    setSearchQuery,
    showHiddenApps,
    setShowHiddenApps,
    keyboardHeight,
    toggleHiddenView,
    unlockHiddenApps,
    translateY,
    filteredApps,
    inputRef,
    scrollRef,
    dateTimeAlignment,
    modalHorizontalAlign,
    handleScroll,
    handleScrollToIndexFailed,
    dragHandlePanResponder,
    listPanResponder,
    handleClose,
    handleSearchSubmit,
    blurInput,
  };
};
