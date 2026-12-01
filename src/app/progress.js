import React, { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { categoryColor } from "../categories";
import { usePrayer } from "../context";
import { Frame } from "../frame";
import { day } from "../book";
import { formatPrayerDate, prayerProgress } from "../prayer-stats";
import { Button, T, useUI } from "../ui";

export default function Progress() {
  const { s } = useUI();
  const { book } = usePrayer();
  const [range, setRange] = useState(30);
  const today = day();
  const progress = useMemo(
    () => book && prayerProgress(book, range, today),
    [book, range, today],
  );
  return (
    <Frame back>
      <T style={s.title}>Progress</T>
      <View style={s.wrap}>
        {[7, 30, 90].map((days) => (
          <Button
            key={days}
            quiet
            selected={days === range}
            onPress={() => setRange(days)}
          >
            {days} days
          </Button>
        ))}
      </View>
      {progress ? <Summary progress={progress} /> : <T>Opening progress…</T>}
    </Frame>
  );
}

function Summary({ progress }) {
  const { c, s } = useUI();
  const {
    daily,
    sessions,
    daysActive,
    minutes,
    timedSessions,
    categories,
    requests,
    overdue,
  } = progress;
  const maximum = Math.max(1, ...daily.map((item) => item.count));
  return (
    <>
      <View style={[s.wrap, { columnGap: 22 }]}>
        <Metric value={sessions} label="Sessions" />
        <Metric value={daysActive} label="Days active" />
        {!!timedSessions && <Metric value={minutes} label="Minutes logged" />}
      </View>
      {sessions ? (
        <>
          <View style={{ gap: 8 }}>
            <T style={s.heading}>Daily prayer activity</T>
            <View
              accessible
              accessibilityLabel={daily
                .filter((item) => item.count)
                .map(
                  (item) =>
                    `${formatPrayerDate(item.date)}: ${item.count} ${item.count === 1 ? "session" : "sessions"}`,
                )
                .join(", ")}
              style={{
                flexDirection: "row",
                alignItems: "flex-end",
                height: 72,
                columnGap: daily.length > 30 ? 1 : 3,
              }}
            >
              {daily.map((item) => (
                <View
                  key={item.date}
                  style={{
                    flex: 1,
                    height: item.count
                      ? Math.max(4, (72 * item.count) / maximum)
                      : 2,
                    backgroundColor: item.count ? c.accent : c.chartTrack,
                    borderTopLeftRadius: 2,
                    borderTopRightRadius: 2,
                  }}
                />
              ))}
            </View>
            <View
              style={[
                s.row,
                { justifyContent: "space-between", flexWrap: "wrap" },
              ]}
            >
              <T style={{ fontSize: 13 }}>{formatPrayerDate(daily[0].date)}</T>
              <T style={{ fontSize: 13 }}>
                {formatPrayerDate(daily.at(-1).date)}
              </T>
            </View>
          </View>
          {!!categories.length && (
            <View style={{ gap: 8 }}>
              <T style={s.heading}>Sessions by category</T>
              {categories.map((item) => (
                <View key={item.id} style={s.row}>
                  <View
                    style={{
                      height: 9,
                      width: 9,
                      borderRadius: 5,
                      backgroundColor: categoryColor(item.color),
                    }}
                  />
                  <T style={{ flex: 1 }}>{item.name}</T>
                  <T>{item.count}</T>
                </View>
              ))}
            </View>
          )}
          {!!requests.length && (
            <View style={{ gap: 5 }}>
              <T style={s.heading}>Most prayed for</T>
              {requests.map((item) => (
                <PrayerLink
                  key={item.id}
                  item={item}
                  detail={`${item.count} ${item.count === 1 ? "session" : "sessions"}`}
                />
              ))}
            </View>
          )}
        </>
      ) : (
        <T>No prayer sessions in this date range.</T>
      )}
      {!!overdue.length && (
        <View style={{ gap: 5 }}>
          <T style={s.heading}>Pray again</T>
          {overdue.map((item) => (
            <PrayerLink
              key={item.id}
              item={item}
              detail={
                item.last
                  ? "Last prayed " + formatPrayerDate(item.last)
                  : "Never prayed"
              }
            />
          ))}
        </View>
      )}
    </>
  );
}

function Metric({ value, label }) {
  const { s } = useUI();
  return (
    <View>
      <T style={s.heading}>{value}</T>
      <T>{label}</T>
    </View>
  );
}

function PrayerLink({ item, detail }) {
  const { c } = useUI();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({ pathname: "/prayer", params: { id: item.id } })
      }
      style={{
        paddingVertical: 8,
        minHeight: 48,
        borderBottomWidth: 1,
        borderColor: c.divider,
      }}
    >
      <T style={{ color: c.text, fontWeight: "600" }}>{item.title}</T>
      <T style={{ fontSize: 14 }}>{detail}</T>
    </Pressable>
  );
}
