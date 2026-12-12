import React from "react";
import {
  Text,
  View,
  Pressable,
  Alert,
  ScrollView,
  SafeAreaView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { exportBackup, importBackup } from "../../utils/study";
import * as FileSystem from "expo-file-system/legacy";

let DocumentPicker: typeof import("expo-document-picker") | undefined;

export default function SettingsScreen() {
  const handleResetOnboarding = () => {
    Alert.alert(
      "Reset App State?",
      "This will clear your saved name and send you back to the onboarding flow.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            try {
              // Remove the specific storage keys used in onboarding
              await AsyncStorage.removeItem("@onboarding_completed");
              await AsyncStorage.removeItem("@user_display_name");

              // Direct the user forcefully back to the root entry point
              router.replace("/");
            } catch {
              Alert.alert(
                "Error",
                "Could not clear app storage configuration.",
              );
            }
          },
        },
      ],
    );
  };

  const handleExportBackup = async () => {
    try {
      const uri = await exportBackup();
      const Sharing = await import("expo-sharing");
      await Sharing.shareAsync(uri, {
        UTI: "public.json",
        mimeType: "application/json",
      });
    } catch {
      Alert.alert(
        "Export failed",
        "This action requires a development build with sharing support.",
      );
    }
  };

  const handleRestoreBackup = async () => {
    try {
      DocumentPicker = await import("expo-document-picker");
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.length) return;
      const json = await FileSystem.readAsStringAsync(result.assets[0].uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      await importBackup(json);
      Alert.alert("Backup restored", "Your study modules have been restored.");
    } catch (error) {
      Alert.alert(
        "Restore failed",
        error instanceof Error
          ? error.message
          : "Choose a valid MindMeld JSON backup.",
      );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#EEF3F6]">
      <ScrollView
        contentContainerClassName="px-[18px] pb-8 pt-[18px]"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-2.5 flex-row items-start justify-between">
          <View>
            <Text className="text-[30px] font-extrabold tracking-tight text-[#24364A]">
              Settings
            </Text>
            <Text className="mt-1 text-[13px] text-[#75879A]">
              MindMeld • Offline ready
            </Text>
          </View>
          <Pressable
            className="size-[52px] items-center justify-center rounded-full bg-[#21354A]"
            onPress={() => router.push("/import-course" as any)}
          >
            <Text className="text-[28px] leading-[28px] text-white">＋</Text>
          </Pressable>
        </View>

        <Text className="mt-2 text-[30px] font-extrabold text-[#24364A]">
          Settings & data
        </Text>
        <Text className="mb-4 mt-1.5 text-[15px] text-[#6E7D90]">
          Manage your offline study data without an account.
        </Text>

        <View className="rounded-[18px] border border-[#DDE6EE] bg-[#F3F7FA] p-[18px]">
          <Text className="text-lg font-bold text-[#24364A]">
            Local data backup
          </Text>
          <Text className="mt-2 text-sm leading-5 text-[#687F95]">
            Save your decks, review schedules, and progress as a portable JSON
            file. Restore it on this or another device anytime.
          </Text>

          <Pressable
            className="mt-[18px] flex-row items-center rounded-[14px] border border-[#D5DFE8] bg-[#EFF4F7] px-3.5 py-3.5"
            onPress={handleExportBackup}
          >
            <Text className="w-9 text-center text-[30px] text-[#21354A]">
              ↓
            </Text>
            <View className="ml-2.5">
              <Text className="text-lg font-semibold text-[#24342A]">
                Export backup
              </Text>
              <Text className="mt-0.5 text-xs text-[#71839A]">
                Save as JSON file
              </Text>
            </View>
          </Pressable>

          <Pressable
            className="mt-[18px] flex-row items-center rounded-[14px] border border-[#D5DFE8] bg-[#EFF4F7] px-3.5 py-3.5"
            onPress={handleRestoreBackup}
          >
            <Text className="w-9 text-center text-[30px] text-[#21354A]">
              ↑
            </Text>
            <View className="ml-2.5">
              <Text className="text-lg font-semibold text-[#24364A]">
                Restore backup
              </Text>
              <Text className="mt-0.5 text-xs text-[#71839A]">
                Import a saved file
              </Text>
            </View>
          </Pressable>
        </View>

        <View className="mt-5 flex-row flex-wrap items-center rounded-2xl border border-[#DDE6EE] bg-[#F3F7FA] px-4 py-[18px]">
          <Text className="mr-2.5 text-base text-[#24364A]">✦</Text>
          <Text className="text-lg font-bold text-[#24364A]">100% offline</Text>
          <Text className="mt-2 w-full text-[13px] text-[#687F95]">
            MindMeld does not require a login and keeps study modules on this
            device.
          </Text>
        </View>

        <View className="mt-5 rounded-2xl border border-[#DDE6EE] bg-[#F3F7FA] p-4">
          <Text className="text-lg font-bold text-[#24364A]">
            Onboarding settings
          </Text>
          <Text className="mb-3 mt-1 text-sm text-[#75879A]">
            Reset the onboarding flow for testing.
          </Text>
          <Pressable
            className="rounded-xl bg-[#B94A48] px-4 py-3.5"
            onPress={handleResetOnboarding}
          >
            <Text className="text-center font-bold text-white">
              Reset Onboarding Flow
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
