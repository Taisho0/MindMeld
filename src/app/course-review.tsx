import React, { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  clearPendingModule,
  getModules,
  getPendingModule,
  saveModule,
  setPendingModule,
  type StudyModule,
} from "../utils/study";

export default function CourseReviewScreen() {
  const { moduleId } = useLocalSearchParams<{ moduleId?: string }>();
  const [module, setModule] = useState<StudyModule | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (moduleId
      ? getModules().then(
          (modules) => modules.find((item) => item.id === moduleId) || null,
        )
      : getPendingModule()
    )
      .then((draft) => {
        if (active) setModule(draft);
      })
      .catch(() => {
        if (active)
          Alert.alert(
            "Draft unavailable",
            "Import the PDF again to review its cards.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [moduleId]);

  const updateModule = (next: StudyModule) => {
    setModule(next);
    if (!moduleId) {
      void setPendingModule(next).catch(() => {
        Alert.alert(
          "Draft not saved",
          "Your latest edits could not be saved locally.",
        );
      });
    }
  };

  const saveReviewedModule = async () => {
    if (!module) return;
    const cards = module.cards
      .map((card) => ({
        ...card,
        term: card.term.trim(),
        definition: card.definition.trim(),
      }))
      .filter((card) => card.term.length > 0 && card.definition.length > 0);
    if (cards.length === 0) {
      Alert.alert(
        "Add a study card",
        "A module needs at least one card with a term and definition.",
      );
      return;
    }

    setSaving(true);
    try {
      const reviewed = {
        ...module,
        title: module.title.trim() || "Untitled module",
        cards,
      };
      await saveModule(reviewed);
      if (!moduleId) await clearPendingModule();
      router.replace({
        pathname: "/study-pack",
        params: { moduleId: reviewed.id },
      });
    } catch {
      Alert.alert(
        "Save failed",
        "The reviewed study module could not be saved on this device.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading || !module) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#EEF3F6] px-6">
        <Text className="text-center text-base font-semibold text-[#24364A]">
          {loading
            ? "Loading extracted cards..."
            : "No study draft is ready for review."}
        </Text>
        {!loading && (
          <Pressable
            onPress={() => router.replace("/import-course")}
            className="mt-4 rounded-xl bg-[#0B3270] px-5 py-3"
          >
            <Text className="font-bold text-white">Import a PDF</Text>
          </Pressable>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#EEF3F6]">
      <View className="flex-row items-center justify-between px-5 py-3">
        <Pressable onPress={() => router.back()} className="rounded-lg py-2">
          <Text className="font-bold text-[#24364A]">‹ Back</Text>
        </Pressable>
        <Text className="text-sm font-bold text-[#6B7D90]">
          {module.cards.length} candidate cards
        </Text>
      </View>
      <ScrollView contentContainerClassName="px-5 pb-10">
        <Text className="text-2xl font-extrabold text-[#24364A]">
          Review your study deck
        </Text>
        <Text className="mb-4 mt-1 text-sm leading-5 text-[#75879A]">
          Edit or remove extracted cards before saving. You can also add cards
          manually.
        </Text>
        <Text className="mb-1 text-xs font-bold uppercase tracking-wider text-[#687F95]">
          Module title
        </Text>
        <TextInput
          value={module.title}
          onChangeText={(title) => updateModule({ ...module, title })}
          placeholder="Module title"
          className="mb-4 rounded-xl border border-[#D7E1E8] bg-white px-4 py-3 text-base font-semibold text-[#24364A]"
        />

        {module.cards.map((card, index) => (
          <View
            key={card.id}
            className="mb-3 rounded-2xl border border-[#D7E1E8] bg-white p-4"
          >
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-xs font-bold uppercase tracking-wider text-[#75879A]">
                Card {index + 1}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete card ${index + 1}`}
                onPress={() =>
                  updateModule({
                    ...module,
                    cards: module.cards.filter((item) => item.id !== card.id),
                  })
                }
              >
                <Text className="font-bold text-[#B94A48]">Remove</Text>
              </Pressable>
            </View>
            <TextInput
              value={card.term}
              onChangeText={(term) =>
                updateModule({
                  ...module,
                  cards: module.cards.map((item) =>
                    item.id === card.id ? { ...item, term } : item,
                  ),
                })
              }
              placeholder="Term or question"
              className="mb-2 rounded-xl bg-[#F3F7FA] px-3 py-3 font-semibold text-[#24364A]"
            />
            <TextInput
              value={card.definition}
              onChangeText={(definition) =>
                updateModule({
                  ...module,
                  cards: module.cards.map((item) =>
                    item.id === card.id ? { ...item, definition } : item,
                  ),
                })
              }
              placeholder="Definition or answer"
              multiline
              textAlignVertical="top"
              className="min-h-20 rounded-xl bg-[#F3F7FA] px-3 py-3 text-[#24364A]"
            />
          </View>
        ))}

        <Pressable
          onPress={() =>
            updateModule({
              ...module,
              cards: [
                ...module.cards,
                {
                  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
                  term: "",
                  definition: "",
                  interval: 0,
                  repetitions: 0,
                  ease: 2.5,
                  dueAt: Date.now(),
                },
              ],
            })
          }
          className="mb-5 rounded-xl border border-dashed border-[#9EB0BF] bg-white py-4"
        >
          <Text className="text-center font-bold text-[#24364A]">
            ＋ Add a card manually
          </Text>
        </Pressable>

        <Pressable
          onPress={saveReviewedModule}
          disabled={saving}
          className="rounded-xl bg-[#0B3270] py-4"
        >
          <Text className="text-center font-bold text-white">
            {saving ? "Saving..." : "Save reviewed deck"}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
