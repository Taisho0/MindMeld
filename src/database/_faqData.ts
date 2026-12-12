export interface FAQItem {
    id: string;
    category: string;
    question: string;
    answer: string;
}

export const FAQ_DATA: FAQItem[] = [
    {
        id: '1',
        category: 'General',
        question: 'What is MindMeld and how does it work?',
        answer: 'MindMeld is an offline-first micro-learning mobile application that runs on Android and iOS. It converts your static PDF into bite-sized study decks. Allowing you to study through interactive recall activities.',
    },
    {
        id: '2',
        category: 'PDF import',
        question: 'What type of PDF\'s I can import?',
        answer: 'You can import PDF containg images or text\'s. However, password encrypted PDF\'s and lowly-quality scans  may require edits.',
    },
    {
        id: '3',
        category: 'Data & Security',
        question: 'How do I backuo or transfer any study data?',
        answer: 'Because there is no cloud sync, you can export your decks, schedules, and analytics as a JSON file from the settings sreen and import that file onto another supported device.',
    }
];