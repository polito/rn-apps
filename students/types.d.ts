declare module 'react-native-mime-types' {
  function extension(type: string): string;
  function lookup(path: string): string | false;
}
