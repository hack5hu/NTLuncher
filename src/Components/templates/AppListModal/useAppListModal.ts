import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Keyboard,
  TextInput,
} from 'react-native';
import useAppStore from '@/Store/AppStore';
import {AppItemProps} from '@/Type';
import {authenticateHiddenApps} from '@/helper/gestureHelper';
import {resolveHorizontalAlignment} from '@/helper/getAlignmentStyle';
import {useAppActions} from './useAppActions';
import {useAppQuery} from './useAppQuery';
import {useModalGestures} from './useModalGestures';

const {height} = Dimensions.get('window');

export const useAppListModal = (
  isModalVisible: boolean,
  fromSettingsModal: boolean,
  onAppSelect: (item: AppItemProps) => void,
  closeModal: () => void,
  initialShowHidden: boolean = false,
) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showHiddenApps, setShowHiddenApps] = useState(false);
  const translateY = useRef(new Animated.Value(height)).current;
  const {settingState} = useAppStore();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const scrollRef = useRef<FlatList<AppItemProps>>(null);
  const scrollOffsetRef = useRef(0);
  const isClosingRef = useRef(false);
  const isUnlockingHiddenRef = useRef(false);

  const actions = useAppActions();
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
    if (isModalVisible && settingState.autoShowKeyboard && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 400);
    }
    if (!isModalVisible) {
      setSearchQuery('');
      actions.closeActions();
      setShowHiddenApps(false);
    }
  }, [isModalVisible, settingState.autoShowKeyboard, actions]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (
      settingState.autoLaunchSearch &&
      trimmed.length >= 2 &&
      filteredApps.length === 1 &&
      isModalVisible &&
      !fromSettingsModal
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
    toggleHiddenView,
    unlockHiddenApps,
    translateY,
    filteredApps,
    inputRef,
    scrollRef,
    dateTimeAlignment,
    modalHorizontalAlign,
    handleScroll,
    dragHandlePanResponder,
    listPanResponder,
    handleClose,
    blurInput,
  };
};
