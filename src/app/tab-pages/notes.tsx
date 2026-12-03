import React, { useEffect, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

const NOTES_KEY = "@mindmeld_notes";

export default function NotesScreen() {
  const [note, setNote] = useState("");
  const [title, setTitle] = useState("");
  const [listening, setListening] = useState(false);
  const recognitionModule = useRef<any>(null);
  const speechSubscriptions = useRef<any[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(NOTES_KEY).then((saved) => {
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setTitle(parsed.title || "");
          setNote(parsed.note || "");
        } catch {}
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      speechSubscriptions.current.forEach((subscription) => subscription?.remove?.());
    };
  }, []);

  const saveNote = async () => {
    await AsyncStorage.setItem(NOTES_KEY, JSON.stringify({ title, note, updatedAt: Date.now() }));
    Alert.alert("Saved", "Your note is stored offline.");
  };

  const startListening = async () => {
    try {
      const speechRecognition = await import("expo-speech-recognition");
      recognitionModule.current = speechRecognition.ExpoSpeechRecognitionModule;
      const permission = await recognitionModule.current.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Microphone permission is required for dictation.");
        return;
      }

      speechSubscriptions.current.forEach((subscription) => subscription?.remove?.());
      speechSubscriptions.current = [
        recognitionModule.current.addListener("start", () => setListening(true)),
        recognitionModule.current.addListener("end", () => setListening(false)),
        recognitionModule.current.addListener("result", (event: any) => {
          const transcript = event.results?.[0]?.transcript;
          if (transcript) setNote((value) => `${value}${value ? " " : ""}${transcript}`);
        }),
        recognitionModule.current.addListener("error", (event: any) => {
          setListening(false);
          Alert.alert("Speech recognition", event.message || "Could not recognize speech.");
        }),
      ];

      recognitionModule.current.start({ lang: "en-US", interimResults: true, continuous: false });
    } catch {
      Alert.alert("Unavailable", "Speech recognition requires the MindMeld development build.");
    }
  };

  const stopListening = () => recognitionModule.current?.stop?.();

  const speakNote = async () => {
    if (!note.trim()) return;
    try {
      const Speech = await import("expo-speech");
      await Speech.stop();
      await Speech.speak(note, { language: "en-US", pitch: 1, rate: 0.95 });
    } catch {
      Alert.alert("Unavailable", "Text-to-speech requires the MindMeld development build.");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#EEF3F6]">
      <ScrollView contentContainerClassName="px-[18px] pb-28 pt-4">
        <Text className="text-[30px] font-extrabold tracking-tight text-[#24364A]">Notes</Text>
        <Text className="mt-1 mb-5 text-sm text-[#75879A]">Write, dictate, or listen offline</Text>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Note title"
          placeholderTextColor="#788A9B"
          className="mb-3 rounded-2xl border border-[#D7E1E8] bg-white px-4 py-4 text-lg font-bold text-[#24364A]"
        />
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Start typing or use your microphone..."
          placeholderTextColor="#788A9B"
          multiline
          textAlignVertical="top"
          className="min-h-[340px] rounded-2xl border border-[#D7E1E8] bg-white px-4 py-4 text-base leading-6 text-[#24364A]"
        />

        <View className="mt-4 flex-row gap-3">
          <Pressable onPress={listening ? stopListening : startListening} className={`flex-1 rounded-2xl py-4 ${listening ? "bg-[#C96B6B]" : "bg-white border border-[#D7E1E8]"}`}>
            <Text className={`text-center font-bold ${listening ? "text-white" : "text-[#24364A]"}`}>{listening ? "Stop listening" : "Dictate"}</Text>
          </Pressable>
          <Pressable onPress={speakNote} className="flex-1 rounded-2xl border border-[#D7E1E8] bg-white py-4">
            <Text className="text-center font-bold text-[#24364A]">Listen</Text>
          </Pressable>
        </View>

        <Pressable onPress={saveNote} className="mt-4 rounded-2xl bg-[#0B3270] py-4">
          <Text className="text-center font-bold text-white">Save note</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
