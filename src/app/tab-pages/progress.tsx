import React, { useCallback, useMemo, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import {
  getModules,
  getStudyHistory,
  type StudyHistory,
  type StudyModule,
} from "../../utils/study";

const emptyHistory: StudyHistory = { sessions: [], answers: [] };

export default function ProgressScreen() {
  const [modules, setModules] = useState<StudyModule[]>([]);
  const [history, setHistory] = useState<StudyHistory>(emptyHistory);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getModules(), getStudyHistory()])
        .then(([savedModules, savedHistory]) => {
          if (!active) return;
          setModules(savedModules);
          setHistory(savedHistory);
        })
        .catch(() => {
          if (active)
            Alert.alert(
              "Progress unavailable",
              "Your saved study history could not be loaded.",
            );
        });
      return () => {
        active = false;
      };
    }, []),
  );

  const cards = modules.flatMap((module) => module.cards);
  const masteredCards = cards.filter((card) => card.repetitions >= 3);
  const mastery = cards.length
    ? Math.round((masteredCards.length / cards.length) * 100)
    : 0;
  const answered = history.answers.length;
  const correctAnswers = history.answers.filter(
    (answer) => answer.correct,
  ).length;
  const accuracy = answered ? Math.round((correctAnswers / answered) * 100) : 0;
  const totalMinutes = Math.round(
    history.sessions.reduce(
      (sum, session) => sum + session.durationSeconds,
      0,
    ) / 60,
  );
  const cardLookup = useMemo(
    () => new Map(cards.map((card) => [card.id, card])),
    [cards],
  );

  const errorTrends = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 7 }, (_, offset) => {
      const day = new Date(now);
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - (6 - offset));
      const nextDay = new Date(day);
      nextDay.setDate(nextDay.getDate() + 1);
      const errors = history.answers.filter(
        (answer) =>
          !answer.correct &&
          answer.answeredAt >= day.getTime() &&
          answer.answeredAt < nextDay.getTime(),
      ).length;
      return {
        label: day.toLocaleDateString(undefined, { weekday: "short" }),
        errors,
      };
    });
  }, [history.answers]);
  const maxErrors = Math.max(1, ...errorTrends.map((day) => day.errors));

  const mostMissed = useMemo(() => {
    const counts = new Map<string, { term: string; count: number }>();
    for (const answer of history.answers) {
      if (answer.correct) continue;
      const card = cardLookup.get(answer.cardId);
      if (!card) continue;
      const existing = counts.get(card.id);
      counts.set(card.id, {
        term: card.term,
        count: (existing?.count || 0) + 1,
      });
    }
    return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  }, [history.answers, cardLookup]);

  return (
    <SafeAreaView className="flex-1 bg-[#EEF3F6]">
      <ScrollView
        contentContainerClassName="px-[18px] pb-10 pt-4"
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[30px] font-extrabold tracking-tight text-[#24364A]">
          Progress
        </Text>
        <Text className="mb-5 mt-1 text-[13px] text-[#75879A]">
          Study analytics stored on this device
        </Text>

        <View className="mb-5 flex-row flex-wrap gap-3">
          {[
            ["Mastery", `${mastery}%`],
            ["Answer accuracy", `${accuracy}%`],
            ["Sessions", String(history.sessions.length)],
            ["Study time", `${totalMinutes} min`],
          ].map(([label, value]) => (
            <View
              key={label}
              className="min-w-[45%] flex-1 items-center rounded-2xl border border-[#DDE6EE] bg-white px-3 py-4"
            >
              <Text className="text-2xl font-extrabold text-[#24364A]">
                {value}
              </Text>
              <Text className="mt-1 text-xs font-semibold text-[#75879A]">
                {label}
              </Text>
            </View>
          ))}
        </View>

        <View className="mb-5 rounded-2xl border border-[#DDE6EE] bg-white p-4">
          <Text className="mb-4 text-lg font-bold text-[#24364A]">
            Errors over the last 7 days
          </Text>
          <View className="h-36 flex-row items-end justify-between gap-2">
            {errorTrends.map((day) => (
              <View key={day.label} className="flex-1 items-center justify-end">
                <Text className="mb-1 text-xs font-semibold text-[#51677C]">
                  {day.errors || ""}
                </Text>
                <View
                  className="w-full justify-end rounded-t-md bg-[#E4EAF0]"
                  style={{ height: 92 }}
                >
                  <View
                    className="w-full rounded-t-md bg-[#D27762]"
                    style={{
                      height: day.errors
                        ? Math.max(6, (day.errors / maxErrors) * 92)
                        : 0,
                    }}
                  />
                </View>
                <Text className="mt-2 text-[10px] text-[#75879A]">
                  {day.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View className="mb-5 rounded-2xl border border-[#DDE6EE] bg-white p-4">
          <Text className="mb-3 text-lg font-bold text-[#24364A]">
            Mastery by module
          </Text>
          {modules.length === 0 ? (
            <Text className="text-sm text-[#75879A]">
              Import a PDF to begin tracking progress.
            </Text>
          ) : (
            modules.map((module) => {
              const total = module.cards.length;
              const mastered = module.cards.filter(
                (card) => card.repetitions >= 3,
              ).length;
              const percent = total ? Math.round((mastered / total) * 100) : 0;
              return (
                <View key={module.id} className="mb-4">
                  <View className="mb-2 flex-row justify-between">
                    <Text
                      numberOfLines={1}
                      className="mr-3 flex-1 text-sm font-semibold text-[#24364A]"
                    >
                      {module.title}
                    </Text>
                    <Text className="text-sm font-bold text-[#24364A]">
                      {percent}%
                    </Text>
                  </View>
                  <View className="h-2.5 overflow-hidden rounded-full bg-[#D6DEE6]">
                    <View
                      className="h-full rounded-full bg-[#2C4E6D]"
                      style={{ width: `${percent}%` }}
                    />
                  </View>
                  <Text className="mt-1 text-xs text-[#75879A]">
                    {mastered} of {total} cards mastered
                  </Text>
                </View>
              );
            })
          )}
        </View>

        <View className="mb-5 rounded-2xl border border-[#DDE6EE] bg-white p-4">
          <Text className="mb-3 text-lg font-bold text-[#24364A]">
            Items to review
          </Text>
          {mostMissed.length === 0 ? (
            <Text className="text-sm text-[#75879A]">
              No incorrect answers recorded yet.
            </Text>
          ) : (
            mostMissed.map((item, index) => (
              <Text
                key={`${item.term}-${index}`}
                className="mb-2 text-sm text-[#51677C]"
              >
                {item.term} · missed {item.count}{" "}
                {item.count === 1 ? "time" : "times"}
              </Text>
            ))
          )}
        </View>

        <View className="rounded-2xl border border-[#DDE6EE] bg-white p-4">
          <Text className="mb-3 text-lg font-bold text-[#24364A]">
            Recent study sessions
          </Text>
          {history.sessions.length === 0 ? (
            <Text className="text-sm text-[#75879A]">
              Complete a study activity to see its results here.
            </Text>
          ) : (
            history.sessions.slice(0, 8).map((session) => {
              const title =
                modules.find((module) => module.id === session.moduleId)
                  ?.title || "Study module";
              const score = session.total
                ? Math.round((session.score / session.total) * 100)
                : null;
              return (
                <View
                  key={session.id}
                  className="mb-3 rounded-xl bg-[#F3F7FA] p-3"
                >
                  <View className="flex-row items-start justify-between">
                    <View className="mr-2 flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-bold text-[#24364A]"
                      >
                        {title} · {session.mode}
                      </Text>
                      <Text className="mt-1 text-xs text-[#75879A]">
                        {new Date(session.startedAt).toLocaleString()}
                      </Text>
                    </View>
                    <Text className="font-bold text-[#24364A]">
                      {score === null ? "—" : `${score}%`}
                    </Text>
                  </View>
                  <Text className="mt-2 text-xs text-[#687F95]">
                    {Math.floor(session.durationSeconds / 60)}m{" "}
                    {session.durationSeconds % 60}s{" · "}
                    {session.score}/{session.total} correct
                    {session.focusLosses
                      ? ` · ${session.focusLosses} focus loss${session.focusLosses === 1 ? "" : "es"}`
                      : ""}
                  </Text>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
