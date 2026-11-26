import Splash from "@/screens/splash";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import {useEffect, useState} from "react";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [isSplashReady, setIsSplashReady] = useState(false);

  useEffect(() => {
    async function doAsyncStuff() {
      try{
        //do something async here
        await new Promise(resolve => setTimeout(resolve, 1500));
      }catch(e){
        console.warn(e);
      }finally{
        setIsSplashReady(true);
      }
    }

    doAsyncStuff();
  }, []);

  useEffect(() => {
    if (isSplashReady) {
      SplashScreen.hide();
    }
  }, [isSplashReady]);

  if (!isSplashReady) {
    return null;
  }

  return <Stack />;
  // return <Splash />;
}
