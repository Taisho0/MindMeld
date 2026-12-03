import { useState, useRef } from "react";
import { Pressable, View, Text, FlatList, useWindowDimensions, Image, TextInput, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {slides, Slide} from '../database/onboardingSlides';
import AsyncStorage from "@react-native-async-storage/async-storage";


interface OnBoardingProps{
    onComplete: (name: string) => void;
}

export default function OnBoarding({onComplete}: OnBoardingProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const {width, height} = useWindowDimensions();
    const [userName, setUserName] = useState('');
    const flatListRef = useRef<FlatList<Slide>>(null);

    const handleSkip = async () => {
        const defaultName = "Guest";

        await AsyncStorage.setItem('@onboarding_completed', 'true')
        await AsyncStorage.setItem('@user_display_name', defaultName)
        onComplete(defaultName);
    }

    const handleNext = async () => {
        const currentSlide = slides[currentIndex];

        if(currentSlide.isForm){
            const trimmedName =  userName.trim();
            if(!trimmedName){
                Alert.alert("Please enter your name to proceed.");
                return;
            }

            await AsyncStorage.setItem('@onboarding_completed', 'true');
            await AsyncStorage.setItem('@user_display_name', trimmedName);
            onComplete(trimmedName);
            return;
        }else{
            flatListRef.current?.scrollToIndex({index: currentIndex + 1});
        }
    }

    const handleViewableItemsChanged = ({viewableItems}: any) => {
        if(viewableItems.length > 0 && viewableItems != null){
            setCurrentIndex(viewableItems[0].index);
        }
    };

    const viewConfig = {viewAreaCoveragePercentThreshold: 50};

    const renderItem = ({item}: {item: Slide}) => (
        <View className="flex-1 items-center justify-start" style={{ width }}>
            <View className="w-full items-center justify-center overflow-hidden bg-[#EEF3F6]" style={{ height: Math.round(height * 0.42) }}>
                <Image
                    source={item.image}
                    resizeMode="cover"
                    className="w-full h-full"
                />
            </View>
            <View
                className="px-5 items-center w-full bg-[#EEF3F6]"
                style={item.isForm 
                    ? {
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: 20,
                        paddingTop: 16,
                        paddingBottom: 16,
                        zIndex: 20,
                    }
                    : {
                        paddingTop: 24,
                        paddingBottom: 24,
                    }
                }
            >
                <Text className="text-2xl font-bold color-prime-blue text-center mb-3">
                    {item.title}
                </Text>

                {item.isForm ? (
                    <View className="w-full mt-3 px-3">
                        <TextInput 
                            className="w-full h-14 border-[#D7E0E7] rounded-lg px-3 text-base text-[#24364A] bg-white"
                            style={{
                                borderWidth: 1.5,
                                elevation: 8,
                                shadowColor: "#24364A",
                                shadowOpacity: 0.16,
                                shadowRadius: 10,
                                shadowOffset: { width: 0, height: 4 },
                            }}
                            placeholder="Enter your name"
                            placeholderTextColor="#75879A"
                            value={userName}
                            onChangeText={setUserName}
                            autoCorrect={false}
                            maxLength={20}
                            returnKeyType="done"
                            onSubmitEditing={handleNext}
                            blurOnSubmit={true}
                        />
                    </View>
                ):(
                    <Text>{item.description}</Text>
                )}
            </View>
        </View>
    )

    return (
        <SafeAreaView className="flex-1 bg-[#EEF3F6]" edges={["top", "bottom"]}>
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                keyboardVerticalOffset={0}
            >
                <View className="h-14 justify-center items-end px-5 top-5">
                    {currentIndex < slides.length - 1 ? (
                        <Pressable onPress={handleSkip}>
                            <Text className="text-base text-prime-blue font-medium">Skip</Text>
                        </Pressable>
                    ):(
                        <View />
                    )}
                </View>

                <FlatList
                    data={slides}
                    renderItem={renderItem}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    bounces={false}
                    keyExtractor={(item) => item.id}
                    onViewableItemsChanged={handleViewableItemsChanged}
                    viewabilityConfig={viewConfig}
                    ref={flatListRef}
                    extraData={userName}
                    scrollEnabled={true}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    className="flex-1"
                />

                <View className="px-5 pb-8 items-center w-full">
                    <View className="flex-row h-8 justify-center items-center mb-5">
                        {slides.map((_, index) => (
                            <View
                                key={index}
                                className={`h-2 rounded-md mx-1 ${currentIndex === index ? 'bg-prime-blue w-5' : 'bg-[#D7E0E7] w-2'}`}
                            />
                        ))}
                    </View>
                    <Pressable className="bg-prime-blue py-4 rounded-[30px] w-full items-center" onPress={handleNext}>
                        <Text className="text-white text-base font-semibold">
                            {currentIndex === slides.length - 1 ? 'Get Started' : 'Next'}
                        </Text>
                    </Pressable>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}