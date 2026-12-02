import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Animated, Dimensions, Keyboard, NativeModules} from 'react-native';
import {resolveHorizontalAlignment} from '../../../helper/getAlignmentStyle';
import useAppStore from '../../../Store/AppStore';
import {AppItemProps} from '../../../Type';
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
  const [showHiddenApps, setShowHiddenApps] = useState<boolean>(false);
  const translateY = useRef(new Animated.Value(height)).current;
  const {settingState} = useAppStore();
  const inputRef = useRef<any>(null);
  const scrollRef = useRef<any>(null);
  const scrollOffsetRef = useRef(0);
  const isClosingRef = useRef(false);
  const lastFetchTimeRef = useRef<number>(0);
  const isUnlockingHiddenRef = useRef(false);

  const actions = useAppActions();
  const {closeActions} = actions;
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
    const now = Date.now();
    const hasCachedApps = (useAppStore.getState().apps || []).length > 0;
    if (!hasCachedApps || now - lastFetchTimeRef.current > 30000) {
      lastFetchTimeRef.current = now;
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
  }, [isModalVisible, initialShowHidden, fromSettingsModal, translateY, fetchInstalledApps]);

  useEffect(() => {
    if (isModalVisible && settingState.autoShowKeyboard && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 400);
    }
    if (!isModalVisible) {
      setSearchQuery('');
      closeActions();
      setShowHiddenApps(false);
    }
  }, [isModalVisible, settingState.autoShowKeyboard, closeActions]);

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
    }).start(() => {
      closeModal();
    });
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
      const authFn = NativeModules.AppList?.authenticateUser;
      const verified = authFn
        ? await authFn('Hidden Apps', 'Unlock to view hidden apps')
        : true;
      if (verified) {
        actions.closeActions();
        setShowHiddenApps(true);
      }
    } catch {
      // Ignore canceled authentication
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
    () => ({alignItems: resolveHorizontalAlignment(modalHorizontalAlign).alignItems}),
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
