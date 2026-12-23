import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import {
  createCards,
  extractPdfText,
  setPendingModule,
  type StudyModule,
} from "../utils/study";
import type { DocumentPickerAsset } from "expo-document-picker";

function validatePdf(fileName: string, fileContent = "") {
  return {
    valid:
      fileName.toLowerCase().endsWith(".pdf") &&
      fileContent.trim().length >= 20,
    message:
      fileContent.trim().length >= 20
        ? "This PDF was extracted successfully and is ready to review."
        : "No readable text or OCR text was found. Check that the PDF is not password protected.",
  };
}

export default function ImportCourseScreen() {
  const [selectedFile, setSelectedFile] = useState<DocumentPickerAsset | null>(
    null,
  );
  const [validation, setValidation] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);

  //! for removing the file imported
  const clearSelectedFile = () => {
    setSelectedFile(null);
    setValidation(null);
  };

  const pickPdf = async () => {
    let DocumentPicker: typeof import("expo-document-picker");
    try {
      DocumentPicker = await import("expo-document-picker");
    } catch {
      setValidation({
        valid: false,
        message:
          "PDF import requires an installed development build. Restart the app using expo run:android or expo run:ios.",
      });
      return;
    }

    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    const asset = result.assets[0];
    const fileName = asset.name || "study-module.pdf";

    setIsExtracting(true);

    let pdfText = "";
    try {
      pdfText = await extractPdfText(asset.uri);
    } catch (error) {
      setIsExtracting(false);
      setSelectedFile(asset);
      setValidation({
        valid: false,
        message: `This PDF could not be read. ${
          error instanceof Error
            ? error.message
            : "Check that it is not password protected or damaged."
        }`,
      });
      return;
    }

    setIsExtracting(false);
    const check = validatePdf(fileName, pdfText);
    setSelectedFile(asset);
    setValidation(check);

    if (!check.valid) return;

    const cards = createCards(pdfText);
    const module: StudyModule = {
      id: `${Date.now()}-${fileName}`,
      title: fileName.replace(/\.pdf$/i, ""),
      fileName,
      extractedText: pdfText,
      cards,
      createdAt: Date.now(),
    };

    try {
      await setPendingModule(module);
      router.replace("/course-review");
    } catch {
      Alert.alert(
        "Import failed",
        "The extracted study draft could not be saved for review.",
      );
    }
  };

  return (
    <View className="flex-1 justify-center bg-black/30">
      <Pressable className="absolute inset-0" onPress={() => router.back()} />
      <ScrollView
        className="mx-[18px] max-h-[90%] rounded-[18px] border border-[#D7E1E8] bg-[#F2F6F8]"
        contentContainerClassName="px-[18px] pb-6 pt-[18px]"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          className="absolute right-[18px] top-[18px] z-10 size-7 items-center justify-center"
          onPress={() => router.back()}
        >
          <Text className="text-[30px] leading-[30px] text-[#25364A]">×</Text>
        </Pressable>

        <Text className="mt-2 text-[22px] font-bold text-[#24364A]">
          Import course module
        </Text>
        <Text className="mb-4 mt-1 text-[13px] text-[#6E7F93]">
          Select a PDF from your device
        </Text>

        <Pressable
          className="items-center justify-center rounded-2xl border-2 border-dashed border-[#B8C6D3] bg-white/20 py-8"
          onPress={pickPdf}
          disabled={isExtracting}
        >
          <View className="mb-3 size-[62px] items-center justify-center rounded-xl bg-[#E8EEF3]">
            <Text className="text-[34px] text-[#24364A]">▣</Text>
          </View>
          <Text className="text-lg font-semibold text-[#24364A]">
            {isExtracting ? "Extracting PDF..." : "Import PDF File"}
          </Text>
          <Text className="mt-1 text-[13px] text-[#75879A]">
            Text PDFs and scanned image PDFs
          </Text>
        </Pressable>

        {selectedFile && (
          <View className="mt-3.5 rounded-xl bg-[#E9F0F5] p-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-bold uppercase tracking-[0.8px] text-[#5C7288]">
                Selected file
              </Text>
              <Pressable
                accessibilityLabel="Remove selected file"
                onPress={clearSelectedFile}
                className="size-[26px] items-center justify-center rounded-full bg-[#DDE6ED]"
              >
                <Text className="text-[22px] font-bold leading-[22px] text-[#24364A]">
                  ×
                </Text>
              </Pressable>
            </View>
            <Text className="mt-1.5 text-[15px] font-semibold text-[#24364A]">
              {selectedFile.name}
            </Text>
          </View>
        )}

        {validation && (
          <View
            className={`mt-3.5 rounded-xl border px-3.5 py-3 ${validation.valid ? "border-[#BCE4C8] bg-[#EAF7EE]" : "border-[#F2C8A8] bg-[#FEF1E8]"}`}
          >
            <Text className="text-[13px] leading-5 text-[#24364A]">
              {validation.message}
            </Text>
          </View>
        )}

        <Text className="mt-5 text-[13px] text-[#6080A2]">
          ✦ Extracted Text and image-based PDFs are converted
          into study cards on this device.
        </Text>
      </ScrollView>
    </View>
  );
}
