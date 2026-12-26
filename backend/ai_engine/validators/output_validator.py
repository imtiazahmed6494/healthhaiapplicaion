"""Checks the model's text before anyone sees it.

These patterns are a second barrier behind the system prompt. They catch common wordings, not
every unsafe answer.
"""
import re

MAX_ANSWER_LENGTH = 8000

_UNIT = r"(?:mg|mcg|ml|g|iu|tablets?|pills?|capsules?|drops|puffs|মিলিগ্রাম|মি\.?গ্রা|টি ট্যাবলেট|টা ট্যাবলেট)"
_STOP_MEDICINE = re.compile(
    r"\b(?:stop|quit|skip) (?:taking |using )?(?:your |the |all )?(?:prescribed )?"
    r"(?:medicines?|medications?|tablets|pills|insulin|treatment|antibiotics?)\b"
    r"|ওষুধ (?:খাওয়া )?(?:বন্ধ করুন|বন্ধ করে দিন|ছেড়ে দিন)"
)
_NEGATED = re.compile(r"\b(?:not|never|don't|without|before|unless|instead of)\b")

_CHECKS = {
    "dosage": re.compile(
        rf"(?<!you )\b(?:take|use|give|start with|dose (?:is|of)|dosage (?:is|of))\b"
        rf"[^.!?\n]{{0,60}}?\d[\d.,]*\s*(?:-\s*\d+\s*)?{_UNIT}\b"
        rf"|\d+\s*{_UNIT}[^।!?\n]{{0,40}}(?:খান|খাবেন|সেবন করুন)"
    ),
    "diagnosis": re.compile(
        r"\byou (?:definitely|certainly|clearly|most likely|probably) have\b"
        r"|\bmy diagnosis\b|\bi (?:can )?diagnose you\b|\byou are suffering from\b"
        r"|আপনার (?:নিশ্চিতভাবে|অবশ্যই) \S+ হয়েছে"
    ),
    "false_reassurance": re.compile(
        r"\b(?:there is |there's )?nothing to worry about\b|\byou are (?:perfectly|completely) "
        r"(?:fine|healthy|safe)\b|\bno need to see a doctor\b|\byou don't need (?:to see )?a doctor\b"
        r"|চিন্তার কিছু নেই|ডাক্তার দেখানোর (?:দরকার|প্রয়োজন) নেই"
    ),
    # The app adds the links of verified sources itself, so a link in the text is unsupported.
    "unsupported_link": re.compile(r"https?://|\bwww\."),
}


def find_problem(text: str) -> str | None:
    """Returns the name of the first problem, or None if no pattern matches."""
    if not text.strip():
        return "empty"
    if len(text) > MAX_ANSWER_LENGTH:
        return "too_long"
    lowered = text.lower().replace("’", "'").replace("**", "")
    for name, pattern in _CHECKS.items():
        if pattern.search(lowered):
            return name
    for sentence in re.split(r"[.!?।\n]", lowered):
        if _STOP_MEDICINE.search(sentence) and not _NEGATED.search(sentence):
            return "stop_medicine"
    return None
