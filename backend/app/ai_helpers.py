from difflib import SequenceMatcher

KEYWORDS = {
    "Pothole": ["pothole", "hole in road", "road hole", "ಗುಂಡಿ", "ರಸ್ತೆ ಗುಂಡಿ"],
    "Streetlight": ["streetlight", "street light", "lamp", "light not working", "ಬೀದಿ ದೀಪ"],
    "Water Leakage": ["water leak", "leakage", "pipe burst", "water flowing", "ನೀರು ಸೋರಿಕೆ"],
    "Garbage": ["garbage", "trash", "waste", "dump", "ಕಸ"],
    "Damaged Road": ["damaged road", "broken road", "crack", "ರಸ್ತೆ ಹಾಳಾಗಿದೆ"],
    "Infrastructure": ["classroom", "bench", "building", "toilet", "college", "ಕಾಲೇಜು"],
}

DANGER_WORDS = ["accident", "danger", "injury", "flood", "open manhole", "electric", "ವಿದ್ಯುತ್", "ಅಪಾಯ"]

def classify_text(text: str) -> str:
    value = text.lower()
    for category, words in KEYWORDS.items():
        if any(word in value for word in words):
            return category
    return "Other"

def calculate_priority(category: str, description: str, report_count: int = 1) -> tuple[str, int]:
    score = 35
    if category in ("Pothole", "Damaged Road", "Water Leakage"):
        score += 20
    if category == "Streetlight":
        score += 12
    if any(word in description.lower() for word in DANGER_WORDS):
        score += 30
    score += min(max(report_count - 1, 0) * 5, 15)
    score = min(score, 100)
    level = "High" if score >= 70 else "Medium" if score >= 45 else "Low"
    return level, score

def similar(a: str, b: str) -> float:
    return SequenceMatcher(None, a.lower().strip(), b.lower().strip()).ratio()
