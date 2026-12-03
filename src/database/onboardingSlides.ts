export interface Slide {
    id: string;
    title: string;
    description: string;
    image: any;
    isForm?: boolean; // toggled to capture text input
}

export const slides: Slide[] = [
    {
        id: '1',
        title: 'Welcome!',
        description: 'Let\'s set up your profile.',
        image: require('../../assets/images/slide1.jpg'),
    },
    {
        id: '2',
        title: 'Stay Notified',
        description: 'Get customizable focus reminders and alerts so you never miss your targets.',
        image: require('../../assets/images/slide2.jpg'),
    },
    {
        id: '3',
        title: 'What\'s your name?',
        description: 'Please enter your name below to personalize your setup experience.',
        image: require('../../assets/images/slide3.jpg'),
        isForm: true, // This slide will have a text input for the user to enter their name
    }
];