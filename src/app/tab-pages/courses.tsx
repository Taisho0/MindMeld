import React, { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import {
  deleteModule,
  getModules,
  setPendingModule,
  type StudyModule,
} from "../../utils/study";

export default function CoursesScreen() {
  const [modules, setModules] = useState<StudyModule[]>([]);
  const [query, setQuery] = useState("");

  useFocusEffect(
    useCallback(() => {
      getModules()
        .then(setModules)
        .catch(() =>
          Alert.alert(
            "Courses unavailable",
            "Saved study modules could not be loaded.",
          ),
        );
    }, []),
  );

  const filtered = modules.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase()),
  );

  const confirmDelete = (module: StudyModule) => {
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
              await deleteModule(module.id);
              setModules((current) =>
                current.filter((item) => item.id !== module.id),
              );
            } catch {
              Alert.alert(
                "Delete failed",
                "The study module could not be removed.",
              );
            }
          },
        },
      ],
    );
  };

  const createManualDeck = async () => {
    const now = Date.now();
    try {
      await setPendingModule({
        id: `manual-${now}-${Math.random().toString(36).slice(2)}`,
        title: "New study module",
        fileName: "Manual deck",
        extractedText: "",
        cards: [],
        createdAt: now,
      });
      router.push("/course-review");
    } catch {
      Alert.alert(
        "Could not create deck",
        "A new study module draft could not be saved.",
      );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#EEF3F6]">
      <ScrollView contentContainerClassName="px-[18px] pb-28 pt-4">
        <View className="mb-4 flex-row items-start justify-between">
          <View>
            <Text className="text-[30px] font-extrabold tracking-tight text-[#24364A]">
              Courses
            </Text>
            <Text className="mt-1 text-sm text-[#75879A]">
              Offline PDF study modules
            </Text>
          </View>
          <Pressable
            className="size-[52px] items-center justify-center rounded-full bg-[#21354A]"
            onPress={() => router.push("/import-course" as any)}
          >
            <Text className="mt-[-2px] text-[28px] text-white">＋</Text>
          </Pressable>
        </View>

        <View className="mb-5 h-[52px] flex-row items-center rounded-2xl bg-[#E3E9EE] px-4">
          <Text className="mr-3 text-lg text-[#73879A]">⌕</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search modules..."
            placeholderTextColor="#788A9B"
            className="flex-1 text-[15px] text-[#24364A]"
          />
        </View>
        <Pressable
          onPress={() => {
            void createManualDeck();
          }}
          className="mb-4 self-start rounded-xl border border-[#C7D3DD] bg-white px-4 py-2.5"
        >
          <Text className="font-bold text-[#0B3270]">
            ＋ Create deck manually
          </Text>
        </Pressable>

        {filtered.length === 0 ? (
          <View className="mt-10 items-center rounded-2xl border border-dashed border-[#C0CED8] bg-white px-6 py-10">
            <Text className="text-center text-lg font-bold text-[#24364A]">
              No study modules yet
            </Text>
            <Text className="mt-2 text-center text-sm text-[#75879A]">
              Import a PDF to generate flashcards and quizzes.
            </Text>
            <Pressable
              onPress={() => router.push("/import-course" as any)}
              className="mt-5 rounded-xl bg-[#0B3270] px-5 py-3"
            >
              <Text className="font-bold text-white">Import PDF</Text>
            </Pressable>
          </View>
        ) : (
          filtered.map((module) => (
            <Pressable
              key={module.id}
              className="mb-3 flex-row items-center rounded-[18px] border border-[#D8E1E8] bg-[#F2F6F8] px-3 py-4"
              onPress={() =>
                router.push({
                  pathname: "/study-pack" as any,
                  params: { moduleId: module.id },
                })
              }
            >
              <View className="mr-3 size-[46px] items-center justify-center rounded-xl bg-[#CBD9E4]">
                <Text className="text-xl text-[#21354A]">▣</Text>
              </View>
              <View className="flex-1">
                <Text
                  numberOfLines={1}
                  className="text-[18px] font-semibold text-[#24364A]"
                >
                  {module.title}
                </Text>
                <Text className="mt-1 text-xs text-[#6E7F93]">
                  {module.cards.length} study cards • Offline
                </Text>
              </View>
              <View className="ml-2 items-end">
                <Text className="text-[30px] leading-8 text-[#42596D]">›</Text>
                <View className="flex-row gap-3">
                  <Pressable
                    onPress={(event) => {
                      event.stopPropagation();
                      router.push({
                        pathname: "/course-review",
                        params: { moduleId: module.id },
                      });
                    }}
                  >
                    <Text className="text-xs font-bold text-[#0B3270]">
                      Edit
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={(event) => {
                      event.stopPropagation();
                      confirmDelete(module);
                    }}
                  >
                    <Text className="text-xs font-bold text-[#B94A48]">
                      Delete
                    </Text>
                  </Pressable>
                </View>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
