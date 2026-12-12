
import { View, Text, ScrollView, Pressable, Modal } from "react-native";
import { FAQ_DATA, FAQItem } from "../database/_faqData";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";
import Icon from "@react-native-vector-icons/ionicons";
import { router } from "expo-router"



interface FAQCardProps {
    item: FAQItem;
    isOpen: boolean;
    onToggle: (id: string) => void;
}



export default function FAQScreen() {
    const onClose = () => router.back();
    const [expandedID, setExpandedID] = useState<string | null>('null'); //this keeps all the answers close until clicked
    const handleToggle = (id: string) => {
        setExpandedID((prev) => (prev === id ? null : id));
    }
    
    return (
        <Modal 
            visible={true} 
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            {/* backdrop */}
            <View className="flex-1 bg-black/50 justify-end">
                <Pressable onPress={onClose}/>
                {/* pop up container */}
                <View className="h-[85%] bg-slate-50 rounded-t-3xl overflow-hidden">

                    <View className="px-5 pt-3 pb-4 bg-white border- border-slate-200">
                        <View className="w-10 h1.5 bg-slate-300 rounded-full self-center mb-3"/>

                        <View className="flex-row items-center justify-between">
                            <View>
                                <Text className="text-xl font-bold text-slate-900">
                                    Help and FAQ
                                </Text>
                                <Text className="text-xs mt-0.5 text-slate-500">
                                    Everything you need to know about MindMeld and how to use it.
                                </Text>
                            </View>
                            <Pressable
                                onPress={onClose}
                                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center active:bg-slate-200"
                            >
                                <Icon 
                                    name="close"
                                    size={24} 
                                    color="#000000" 
                                    />
                            </Pressable>
                        </View>
                    </View>
                    <ScrollView 
                        className="flex-1 px-4 pt-4"
                        contentContainerStyle={{paddingBottom: 32}}
                    >
                        {FAQ_DATA.map((item) => (
                            <FAQCard
                            key={item.id}
                            item={item}
                            isOpen={expandedID === item.id}
                            onToggle={handleToggle}
                            />
                        ))}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}


function FAQCard({item, isOpen, onToggle}: FAQCardProps) {
    return(
        <SafeAreaView className="mb-3 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <Pressable
                onPress={() => onToggle(item.id)} 
                className="p-4 flex-row items-center justify-between active:bg-slate-50">
                <View>
                    <Text className="text-xs font-semibold uppercase tracking-wider text-red mb-1">{item.category}</Text>
                    <Text className="text-base font-semibold text-slate-800">{item.question}</Text>
                </View>
                    
                <Text>
                    {isOpen ? '-' : '+'}
                </Text>
            </Pressable>
            {isOpen && (
                <View className="px-4 pb-4 border-t border-slate-100">
                    <Text className="text-sm leading-6 text-slate-600">{item.answer}</Text>
                </View>
            )}
        </SafeAreaView>
    );
}