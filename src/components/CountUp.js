import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { Text } from "./Text";

const ease = (t) => 1 - Math.pow(1 - t, 3);

/**
 * A number that rolls up to its value when it first appears or changes.
 * People who reduce motion see the final value straight away.
 *
 * @param {import("./Text").AppTextProps & { value: number, duration?: number }} props
 */
export function CountUp({ value, duration = 700, ...props }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const from = useRef(reduce ? value : 0);

  useEffect(() => {
    if (reduce) {
      from.current = value;
      return;
    }
    const start = from.current;
    const began = Date.now();
    let frame;
    const step = () => {
      const t = Math.min(1, (Date.now() - began) / duration);
      const next = Math.round(start + (value - start) * ease(t));
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
      else from.current = value;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, reduce]);

  return (
    <Text
      accessibilityLabel={String(value)}
      {...props}
      style={[{ fontVariant: ["tabular-nums"] }, props.style]}
    >
      {reduce ? value : shown}
    </Text>
  );
}
