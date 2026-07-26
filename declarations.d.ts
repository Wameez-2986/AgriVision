declare module '@react-native-picker/picker' {
  import * as React from 'react';
  import { ViewProps, StyleProp, ViewStyle, TextStyle } from 'react-native';

  export interface PickerItemProps<T = any> {
    label?: string;
    value?: T;
    color?: string;
    fontFamily?: string;
    style?: StyleProp<TextStyle>;
    enabled?: boolean;
    testID?: string;
  }

  export interface PickerProps<T = any> extends ViewProps {
    selectedValue?: T;
    onValueChange?: (itemValue: T, itemIndex: number) => void;
    enabled?: boolean;
    mode?: 'dialog' | 'dropdown';
    prompt?: string;
    itemStyle?: StyleProp<TextStyle>;
    style?: StyleProp<ViewStyle>;
    dropdownIconColor?: string;
    dropdownIconRippleColor?: string;
    numberOfLines?: number;
  }

  export class Picker<T = any> extends React.Component<PickerProps<T>, {}> {
    static Item: React.ComponentType<PickerItemProps>;
  }
}
