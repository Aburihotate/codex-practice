import { ZenKakuGothicNew_400Regular, ZenKakuGothicNew_500Medium, ZenKakuGothicNew_700Bold, useFonts } from '@expo-google-fonts/zen-kaku-gothic-new';
/** 読み込めなくてもOSの書体で開く */
export const useAppFonts = () => {
  const [loaded, error] = useFonts({ ZenKakuGothicNew_400Regular, ZenKakuGothicNew_500Medium, ZenKakuGothicNew_700Bold });
  return loaded || !!error;
};
