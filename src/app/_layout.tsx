import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import {useEffect, useState} from "react";
// @ts-ignore -- CSS side-effect imports are handled by the bundler.
import "../../global.css";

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

  return (
    <Stack screenOptions={{ 
      headerShown: false ,
      contentStyle: { backgroundColor: "#FDB913" },
    }}>

      <Stack.Screen name="tab-pages"/>
      <Stack.Screen name="import-course" 
        options={{
          presentation: "modal",
        }}  
      />
      <Stack.Screen name="study-pack"/>
      <Stack.Screen name="course-review"/>

    </Stack>
  );
}
