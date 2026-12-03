import { Redirect, router } from "expo-router";
import OnBoarding from "./_onboarding";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Index() {
  const [viewedOnBoarding, setViewedOnBoarding] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkOnBoarding() {
      try {
        const value = await AsyncStorage.getItem("@onboarding_completed");
        setViewedOnBoarding(value === "true");
      } catch {
        setViewedOnBoarding(false);
      }
    }

    checkOnBoarding();
  }, []);

  if (viewedOnBoarding === null) return null;
  if (viewedOnBoarding) return <Redirect href="/tab-pages/home" />;

  return (
    <OnBoarding
      onComplete={() => router.replace("/tab-pages/home")}
    />
  );
}


