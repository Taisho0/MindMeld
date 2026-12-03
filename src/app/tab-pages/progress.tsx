import React, { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle, type TextStyle } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { getModules, type StudyModule } from "../../utils/study";

export default function ProgressScreen() {
  const [modules, setModules] = useState<StudyModule[]>([]);

  useFocusEffect(useCallback(() => {
    getModules().then(setModules);
  }, []));

  const cards = modules.flatMap((module) => module.cards);
  const studied = cards.filter((card) => card.repetitions > 0);
  const mastered = studied.filter((card) => card.repetitions >= 3);
  const mastery = cards.length ? Math.round((mastered.length / cards.length) * 100) : 0;

  return (
    <SafeAreaProvider style={styles.screen as StyleProp<ViewStyle>}>
      <ScrollView contentContainerStyle={styles.content as StyleProp<ViewStyle>} showsVerticalScrollIndicator={false}> 
        <View style={styles.headerRow}>
          <Text style={styles.title}>Progress</Text>
          <Text style={styles.meta}>Calculated and stored on this device</Text>
        </View>

        <View style={styles.cardSection}>
          <Text style={styles.cardTitle}>Personal progress</Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{mastery}%</Text>
              <Text style={styles.statLabel}>Mastery</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{studied.length}</Text>
              <Text style={styles.statLabel}>Studied cards</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{modules.length}</Text>
              <Text style={styles.statLabel}>Modules</Text>
            </View>
          </View>
        </View>

        <View style={styles.courseProgressCard}>
          <Text style={styles.courseTitle}>Mastery by module</Text>
          {modules.length === 0 ? (
            <Text style={styles.courseSubtitle}>Import a PDF to begin tracking progress.</Text>
          ) : (
            modules.map((module) => {
              const total = module.cards.length;
              const masteredCount = module.cards.filter((card) => card.repetitions >= 3).length;
              const percent = total ? Math.round((masteredCount / total) * 100) : 0;
              return (
                <View key={module.id} style={styles.courseRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.courseCode}>{module.title}</Text>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${percent}%` }]} />
                    </View>
                  </View>
                  <Text style={styles.coursePercent}>{percent}%</Text>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create<{
  screen: ViewStyle;
  content: ViewStyle;
  headerRow: ViewStyle;
  title: TextStyle;
  meta: TextStyle;
  cardSection: ViewStyle;
  cardTitle: TextStyle;
  cardSubtitle: TextStyle;
  statsRow: ViewStyle;
  statCard: ViewStyle;
  statValue: TextStyle;
  statLabel: TextStyle;
  courseProgressCard: ViewStyle;
  courseTitle: TextStyle;
  courseSubtitle: TextStyle;
  courseRow: ViewStyle;
  courseCode: TextStyle;
  progressTrack: ViewStyle;
  progressFill: ViewStyle;
  coursePercent: TextStyle;
}>({
  screen: {
    flex: 1,
    backgroundColor: "#EEF3F6",
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 30,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 12,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: "#24364A",
    letterSpacing: -1,
  },
  meta: {
    color: "#75879A",
    fontSize: 12,
  },
  cardSection: {
    backgroundColor: "#F2F7FA",
    borderWidth: 1,
    borderColor: "#DAE3EA",
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#24364A",
  },
  cardSubtitle: {
    color: "#71849A",
    fontSize: 13,
    marginTop: 6,
    marginBottom: 18,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#E4EAF0",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontSize: 26,
    fontWeight: "800",
    color: "#24364A",
  },
  statLabel: {
    marginTop: 4,
    color: "#73869A",
    fontSize: 12,
    textAlign: "center",
  },
  courseProgressCard: {
    backgroundColor: "#F2F7FA",
    borderWidth: 1,
    borderColor: "#D9E2EA",
    borderRadius: 18,
    padding: 16,
  },
  courseTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#24364A",
  },
  courseSubtitle: {
    color: "#75879A",
    fontSize: 12,
    marginTop: 4,
    marginBottom: 14,
  },
  courseRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
  },
  courseCode: {
    fontSize: 14,
    color: "#24364A",
    fontWeight: "600",
    marginBottom: 8,
  },
  progressTrack: {
    width: "100%",
    height: 10,
    backgroundColor: "#D6DEE6",
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#2C4E6D",
    borderRadius: 999,
  },
  coursePercent: {
    color: "#24364A",
    fontWeight: "700",
    fontSize: 15,
    minWidth: 42,
    textAlign: "right",
  },
});
