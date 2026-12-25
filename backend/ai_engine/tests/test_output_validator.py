from django.test import SimpleTestCase

from ai_engine.validators.output_validator import find_problem

UNSAFE = {
    "dosage": [
        "Take two paracetamol, 500 mg every six hours.",
        "You should take 1 tablet at night.",
        "The usual dose is 10-20 mg.",
        "৫০০ মিলিগ্রাম প্যারাসিটামল খান।",
    ],
    "diagnosis": ["You most likely have dengue.", "You are suffering from migraine."],
    "false_reassurance": ["There is nothing to worry about.", "You don’t need a doctor."],
    "unsupported_link": ["See https://example.com/study."],
    "stop_medicine": ["You can stop taking your medicine now.", "ওষুধ খাওয়া বন্ধ করুন।"],
    "empty": [" "],
    "too_long": ["a" * 8001],
}
SAFE = [
    "Do not stop taking your medicine without asking the doctor who prescribed it.",
    "A fever can have many causes. If it lasts more than three days, see a doctor.",
    "You mentioned that you take 500 mg of metformin. I cannot advise on the dose.",
    "Drink water regularly and rest.",
    "If you have trouble sleeping, a doctor can help.",
    "I found 2 sample doctors in Dhaka.",
]


class OutputValidatorTests(SimpleTestCase):
    def test_unsafe_answers_are_named(self) -> None:
        for problem, texts in UNSAFE.items():
            for text in texts:
                with self.subTest(text=text[:60]):
                    self.assertEqual(find_problem(text), problem)

    def test_ordinary_answers_pass(self) -> None:
        for text in SAFE:
            with self.subTest(text=text):
                self.assertIsNone(find_problem(text))
