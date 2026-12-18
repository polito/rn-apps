import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { PROFESSOR_CARD_XML } from './professorCardXml';

const CARD_WIDTH = 329;
const CARD_HEIGHT = 208;
const TEXT_COLOR = '#000000';

type Props = {
  firstName?: string;
  lastName?: string;
  id?: string;
  picture?: string | null;
};

export const ProfessorCard = ({ firstName, lastName, id, picture }: Props) => {
  const { t } = useTranslation();
  const [scale, setScale] = useState(0);

  const onLayout = (event: LayoutChangeEvent) =>
    setScale(event.nativeEvent.layout.width / CARD_WIDTH);

  const lineStyle = {
    fontSize: 13.5 * scale,
    lineHeight: 15 * scale,
    maxWidth: 165 * scale,
  };

  return (
    <View
      style={styles.card}
      onLayout={onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel={[
        t('profileScreen.smartCard'),
        lastName,
        firstName,
        id && `D${id}`,
      ]
        .filter(Boolean)
        .join(', ')}
    >
      <SvgXml xml={PROFESSOR_CARD_XML} width="100%" height="100%" />
      {scale > 0 && picture && (
        <Image
          source={{ uri: picture }}
          resizeMode="cover"
          style={[
            styles.picture,
            {
              left: 209.25 * scale,
              top: 46.25 * scale,
              width: 95 * scale,
              height: 107 * scale,
            },
          ]}
        />
      )}
      {scale > 0 && (
        <View style={[styles.info, { left: 37 * scale, top: 146.5 * scale }]}>
          <Text
            style={[styles.text, lineStyle]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {lastName?.toUpperCase()}
          </Text>
          <Text
            style={[styles.text, lineStyle]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {firstName?.toUpperCase()}
          </Text>
          <Text
            style={[styles.text, lineStyle, { marginTop: 3 * scale }]}
            numberOfLines={1}
          >
            {id && `D${id}`}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    aspectRatio: CARD_WIDTH / CARD_HEIGHT,
  },
  picture: {
    position: 'absolute',
  },
  info: {
    position: 'absolute',
  },
  text: {
    color: TEXT_COLOR,
    fontWeight: '700',
    includeFontPadding: false,
  },
});
