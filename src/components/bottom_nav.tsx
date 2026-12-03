import Icon from "@react-native-vector-icons/feather";
import Icon2 from "@react-native-vector-icons/material-icons";
import {View, Pressable, Text} from "react-native";
import { router } from "expo-router";

const tabs =  [
    {key: "home", label: "Home", icon: <Icon name="home" size={24} color="#000000"/>},
    {key: "courses", label: "Courses", icon: <Icon name="book" size={24} color="#000000"/>},
    {key: "progress", label: "Progress", icon: <Icon2 name="auto-graph" size={24} color="#000000"/>},
    {key: "settings", label: "Settings", icon: <Icon name="user" size={24} color="#000000"/>},
    {key: "notes", label: "Notes", icon: <Icon name="edit-3" size={24} color="#000000"/>},
];

export default function BottomNav({state} : any) {
    const activeTab = state?.routes?.[state.index]?.name ?? "home";
    return(

        <View className="flex-row items-center justify-between bg-white border-t border-[#D7E0E7] px-[12px] pt-[8px] pb-14 w-full min-h-16 ">
            {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                
                return (
                    <Pressable 
                        key={tab.key}
                        className={`flex-1 items-center justify-center min-h-14 rounded-lg py-1 ${ isActive ? 'bg-[#e5eda4dd]' : 'bg-transparent' }`}
                        onPress={() => router.push(`/tab-pages/${tab.key}` as any)}
                    >
                        
                        <View className={`size-6 mb-1 ${isActive ? 'opacity-100' : 'opacity-50'}`}>
                            {tab.icon}
                        </View>
                        <Text className={`text-xs font-semibold ${isActive ? 'text-[#24364A]' : 'text-[#6C7D8F]'}`}>{tab.label}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}