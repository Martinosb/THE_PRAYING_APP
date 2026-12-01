import React, { useCallback, useRef, useState } from "react";
import { Platform, Share, View } from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { palettes } from "../theme";
import { space } from "../design/tokens";
import { ArchMark } from "./ArchMark";
import { Text } from "./Text";

const card = { width: 360, height: 450 };
const tone = palettes.light;

/**
 * @typedef {object} ShareContent
 * @property {string} overline
 * @property {string} title
 * @property {string} [body]
 * @property {string} [footnote]
 * @property {string} text Plain-text fallback.
 */

/**
 * Share a moment as a portrait image (1080×1350) in the app's style, with
 * plain text as the fallback where images can't be shared.
 *
 * Render `element` somewhere in the screen; it stays out of sight.
 */
export function useShareCard() {
  const ref = useRef(null);
  const [content, setContent] = useState(
    /** @type {ShareContent | null} */ (null),
  );

  const share = useCallback(async (/** @type {ShareContent} */ next) => {
    const text = () => Share.share({ message: next.text }).catch(() => {});
    if (Platform.OS === "web") return text();
    setContent(next);
    // Two frames: one to mount the new content, one to draw it.
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    try {
      if (!(await Sharing.isAvailableAsync())) return text();
      const uri = await captureRef(ref, {
        format: "png",
        quality: 1,
        width: 1080,
        height: 1350,
        result: "tmpfile",
      });
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: next.title,
        UTI: "public.png",
      });
    } catch {
      await text();
    }
  }, []);

  const element = (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ position: "absolute", left: 0, top: 0, zIndex: -1, opacity: 0 }}
    >
      <View ref={ref} collapsable={false}>
        {content && <CardFace content={content} />}
      </View>
    </View>
  );

  return { share, element };
}

function CardFace({ content }) {
  return (
    <View
      style={{
        width: card.width,
        height: card.height,
        backgroundColor: tone.featured,
        padding: space.xxxl,
        justifyContent: "space-between",
      }}
    >
      <View style={{ gap: space.lg }}>
        <ArchMark
          size={56}
          color={tone.featuredAccent}
          light={tone.goldBright}
        />
        <Text variant="overline" color={tone.featuredAccent}>
          {content.overline}
        </Text>
        <Text variant="title" color={tone.onFeatured} numberOfLines={4}>
          {content.title}
        </Text>
        {!!content.body && (
          <Text
            variant="scripture"
            color={tone.featuredMuted}
            numberOfLines={6}
            style={{ fontSize: 17, lineHeight: 25 }}
          >
            {content.body}
          </Text>
        )}
      </View>
      <View style={{ gap: space.xs }}>
        {!!content.footnote && (
          <Text variant="captionStrong" color={tone.featuredAccent}>
            {content.footnote}
          </Text>
        )}
        <Text variant="caption" color={tone.featuredMuted}>
          The Praying App
        </Text>
      </View>
    </View>
  );
}
