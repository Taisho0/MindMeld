import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { fisherYatesShuffle, getModules, sm2, updateCards, type StudyModule } from "../utils/study";

const modes = ["Flashcards", "Quiz", "Timed", "Sequence", "Matching"] as const;
type Mode = (typeof modes)[number];

export default function StudyPackScreen() {
  const { moduleId } = useLocalSearchParams<{ moduleId?: string }>();
  const [module, setModule] = useState<StudyModule | null>(null);
  const [mode, setMode] = useState<Mode>("Flashcards");
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(60);
  const [sequence, setSequence] = useState<string[]>([]);
  const [leftPick, setLeftPick] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);

  useEffect(() => {
    getModules().then((modules) => {
      const found = modules.find((item) => item.id === moduleId) || modules[0];
      setModule(found || null);
    });
  }, [moduleId]);

  useEffect(() => {
    if (mode !== "Timed" || seconds <= 0) return;
    const timer = setInterval(() => setSeconds((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [mode, seconds]);

  const cards = useMemo(() => fisherYatesShuffle(module?.cards || []), [module?.cards]);

  const rateCard = async (quality: number) => {
    if (!module) return;
    const card = cards[index];
    if (!card) return;
    const nextCards = module.cards.map((item) =>
      item.id === card.id ? sm2(item, quality) : item,
    );
    const nextModule = { ...module, cards: nextCards };
    setModule(nextModule);
    await updateCards(module.id, nextCards);
    setFlipped(false);
    setIndex((value) => (value + 1) % cards.length);
  };

  const resetActivity = (nextMode: Mode) => {
    setMode(nextMode);
    setIndex(0);
    setFlipped(false);
    setSelected(null);
    setSeconds(60);
    setSequence([]);
    setLeftPick(null);
    setMatched([]);
  };

  if (!module) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#EEF3F6] px-6">
        <Text className="text-xl font-bold text-[#24364A]">No extracted study module found</Text>
        <Pressable className="mt-5 rounded-xl bg-[#0B3270] px-5 py-3" onPress={() => router.push("/import-course" as any)}>
          <Text className="font-bold text-white">Import a PDF</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (cards.length === 0) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#EEF3F6] px-6">
        <Text className="text-center text-xl font-bold text-[#24364A]">The PDF text could not produce study cards.</Text>
        <Text className="mt-2 text-center text-[#75879A]">Try a clearer text-based or scanned PDF.</Text>
      </SafeAreaView>
    );
  }

  const card = cards[index % cards.length];

  const quizOptions = fisherYatesShuffle([
    card.definition,
    ...cards.filter((item) => item.id !== card.id).slice(0, 3).map((item) => item.definition),
  ]);

  const sequenceCards = cards.slice(0, Math.min(5, cards.length));
  const expectedSequence = sequenceCards.map((item) => item.id);

  const matchingCards = cards.slice(0, Math.min(6, cards.length));
  const matchingTerms = fisherYatesShuffle(matchingCards);
  const matchingDefinitions = fisherYatesShuffle(matchingCards);

  const quizAnswer = (answer: string) => {
    setSelected(answer);
  };

  const addSequence = (id: string) => {
    if (sequence.includes(id)) return;
    setSequence((value) => [...value, id]);
  };

  const sequenceComplete = sequence.length === expectedSequence.length;
  const sequenceCorrect = sequenceComplete && sequence.every((id, position) => id === expectedSequence[position]);

  return (
    <SafeAreaView className="flex-1 bg-[#EEF3F6]">
      <View className="flex-row items-center justify-between px-5 pb-3">
        <Pressable onPress={() => router.back()} className="rounded-lg px-2 py-2">
          <Text className="text-base font-bold text-[#24364A]">‹ Exit</Text>
        </Pressable>
        <Text numberOfLines={1} className="max-w-[220px] text-sm font-bold text-[#24364A]">{module.title}</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="max-h-16 px-4">
        {modes.map((item) => (
          <Pressable
            key={item}
            onPress={() => resetActivity(item)}
            className={`mr-2 h-11 rounded-full px-4 py-3 ${mode === item ? "bg-[#0B3270]" : "bg-white border border-[#D7E1E8]"}`}
          >
            <Text className={`text-sm font-bold ${mode === item ? "text-white" : "text-[#51677C]"}`}>{item}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView contentContainerClassName="px-5 pb-10 pt-4">
        {mode === "Flashcards" && (
          <View>
            <Text className="mb-3 text-center text-sm font-semibold text-[#75879A]">Card {index + 1} of {cards.length}</Text>
            <Pressable onPress={() => setFlipped((value) => !value)} className="min-h-[280px] items-center justify-center rounded-[24px] border border-[#D7E1E8] bg-white px-6 py-10">
              <Text className="mb-5 text-xs font-bold tracking-widest text-[#75879A]">{flipped ? "DEFINITION" : "TERM"}</Text>
              <Text className="text-center text-2xl font-extrabold text-[#24364A]">{flipped ? card.definition : card.term}</Text>
              <Text className="mt-8 text-sm text-[#75879A]">Tap to flip</Text>
            </Pressable>
            {flipped && (
              <View className="mt-5 flex-row justify-between gap-2">
                {[1, 3, 5].map((quality) => (
                  <Pressable key={quality} onPress={() => rateCard(quality)} className="flex-1 rounded-xl bg-[#0B3270] py-3">
                    <Text className="text-center font-bold text-white">{quality === 1 ? "Again" : quality === 3 ? "Good" : "Easy"}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        {(mode === "Quiz" || mode === "Timed") && (
          <View>
            {mode === "Timed" && (
              <View className="mb-4 rounded-2xl bg-[#FFF4B8] px-4 py-3">
                <Text className="text-center text-lg font-extrabold text-[#24364A]">{seconds > 0 ? `${seconds}s remaining` : "Time is up!"}</Text>
              </View>
            )}
            <Text className="mb-4 text-xl font-extrabold text-[#24364A]">{card.term}</Text>
            {quizOptions.map((answer) => {
              const correct = answer === card.definition;
              const picked = answer === selected;
              const color = selected
                ? correct
                  ? "bg-[#D9F2DE] border-[#73B77D]"
                  : picked
                    ? "bg-[#F5D6D6] border-[#C96B6B]"
                    : "bg-white border-[#D7E1E8]"
                : "bg-white border-[#D7E1E8]";
              return (
                <Pressable key={answer} disabled={Boolean(selected) || (mode === "Timed" && seconds === 0)} onPress={() => quizAnswer(answer)} className={`mb-3 rounded-2xl border px-4 py-4 ${color}`}>
                  <Text className="text-base font-semibold text-[#24364A]">{answer}</Text>
                </Pressable>
              );
            })}
            {selected && (
              <Pressable onPress={() => { setSelected(null); setIndex((value) => (value + 1) % cards.length); }} className="mt-3 rounded-xl bg-[#0B3270] py-4">
                <Text className="text-center font-bold text-white">Next question</Text>
              </Pressable>
            )}
          </View>
        )}

        {mode === "Sequence" && (
          <View>
            <Text className="mb-2 text-xl font-extrabold text-[#24364A]">Build the original sequence</Text>
            <Text className="mb-5 text-sm text-[#75879A]">Tap cards in the order in which they appear below.</Text>
            <View className="mb-5 min-h-24 flex-row flex-wrap rounded-2xl border border-[#D7E1E8] bg-white p-3">
              {sequence.map((id, position) => {
                const item = cards.find((entry) => entry.id === id);
                return <Text key={id} className="mr-2 mb-2 rounded-lg bg-[#E5EAF0] px-3 py-2 text-sm font-bold text-[#24364A]">{position + 1}. {item?.term}</Text>;
              })}
            </View>
            {sequenceCards.map((item) => (
              <Pressable key={item.id} onPress={() => addSequence(item.id)} disabled={sequence.includes(item.id)} className={`mb-2 rounded-xl border px-4 py-3 ${sequence.includes(item.id) ? "border-[#AFC0CE] bg-[#DDE5EB]" : "border-[#D7E1E8] bg-white"}`}>
                <Text className="font-semibold text-[#24364A]">{item.term}</Text>
              </Pressable>
            ))}
            {sequenceComplete && (
              <View className={`mt-4 rounded-xl px-4 py-4 ${sequenceCorrect ? "bg-[#D9F2DE]" : "bg-[#F5D6D6]"}`}>
                <Text className="text-center font-bold text-[#24364A]">{sequenceCorrect ? "Perfect sequence!" : "Not quite. Reset and try again."}</Text>
              </View>
            )}
            {sequenceComplete && <Pressable onPress={() => setSequence([])} className="mt-3 rounded-xl bg-[#0B3270] py-3"><Text className="text-center font-bold text-white">Reset sequence</Text></Pressable>}
          </View>
        )}

        {mode === "Matching" && (
          <View>
            <Text className="mb-4 text-xl font-extrabold text-[#24364A]">Match terms and definitions</Text>
            <View className="flex-row gap-3">
              <View className="flex-1">
                {matchingTerms.map((item) => (
                  <Pressable key={`term-${item.id}`} disabled={matched.includes(item.id)} onPress={() => setLeftPick(item.id)} className={`mb-3 rounded-xl border px-3 py-4 ${matched.includes(item.id) ? "border-[#73B77D] bg-[#D9F2DE]" : leftPick === item.id ? "border-[#0B3270] bg-[#E6ECF5]" : "border-[#D7E1E8] bg-white"}`}>
                    <Text className="text-sm font-bold text-[#24364A]">{item.term}</Text>
                  </Pressable>
                ))}
              </View>
              <View className="flex-1">
                {matchingDefinitions.map((item) => (
                  <Pressable
                    key={`definition-${item.id}`}
                    disabled={matched.includes(item.id)}
                    onPress={() => {
                      if (leftPick && leftPick === item.id) setMatched((value) => [...value, item.id]);
                      setLeftPick(null);
                    }}
                    className={`mb-3 rounded-xl border px-3 py-4 ${matched.includes(item.id) ? "border-[#73B77D] bg-[#D9F2DE]" : "border-[#D7E1E8] bg-white"}`}
                  >
                    <Text numberOfLines={4} className="text-xs text-[#24364A]">{item.definition}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            {matched.length === matchingCards.length && <Text className="mt-4 text-center text-lg font-extrabold text-[#3C7C48]">All pairs matched!</Text>}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
