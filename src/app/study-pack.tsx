import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Animated,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { usePreventScreenCapture } from "expo-screen-capture";
import {
  createStudySession,
  deleteModule,
  finishStudySession,
  fisherYatesShuffle,
  getModules,
  recordFocusLoss,
  recordStudyAnswer,
  recordStudyAnswers,
  saveCardReview,
  sm2,
  type StudyCard,
  type StudyMode,
  type StudyModule,
} from "../utils/study";

const modes: StudyMode[] = [
  "Flashcards",
  "Quiz",
  "Timed",
  "Sequence",
  "Matching",
];

function getDueQueue(cards: StudyCard[]): StudyCard[] {
  const now = Date.now();
  const due = cards.filter((card) => card.dueAt <= now);
  return [...due].sort((a, b) => {
    const aDifficult = (a.lastQuality ?? 5) < 3 ? 0 : 1;
    const bDifficult = (b.lastQuality ?? 5) < 3 ? 0 : 1;
    return aDifficult - bDifficult || a.dueAt - b.dueAt;
  });
}

function getQuizOptions(question: StudyCard, cards: StudyCard[]): string[] {
  const options = [question.definition];
  const used = new Set(options);
  for (const candidate of cards) {
    if (candidate.id !== question.id && !used.has(candidate.definition)) {
      options.push(candidate.definition);
      used.add(candidate.definition);
    }
    if (options.length === 4) break;
  }
  for (const fallback of [
    "None of these",
    "Not listed",
    "Cannot be determined",
  ]) {
    if (options.length === 4) break;
    if (!used.has(fallback)) {
      options.push(fallback);
      used.add(fallback);
    }
  }
  return fisherYatesShuffle(options);
}

function FlashcardContent({ label, text }: { label: string; text: string }) {
  return (
    <>
      <Text className="mb-5 text-xs font-bold tracking-widest text-[#75879A]">
        {label}
      </Text>
      <Text className="text-center text-2xl font-extrabold text-[#24364A]">
        {text}
      </Text>
      <Text className="mt-8 text-sm text-[#75879A]">Tap to flip</Text>
    </>
  );
}

const flashcardStyles = StyleSheet.create({
  surface: {
    minHeight: 280,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#D7E1E8",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  face: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backfaceVisibility: "hidden",
  },
});

export default function StudyPackScreen() {
  usePreventScreenCapture();
  const { moduleId } = useLocalSearchParams<{ moduleId?: string }>();
  const [module, setModule] = useState<StudyModule | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [mode, setMode] = useState<StudyMode>("Flashcards");
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [flipRotation] = useState(() => new Animated.Value(0));
  const isFlipAnimating = useRef(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(60);
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null);
  const [questionOrder, setQuestionOrder] = useState<StudyCard[]>([]);
  const [sequence, setSequence] = useState<string[]>([]);
  const [leftPick, setLeftPick] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [matchFeedback, setMatchFeedback] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const appState = useRef(AppState.currentState);
  const finishedSessions = useRef(new Set<string>());
  const activeModuleId = module?.id;
  const frontFlipStyle = useMemo(
    () => ({
      transform: [
        { perspective: 1000 },
        {
          rotateY: flipRotation.interpolate({
            inputRange: [0, 180],
            outputRange: ["0deg", "180deg"],
          }),
        },
      ],
    }),
    [flipRotation],
  );
  const backFlipStyle = useMemo(
    () => ({
      transform: [
        { perspective: 1000 },
        {
          rotateY: flipRotation.interpolate({
            inputRange: [0, 180],
            outputRange: ["180deg", "360deg"],
          }),
        },
      ],
    }),
    [flipRotation],
  );
  const timerEndsAt =
    sessionStartedAt === null ? null : sessionStartedAt + 60_000;

  useEffect(() => {
    let active = true;
    getModules()
      .then((modules) => {
        const found = modules.find((item) => item.id === moduleId);
        if (active) {
          setModule(found || null);
          if (found) {
            const dueCards = getDueQueue(found.cards);
            setQuestionOrder(
              fisherYatesShuffle(dueCards.length ? dueCards : found.cards),
            );
          }
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [moduleId]);

  const cards = useMemo(() => module?.cards || [], [module?.cards]);
  const dueQueue = useMemo(() => getDueQueue(cards), [cards]);
  const studyQueue = dueQueue.length > 0 ? dueQueue : cards;
  const card = studyQueue[index % Math.max(1, studyQueue.length)];
  const sequenceCards = useMemo(
    () => cards.slice(0, Math.min(5, cards.length)),
    [cards],
  );
  const expectedSequence = useMemo(
    () =>
      [...sequenceCards]
        .sort((a, b) => cards.indexOf(a) - cards.indexOf(b))
        .map((item) => item.id),
    [cards, sequenceCards],
  );
  const matchingCards = useMemo(
    () => cards.slice(0, Math.min(6, cards.length)),
    [cards],
  );
  const matchingTerms = useMemo(
    () => fisherYatesShuffle(matchingCards),
    [matchingCards],
  );
  const matchingDefinitions = useMemo(
    () => fisherYatesShuffle(matchingCards),
    [matchingCards],
  );
  const sequenceOrder = useMemo(
    () => fisherYatesShuffle(sequenceCards),
    [sequenceCards],
  );
  useEffect(() => {
    if (!activeModuleId) return;
    let active = true;
    let createdSessionId: string | null = null;
    createStudySession(activeModuleId, mode)
      .then((session) => {
        createdSessionId = session.id;
        if (active) {
          setSessionId(session.id);
          setSessionStartedAt(session.startedAt);
        } else void finishStudySession(session.id);
      })
      .catch(() => {
        if (active) {
          setSessionId(null);
          Alert.alert(
            "Study history unavailable",
            "A study session could not be started or recorded.",
          );
        }
      });
    return () => {
      active = false;
      if (createdSessionId) {
        void finishStudySession(createdSessionId).catch(() => {
          Alert.alert(
            "Session not saved",
            "The study session could not be finalized.",
          );
        });
      }
    };
  }, [activeModuleId, mode]);

  useEffect(() => {
    if (!sessionId || mode !== "Timed" || seconds > 0) return;
    if (finishedSessions.current.has(sessionId)) return;
    void finishStudySession(sessionId)
      .then(() => finishedSessions.current.add(sessionId))
      .catch(() => {
        finishedSessions.current.delete(sessionId);
        Alert.alert(
          "Session not saved",
          "The timed study session could not be finalized.",
        );
      });
  }, [mode, seconds, sessionId]);

  useEffect(() => {
    if (mode !== "Timed" || timerEndsAt === null) return;
    let timer: ReturnType<typeof setInterval>;
    const updateRemaining = () => {
      const remaining = Math.max(
        0,
        Math.ceil((timerEndsAt - Date.now()) / 1000),
      );
      setSeconds(remaining);
      if (remaining === 0) clearInterval(timer);
    };
    timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [mode, timerEndsAt]);

  useEffect(() => {
    if (mode !== "Timed" || !sessionId) return;
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (appState.current === "active" && nextState !== "active") {
        void recordFocusLoss(sessionId).catch(() => {
          Alert.alert(
            "Focus event not saved",
            "This timed session's focus change could not be recorded.",
          );
        });
      }
      if (nextState === "active" && timerEndsAt !== null) {
        setSeconds(Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000)));
      }
      appState.current = nextState;
    });
    return () => subscription.remove();
  }, [mode, sessionId, timerEndsAt]);

  const endCurrentSession = useCallback(async () => {
    if (!sessionId || finishedSessions.current.has(sessionId)) return;
    await finishStudySession(sessionId);
    finishedSessions.current.add(sessionId);
  }, [sessionId]);

  const flipCard = () => {
    if (isFlipAnimating.current) return;
    isFlipAnimating.current = true;
    const nextFlipped = !flipped;

    Animated.timing(flipRotation, {
      toValue: nextFlipped ? 180 : 0,
      duration: 360,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setFlipped(nextFlipped);
      isFlipAnimating.current = false;
    });
  };

  const resetFlip = () => {
    flipRotation.stopAnimation();
    flipRotation.setValue(0);
    isFlipAnimating.current = false;
    setFlipped(false);
  };

  const rateCard = async (quality: number) => {
    if (!module || !card || !sessionId) return;
    try {
      const nextCards = module.cards.map((item) =>
        item.id === card.id ? sm2(item, quality) : item,
      );
      const nextModule = { ...module, cards: nextCards };
      const reviewedCard = nextCards.find((item) => item.id === card.id);
      if (!reviewedCard)
        throw new Error("The reviewed card could not be found.");
      await saveCardReview(sessionId, module.id, reviewedCard);
      setModule(nextModule);
      const dueCards = getDueQueue(nextCards);
      setQuestionOrder(
        fisherYatesShuffle(dueCards.length ? dueCards : nextCards),
      );
      resetFlip();
      setIndex((value) => (value + 1) % studyQueue.length);
    } catch (error) {
      Alert.alert(
        "Review not saved",
        error instanceof Error
          ? error.message
          : "The card review could not be stored.",
      );
    }
  };

  const resetActivity = async (nextMode: StudyMode) => {
    if (nextMode === mode) return;
    try {
      await endCurrentSession();
    } catch {
      Alert.alert(
        "Session not saved",
        "Finish the current study session before starting another.",
      );
      return;
    }
    setSessionId(null);
    setSessionStartedAt(null);
    setMode(nextMode);
    setIndex(0);
    setQuestionOrder(fisherYatesShuffle(studyQueue));
    resetFlip();
    setSelected(null);
    setSeconds(60);
    setSequence([]);
    setLeftPick(null);
    setMatched([]);
    setMatchFeedback(null);
  };

  const answerQuiz = async (answer: string) => {
    if (
      !currentQuestion ||
      !sessionId ||
      selected ||
      (mode === "Timed" && seconds === 0)
    )
      return;
    try {
      await recordStudyAnswer(
        sessionId,
        currentQuestion.id,
        answer === currentQuestion.definition,
      );
      setSelected(answer);
    } catch (error) {
      Alert.alert(
        "Answer not saved",
        error instanceof Error
          ? error.message
          : "Your answer could not be recorded.",
      );
    }
  };

  const advanceQuiz = () => {
    if (mode === "Timed" && seconds === 0) return;
    setSelected(null);
    setIndex((value) => (value + 1) % Math.max(1, questionOrder.length));
  };

  const addSequence = async (id: string) => {
    if (!card || !sessionId || sequence.includes(id)) return;
    const next = [...sequence, id];
    setSequence(next);
    if (next.length === expectedSequence.length) {
      const correct = next.every(
        (item, position) => item === expectedSequence[position],
      );
      try {
        await recordStudyAnswers(
          sessionId,
          expectedSequence.map((cardId) => ({ cardId, correct })),
        );
      } catch {
        Alert.alert(
          "Sequence not saved",
          "Your sequence result could not be recorded.",
        );
      }
    }
  };

  const pickDefinition = async (cardId: string) => {
    if (!leftPick || !sessionId || !card) return;
    const correct = leftPick === cardId;
    try {
      await recordStudyAnswer(sessionId, leftPick, correct);
      setMatchFeedback(correct ? "Correct pair!" : "That pair does not match.");
      if (correct) setMatched((value) => [...value, cardId]);
      setLeftPick(null);
    } catch {
      Alert.alert(
        "Match not saved",
        "Your matching attempt could not be recorded.",
      );
    }
  };

  const deleteCurrentModule = () => {
    if (!module) return;
    Alert.alert(
      "Delete study module?",
      `“${module.title}” and its study history will be removed from this device.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await endCurrentSession();
              await deleteModule(module.id);
              router.replace("/tab-pages/courses");
            } catch {
              Alert.alert(
                "Delete failed",
                "The study module could not be removed from this device.",
              );
            }
          },
        },
      ],
    );
  };

  const exitStudy = async () => {
    try {
      await endCurrentSession();
      router.back();
    } catch {
      Alert.alert(
        "Session not saved",
        "The study session could not be finalized. Try exiting again.",
      );
    }
  };

  const quizOptionsByCard = useMemo(
    () =>
      new Map(
        questionOrder.map((question) => [
          question.id,
          getQuizOptions(question, questionOrder),
        ]),
      ),
    [questionOrder],
  );
  const currentQuestion =
    questionOrder[index % Math.max(1, questionOrder.length)] || card || null;
  const quizOptions = currentQuestion
    ? quizOptionsByCard.get(currentQuestion.id) || []
    : [];
  if (!module) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#EEF3F6] px-6">
        <Text className="text-xl font-bold text-[#24364A]">
          {loadError
            ? "Could not load this study module."
            : "Study module not found"}
        </Text>
        <Pressable
          className="mt-5 rounded-xl bg-[#0B3270] px-5 py-3"
          onPress={() => router.push("/import-course")}
        >
          <Text className="font-bold text-white">Import a PDF</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (cards.length === 0) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#EEF3F6] px-6">
        <Text className="text-center text-xl font-bold text-[#24364A]">
          This module has no study cards.
        </Text>
        <Pressable
          onPress={() =>
            router.push({
              pathname: "/course-review",
              params: { moduleId: module.id },
            })
          }
          className="mt-4 rounded-xl bg-[#0B3270] px-5 py-3"
        >
          <Text className="font-bold text-white">Add cards</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const sequenceComplete = sequence.length === expectedSequence.length;
  const sequenceCorrect =
    sequenceComplete &&
    sequence.every((id, position) => id === expectedSequence[position]);

  return (
    <SafeAreaView className="flex-1 bg-[#EEF3F6]">
      <View className="flex-row items-center justify-between px-5 pb-3">
        <Pressable
          onPress={() => {
            void exitStudy();
          }}
          className="rounded-lg px-2 py-2"
        >
          <Text className="text-base font-bold text-[#24364A]">‹ Exit</Text>
        </Pressable>
        <Text
          numberOfLines={1}
          className="max-w-[200px] text-sm font-bold text-[#24364A]"
        >
          {module.title}
        </Text>
        <Pressable onPress={deleteCurrentModule} className="px-1 py-2">
          <Text className="text-xs font-bold text-[#B94A48]">Delete</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="max-h-16 px-4"
      >
        {modes.map((item) => (
          <Pressable
            key={item}
            onPress={() => {
              void resetActivity(item);
            }}
            className={`mr-2 h-11 rounded-full px-4 py-3 ${mode === item ? "bg-[#0B3270]" : "border border-[#D7E1E8] bg-white"}`}
          >
            <Text
              className={`text-sm font-bold ${mode === item ? "text-white" : "text-[#51677C]"}`}
            >
              {item}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView contentContainerClassName="px-5 pb-10 pt-4">
        {mode === "Flashcards" && card && (
          <View>
            <Text className="mb-3 text-center text-sm font-semibold text-[#75879A]">
              {dueQueue.length > 0
                ? `${Math.min(index + 1, dueQueue.length)} of ${dueQueue.length} due cards`
                : "No cards due — previewing the full deck"}
            </Text>
            <Pressable
              onPress={flipCard}
              accessibilityRole="button"
              accessibilityLabel={flipped ? "Definition" : "Term"}
              accessibilityHint={
                flipped ? "Tap to show the term" : "Tap to show the definition"
              }
            >
              <View style={{ minHeight: 280, position: "relative" }}>
                <View
                  pointerEvents="none"
                  style={[flashcardStyles.surface, { opacity: 0 }]}
                >
                  <FlashcardContent
                    label={flipped ? "DEFINITION" : "TERM"}
                    text={flipped ? card.definition : card.term}
                  />
                </View>
                <Animated.View
                  style={[
                    flashcardStyles.surface,
                    flashcardStyles.face,
                    frontFlipStyle,
                  ]}
                >
                  <FlashcardContent label="TERM" text={card.term} />
                </Animated.View>
                <Animated.View
                  style={[
                    flashcardStyles.surface,
                    flashcardStyles.face,
                    backFlipStyle,
                  ]}
                >
                  <FlashcardContent
                    label="DEFINITION"
                    text={card.definition}
                  />
                </Animated.View>
              </View>
            </Pressable>
            {flipped && (
              <View>
                <Text className="mb-2 mt-4 text-center text-sm font-bold text-[#51677C]">
                  How well did you recall it? (0–5)
                </Text>
                <View className="flex-row flex-wrap justify-center gap-2">
                  {[
                    ["0", "Blank"],
                    ["1", "Again"],
                    ["2", "Hard"],
                    ["3", "Okay"],
                    ["4", "Good"],
                    ["5", "Easy"],
                  ].map(([quality, label]) => (
                    <Pressable
                      key={quality}
                      onPress={() => {
                        void rateCard(Number(quality));
                      }}
                      className="min-w-[29%] rounded-xl bg-[#0B3270] px-3 py-3"
                    >
                      <Text className="text-center font-bold text-white">
                        {quality} · {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </View>
        )}

        {(mode === "Quiz" || mode === "Timed") && (
          <View>
            {mode === "Timed" && (
              <View className="mb-4 rounded-2xl bg-[#FFF4B8] px-4 py-3">
                <Text className="text-center text-lg font-extrabold text-[#24364A]">
                  {seconds > 0 ? `${seconds}s remaining` : "Time is up!"}
                </Text>
                <Text className="mt-1 text-center text-xs text-[#687F95]">
                  Leaving this screen is recorded for session integrity.
                </Text>
              </View>
            )}
            <Text className="mb-4 text-xl font-extrabold text-[#24364A]">
              {currentQuestion?.term}
            </Text>
            {quizOptions.map((answer) => {
              const correct = answer === currentQuestion?.definition;
              const picked = answer === selected;
              const color = selected
                ? correct
                  ? "border-[#73B77D] bg-[#D9F2DE]"
                  : picked
                    ? "border-[#C96B6B] bg-[#F5D6D6]"
                    : "border-[#D7E1E8] bg-white"
                : "border-[#D7E1E8] bg-white";
              return (
                <Pressable
                  key={answer}
                  disabled={
                    Boolean(selected) || (mode === "Timed" && seconds === 0)
                  }
                  onPress={() => {
                    void answerQuiz(answer);
                  }}
                  className={`mb-3 rounded-2xl border px-4 py-4 ${color}`}
                >
                  <Text className="text-base font-semibold text-[#24364A]">
                    {answer}
                  </Text>
                </Pressable>
              );
            })}
            {selected && (
              <View>
                <Text className="mb-2 text-center font-bold text-[#24364A]">
                  {selected === currentQuestion?.definition
                    ? "Correct!"
                    : `Incorrect. Answer: ${currentQuestion?.definition}`}
                </Text>
                <Pressable
                  onPress={advanceQuiz}
                  className="rounded-xl bg-[#0B3270] py-4"
                >
                  <Text className="text-center font-bold text-white">
                    Next question
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {mode === "Sequence" && (
          <View>
            <Text className="mb-2 text-xl font-extrabold text-[#24364A]">
              Restore the document order
            </Text>
            <Text className="mb-5 text-sm text-[#75879A]">
              Tap cards in the order they appeared in the imported material.
            </Text>
            <View className="mb-5 min-h-24 flex-row flex-wrap rounded-2xl border border-[#D7E1E8] bg-white p-3">
              {sequence.map((id, position) => {
                const item = cards.find((entry) => entry.id === id);
                return (
                  <Text
                    key={id}
                    className="mb-2 mr-2 rounded-lg bg-[#E5EAF0] px-3 py-2 text-sm font-bold text-[#24364A]"
                  >
                    {position + 1}. {item?.term}
                  </Text>
                );
              })}
            </View>
            {sequenceOrder.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => {
                  void addSequence(item.id);
                }}
                disabled={sequence.includes(item.id)}
                className={`mb-2 rounded-xl border px-4 py-3 ${sequence.includes(item.id) ? "border-[#AFC0CE] bg-[#DDE5EB]" : "border-[#D7E1E8] bg-white"}`}
              >
                <Text className="font-semibold text-[#24364A]">
                  {item.term}
                </Text>
              </Pressable>
            ))}
            {sequenceComplete && (
              <View
                className={`mt-4 rounded-xl px-4 py-4 ${sequenceCorrect ? "bg-[#D9F2DE]" : "bg-[#F5D6D6]"}`}
              >
                <Text className="text-center font-bold text-[#24364A]">
                  {sequenceCorrect
                    ? "Perfect sequence!"
                    : "Not quite. Reset and try again."}
                </Text>
                <Pressable
                  onPress={() => setSequence([])}
                  className="mt-3 rounded-xl bg-[#0B3270] py-3"
                >
                  <Text className="text-center font-bold text-white">
                    Try again
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {mode === "Matching" && (
          <View>
            <Text className="mb-4 text-xl font-extrabold text-[#24364A]">
              Match terms and definitions
            </Text>
            {matchFeedback && (
              <Text className="mb-3 text-center font-semibold text-[#51677C]">
                {matchFeedback}
              </Text>
            )}
            <View className="flex-row gap-3">
              <View className="flex-1">
                {matchingTerms.map((item) => (
                  <Pressable
                    key={`term-${item.id}`}
                    disabled={matched.includes(item.id)}
                    onPress={() => setLeftPick(item.id)}
                    className={`mb-3 rounded-xl border px-3 py-4 ${matched.includes(item.id) ? "border-[#73B77D] bg-[#D9F2DE]" : leftPick === item.id ? "border-[#0B3270] bg-[#E6ECF5]" : "border-[#D7E1E8] bg-white"}`}
                  >
                    <Text className="text-sm font-bold text-[#24364A]">
                      {item.term}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View className="flex-1">
                {matchingDefinitions.map((item) => (
                  <Pressable
                    key={`definition-${item.id}`}
                    disabled={matched.includes(item.id)}
                    onPress={() => {
                      void pickDefinition(item.id);
                    }}
                    className={`mb-3 rounded-xl border px-3 py-4 ${matched.includes(item.id) ? "border-[#73B77D] bg-[#D9F2DE]" : "border-[#D7E1E8] bg-white"}`}
                  >
                    <Text numberOfLines={4} className="text-xs text-[#24364A]">
                      {item.definition}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            {matched.length === matchingCards.length && (
              <Text className="mt-4 text-center text-lg font-extrabold text-[#3C7C48]">
                All pairs matched!
              </Text>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
