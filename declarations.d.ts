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

declare module 'react-native-safe-area-context' {
  export const SafeAreaProvider: any;
  export const SafeAreaView: any;
  export const SafeAreaConsumer: any;
  export const useSafeAreaInsets: () => { top: number; right: number; bottom: number; left: number };
  export const useSafeAreaFrame: () => { x: number; y: number; width: number; height: number };
  export const initialWindowMetrics: any;
  export type EdgeInsets = { top: number; right: number; bottom: number; left: number };
  export type Rect = { x: number; y: number; width: number; height: number };
  export type Metrics = { insets: EdgeInsets; frame: Rect };
}

declare module '@expo/vector-icons' {
  export const Ionicons: any;
  export const Feather: any;
  export const MaterialIcons: any;
  export const MaterialCommunityIcons: any;
}

declare module '@react-navigation/native' {
  export const NavigationContainer: any;
  export const useNavigation: any;
  export const useRoute: any;
  export const useFocusEffect: (effect: () => void | (() => void)) => void;
  export const useIsFocused: () => boolean;
  export const DefaultTheme: any;
  export const DarkTheme: any;
  export const createNavigationContainerRef: any;
}

declare module 'react-hook-form' {
  import * as React from 'react';
  export function useForm<TFieldValues extends Record<string, any> = Record<string, any>>(options?: any): {
    control: any;
    handleSubmit: (onValid: (data: TFieldValues) => void, onInvalid?: (errors: any) => void) => (e?: any) => Promise<void>;
    setValue: (name: string, value: any, options?: any) => void;
    watch: (name?: any) => any;
    reset: (values?: any) => void;
    formState: { errors: any; isSubmitting: boolean };
    [key: string]: any;
  };
  export const Controller: React.ComponentType<{
    control?: any;
    name: string;
    rules?: any;
    defaultValue?: any;
    render: (props: {
      field: {
        onChange: (...event: any[]) => void;
        onBlur: () => void;
        value: any;
        name: string;
        ref?: any;
      };
      fieldState: {
        invalid: boolean;
        isTouched: boolean;
        isDirty: boolean;
        error?: any;
      };
      formState: any;
    }) => React.ReactElement;
  }>;
  export const useFormContext: any;
  export const FormProvider: any;
  export type FieldValues = Record<string, any>;
  export type Control<T = any> = any;
  export type UseFormReturn<T = any> = any;
}


declare module '@hookform/resolvers/zod' {
  export const zodResolver: (schema: any, schemaOptions?: any, resolverOptions?: any) => any;
}

