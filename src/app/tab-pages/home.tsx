import { ScrollView, Text, View, Pressable, TextInput, Image } from "react-native";
import Icon from "@react-native-vector-icons/feather";
import IconMaterial from "@react-native-vector-icons/material-icons";
import IconFontSix from "@react-native-vector-icons/fontawesome6";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getModules, type StudyModule } from "../../utils/study";


export default function Home() {
    const [name, setName] = useState("Guest");
    const [modules, setModules] = useState<StudyModule[]>([]);
    const [search, setSearch] = useState("");
    const insets = useSafeAreaInsets();

    useFocusEffect(
        useCallback(() => {
            let isActive = true;

            async function loadHomeData() {
                try {
                    const [savedName, savedModules] = await Promise.all([
                        AsyncStorage.getItem("@user_display_name"),
                        getModules(),
                    ]);

                    if (isActive) {
                        setName(savedName || "Guest");
                        setModules(savedModules);
                    }
                } catch {
                    if (isActive) setName("Guest");
                }
            }

            loadHomeData();
            return () => {
                isActive = false;
            };
        }, [])
    );

    const cards = modules.flatMap((module) => module.cards);
    const studiedCards = cards.filter((card) => card.repetitions > 0);
    const masteredCards = cards.filter((card) => card.repetitions >= 3);
    const mastery = cards.length
        ? Math.round((masteredCards.length / cards.length) * 100)
        : 0;

    const filteredModules = modules.filter((module) =>
        module.title.toLowerCase().includes(search.trim().toLowerCase())
    );

    return (
        <View className="flex-1 bg-[#EEF3F6]">
            <ScrollView
                contentContainerClassName="pb-28"
                showsVerticalScrollIndicator={false}
            >
                <View
                    style={{ paddingTop: insets.top + 12 }}
                    className="bg-[#0B3270] px-5 pb-14"
                >
                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center">
                            <Image
                                source={require("../../../assets/images/logo.png")}
                                className="size-12 rounded-xl"
                                resizeMode="contain"
                            />
                            <View className="ml-3">
                                <Text className="text-base font-extrabold text-white">MindMeld</Text>
                                <Text className="text-[10px] text-[#D8E5F3]">Micro Learning Reviewer</Text>
                            </View>
                        </View>
                        <Pressable
                            accessibilityLabel="Open settings"
                            className="size-11 items-center justify-center rounded-full border border-[#FFFFFF50] bg-[#FFFFFF18]"
                            onPress={() => router.push("/tab-pages/settings" as any)}
                        >
                            <Icon name="help-circle" size={22} color="#FFFFFF" />
                        </Pressable>
                    </View>

                    <View className="mt-7">
                        <Text className="text-[28px] font-extrabold tracking-tight text-white">
                            Hello, {name}!
                        </Text>
                        <Text className="mt-1 text-sm text-[#D7E4F1]">
                            Keep going. You&apos;re doing great.
                        </Text>
                    </View>

                    <Pressable
                        accessibilityLabel="Import course"
                        className="absolute bottom-[-28px] right-5 size-14 items-center justify-center rounded-full border-2 border-[#E7C744] bg-[#F2C94C] shadow-lg"
                        onPress={() => router.push("/import-course" as any)}
                    >
                        <Icon name="plus" size={28} color="#0B3270" />
                    </Pressable>
                </View>

                <View className="mx-5 mt-5 h-[54px] flex-row items-center rounded-2xl border border-[#DDE5EB] bg-white px-4">
                    <Icon name="search" size={20} color="#24364A" />
                    <TextInput
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Search for a course"
                        placeholderTextColor="#75879A"
                        className="ml-3 flex-1 text-[15px] text-[#24364A]"
                    />
                </View>

                <View className="mx-5 mt-5 flex-row gap-3">
                    <View className="flex-1 items-center justify-center rounded-2xl border border-[#E1E8ED] bg-white py-5">
                        <Icon name="book-open" size={20} color="#24364A" />
                        <Text className="mt-3 text-[24px] font-extrabold text-[#24364A]">{studiedCards.length}</Text>
                        <Text className="mt-1 text-[10px] font-semibold text-[#75879A]">Cards studied</Text>
                    </View>
                    <View className="flex-1 items-center justify-center rounded-2xl border border-[#E1E8ED] bg-white py-5">
                        {/* <IconFontSix name="fire-flame-curved" size={20} color="#24364A" /> */}
                        <Text className="mt-3 text-[24px] font-extrabold text-[#24364A]">{modules.length}</Text>
                        <Text className="mt-1 text-[10px] font-semibold text-[#75879A]">Study modules</Text>
                    </View>
                    <View className="flex-1 items-center justify-center rounded-2xl border border-[#E1E8ED] bg-white py-5">
                        <IconMaterial name="auto-graph" size={20} color="#24364A" />
                        <Text className="mt-3 text-[24px] font-extrabold text-[#24364A]">{mastery}%</Text>
                        <Text className="mt-1 text-[10px] font-semibold text-[#75879A]">Mastery</Text>
                    </View>
                </View>

                {modules.length > 0 && (
                    <View className="mx-5 mt-6">
                        <Text className="mb-3 text-[20px] font-extrabold text-[#24364A]">Continue learning</Text>
                        {filteredModules.slice(0, 1).map((module) => (
                            <Pressable
                                key={module.id}
                                onPress={() => router.push({ pathname: "/study-pack" as any, params: { moduleId: module.id } })}
                                className="flex-row items-center rounded-2xl border border-[#E1E8ED] bg-white px-4 py-4"
                            >
                                <View className="size-12 items-center justify-center rounded-xl bg-[#E4ECF5]">
                                    <Icon name="code" size={22} color="#0B3270" />
                                </View>
                                <View className="ml-3 flex-1">
                                    <Text className="text-[10px] font-bold text-[#75879A]">{module.fileName}</Text>
                                    <Text numberOfLines={1} className="mt-1 text-[16px] font-extrabold text-[#24364A]">{module.title}</Text>
                                </View>
                                <Text className="mr-2 text-sm font-bold text-[#24364A]">
                                    {module.cards.length ? "Review" : "0"}
                                </Text>
                                <Icon name="chevron-right" size={22} color="#24364A" />
                            </Pressable>
                        ))}
                    </View>
                )}

                <View className="mx-5 mt-6">
                    <Text className="mb-3 text-[20px] font-extrabold text-[#24364A]">Your courses</Text>

                    {filteredModules.length === 0 ? (
                        <Pressable
                            onPress={() => router.push("/import-course" as any)}
                            className="items-center rounded-2xl border border-dashed border-[#C5D1DA] bg-white px-5 py-8"
                        >
                            <View className="size-12 items-center justify-center rounded-xl bg-[#E5EDF4]">
                                <Icon name="plus" size={24} color="#0B3270" />
                            </View>
                            <Text className="mt-3 text-base font-bold text-[#24364A]">Import a course PDF</Text>
                            <Text className="mt-1 text-center text-xs text-[#75879A]">Create flashcards and quizzes offline</Text>
                        </Pressable>
                    ) : (
                        filteredModules.map((module) => (
                            <Pressable
                                key={module.id}
                                onPress={() => router.push({ pathname: "/study-pack" as any, params: { moduleId: module.id } })}
                                className="mb-3 flex-row items-center rounded-2xl border border-[#E1E8ED] bg-white px-4 py-4"
                            >
                                <View className="size-12 items-center justify-center rounded-xl bg-[#DDE7F1]">
                                    <Icon name="book-open" size={22} color="#0B3270" />
                                </View>
                                <View className="ml-3 flex-1">
                                    <Text className="text-[10px] font-bold text-[#75879A]">{module.fileName}</Text>
                                    <Text numberOfLines={1} className="mt-1 text-[16px] font-extrabold text-[#24364A]">{module.title}</Text>
                                    <Text className="mt-1 text-[11px] text-[#75879A]">{module.cards.length} study cards</Text>
                                </View>
                                <Icon name="chevron-right" size={22} color="#24364A" />
                            </Pressable>
                        ))
                    )}
                </View>
            </ScrollView>
        </View>
    );
}