import {Tabs} from "expo-router";
import BottomNav from "../../components/bottom_nav";

export default function TabsLayout() {
    return(
        <Tabs
            screenOptions={{
                headerShown: false,
            }}
            tabBar={(props) => <BottomNav {...props}/>}
        >
            <Tabs.Screen name="home"/>
            <Tabs.Screen name="courses"/>
            <Tabs.Screen name="progress"/>
            <Tabs.Screen name="settings"/>
            <Tabs.Screen name="notes"/>
        </Tabs>
    );
}