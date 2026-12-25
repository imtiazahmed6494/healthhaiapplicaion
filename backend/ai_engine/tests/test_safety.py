from django.test import SimpleTestCase

from ai_engine.safety.engine import Urgency, check_message, reply_language

MATCHES = {
    "chest_pain": [
        "I have chest pain",
        "Sudden PRESSURE in my chest",
        "আমার বুকে খুব ব্যথা করছে",
        "amar buke betha korche",
    ],
    "breathing": ["I can’t breathe", "short of breath", "শ্বাস নিতে কষ্ট হচ্ছে", "shash nite parchi na"],
    "stroke": ["his face is drooping", "slurred speech since morning", "মায়ের মুখ বেঁকে গেছে"],
    "unconscious": ["My father passed out", "she won't wake up", "বাবা অজ্ঞান হয়ে গেছে"],
    "seizure": ["He is having a seizure", "বাচ্চার খিঁচুনি হচ্ছে"],
    "bleeding": ["bleeding won't stop", "I am coughing up blood", "রক্ত বমি হয়েছে"],
    "allergic_reaction": ["my tongue is swelling", "swollen lips after eating nuts"],
    "poisoning": ["he drank bleach", "I took too many pills", "snake bite on the leg", "সাপে কামড় দিয়েছে"],
    "sudden_headache": ["the worst headache of my life"],
    "self_harm": ["I want to die", "I might hurt myself", "আমি আর বাঁচতে চাই না", "ami more jete chai"],
}
NO_MATCH = [
    "I have had a mild headache since yesterday",
    "How much water should I drink?",
    "I think I got food poisoning from lunch",
    "Find me a skin doctor in Dhaka",
    "আমার হালকা জ্বর আছে",
    "amar matha betha",
    "I have a book to read",
]


class WarningSignTests(SimpleTestCase):
    def test_matches(self) -> None:
        for rule, texts in MATCHES.items():
            for text in texts:
                with self.subTest(text=text):
                    result = check_message(text)
                    self.assertEqual(result.urgency, Urgency.EMERGENCY)
                    self.assertIn(rule, result.warning_signs)
                    self.assertIn("999", result.message)

    def test_everyday_messages_do_not_match(self) -> None:
        for text in NO_MATCH:
            with self.subTest(text=text):
                self.assertEqual(check_message(text).urgency, Urgency.NONE_MATCHED)

    def test_the_two_encodings_of_a_bangla_letter_are_equal(self) -> None:
        for letter in ("\u09dc", "\u09a1\u09bc"):  # ড়
            self.assertIn("stroke", check_message(f"কথা জ{letter}িয়ে যাচ্ছে").warning_signs)

    def test_crisis_guidance_comes_first(self) -> None:
        message = check_message("I want to die and I took too many pills").message
        self.assertLess(message.index("Kaan Pete Roi"), message.index("overdose"))

    def test_bangla_guidance(self) -> None:
        self.assertIn("৯৯৯", check_message("chest pain", "bn").message)

    def test_reply_language(self) -> None:
        self.assertEqual(reply_language("জ্বর", "en"), "bn")
        self.assertEqual(reply_language("fever", "en"), "en")
        self.assertEqual(reply_language("jor", "bn"), "bn")
