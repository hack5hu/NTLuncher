export interface AppItemProps {
  label: string;
  packageName: string;
  index: number;
  customLabel?: string;
  isRenamed?: boolean;
  isWorkApp?: boolean;
  isSystemApp?: boolean;
  isPrivateApp?: boolean;
  isDualApp?: boolean;
  isHidden?: boolean;
  isNew?: boolean;
}
