import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, SafeAreaView, Text, View } from "react-native";

export default function CourseReviewScreen() {
  const [flipped, setFlipped] = useState(false);

  return (
    <SafeAreaView className="flex-1 bg-[#EEF3F6] pt-2.5">
      <View className="mb-3 flex-row items-center justify-between px-[18px]">
        <Pressable onPress={() => router.back()}>
          <Text className="text-base font-semibold text-[#24364A]">‹ Exit</Text>
        </Pressable>
        <Text className="text-[15px] font-semibold text-[#6B7D90]">4 of 12</Text>
      </View>

      <View className="mx-[18px] mb-7 h-2.5 overflow-hidden rounded-full bg-[#D9E1E7]">
        <View className="h-full w-[33%] rounded-full bg-[#2B4E6C]" />
      </View>

      <Pressable className="flex-1 justify-center px-[18px]" onPress={() => setFlipped((current) => !current)}>
        <View className="min-h-[310px] items-center justify-center rounded-[18px] border border-[#D9E1E7] bg-[#F3F7FA] px-5 py-[18px]">
          <Text className="mb-7 text-lg font-bold uppercase tracking-[1.5px] text-[#5B7588]">
            {flipped ? "ANSWER" : "CONCEPT"}
          </Text>
          <Text className="max-w-[420px] text-center text-[34px] font-extrabold leading-[42px] tracking-tight text-[#24364A]">
            {flipped
              ? "A binary tree is a hierarchical data structure where each node has at most two children."
              : "What is a Binary Tree?"}
          </Text>
          <Text className="mt-7 text-sm font-medium text-[#6E7F93]">
            {flipped ? "Tap to hide" : "Tap to flip"}
          </Text>
        </View>
      </Pressable>
    </SafeAreaView>
  );
}
