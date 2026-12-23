import json
import os
import re
import subprocess
import sys

SCRATCH = r"C:\Users\ADMIN\.gemini\antigravity\brain\56cb937a-d76d-4aa9-b6b4-baaf68cd3841\scratch\bibles"
OUT_DIR = os.path.join(os.getcwd(), "public", "bibles")

LANG_REPOS = [
    ("te", "Telugu", "తెలుగు", "https://github.com/FreeBiblesIndia/Telugu_Bible.git"),
    ("kn", "Kannada", "ಕನ್ನಡ", "https://github.com/FreeBiblesIndia/Kannada_Bible.git"),
    ("ta", "Tamil", "தமிழ்", "https://github.com/FreeBiblesIndia/Tamil_Bible.git"),
    ("ml", "Malayalam", "മലയാളം", "https://github.com/FreeBiblesIndia/Malayalam_Bible.git"),
    ("hi", "Hindi", "हिन्दी", "https://github.com/FreeBiblesIndia/Hindi_Bible.git"),
]

# Canonical Protestant 66-book USFM IDs in exact order
CANONICAL_BOOKS = [
    "GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA",
    "1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO",
    "ECC", "SNG", "ISA", "JER", "LAM", "EZK", "DAN", "HOS", "JOL", "AMO",
    "OBA", "JON", "MIC", "NAM", "HAB", "ZEP", "HAG", "ZEC", "MAL",
    "MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH",
    "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS",
    "1PE", "2PE", "1JN", "2JN", "3JN", "JUD", "REV",
]

# Matches English Bible JSON abbreviations
BOOK_ABBREVS = {
    "GEN": "gn", "EXO": "ex", "LEV": "lv", "NUM": "nm", "DEU": "dt",
    "JOS": "js", "JDG": "jud", "RUT": "rt", "1SA": "1sm", "2SA": "2sm",
    "1KI": "1kgs", "2KI": "2kgs", "1CH": "1ch", "2CH": "2ch", "EZR": "ezr",
    "NEH": "ne", "EST": "et", "JOB": "job", "PSA": "ps", "PRO": "prv",
    "ECC": "ec", "SNG": "so", "ISA": "is", "JER": "jr", "LAM": "lm",
    "EZK": "ez", "DAN": "dn", "HOS": "ho", "JOL": "jl", "AMO": "am",
    "OBA": "ob", "JON": "jn", "MIC": "mi", "NAM": "na", "HAB": "hk",
    "ZEP": "zp", "HAG": "hg", "ZEC": "zc", "MAL": "ml",
    "MAT": "mt", "MRK": "mk", "LUK": "lk", "JHN": "jo", "ACT": "act",
    "ROM": "rm", "1CO": "1co", "2CO": "2co", "GAL": "gl", "EPH": "eph",
    "PHP": "ph", "COL": "cl", "1TH": "1ts", "2TH": "2ts", "1TI": "1tm",
    "2TI": "2tm", "TIT": "tt", "PHM": "phm", "HEB": "hb", "JAS": "jm",
    "1PE": "1pe", "2PE": "2pe", "1JN": "1jo", "2JN": "2jo", "3JN": "3jo",
    "JUD": "jd", "REV": "re",
}

def clean_usfm_text(text: str) -> str:
    # Remove footnotes \f ... \f* and cross-references \x ... \x*
    text = re.sub(r"\\f\b.*?\\f\*", "", text, flags=re.DOTALL)
    text = re.sub(r"\\x\b.*?\\x\*", "", text, flags=re.DOTALL)
    # Remove inline formatting pairs like \add ...\add*, \wj ...\wj*, \nd ...\nd* keeping inner text
    text = re.sub(r"\\[a-z0-9]+\*", "", text)
    # Remove Strong's / attribute pipe segments like |strong="H1234"
    text = re.sub(r"\|[^\s\\]+", "", text)
    # Remove remaining USFM tags (\p, \q1, \add, \it, \b, etc.)
    text = re.sub(r"\\[a-zA-Z0-9]+\s?", " ", text)
    # Collapse whitespace
    text = re.sub(r"\s+", " ", text).strip()
    return text

def parse_usfm(path: str):
    with open(path, "r", encoding="utf-8-sig", errors="replace") as f:
        raw = f.read()

    book_id = None
    book_name = None
    chapters = {}
    current_ch = None
    current_v = None
    in_content = False

    # Split into lines and process USFM markers carefully
    for line in raw.splitlines():
        line = line.strip()
        if not line:
            continue

        m_id = re.match(r"^\\id\s+([A-Z0-9]{3})", line)
        if m_id:
            book_id = m_id.group(1).upper()
            continue

        m_h = re.match(r"^\\(?:h|toc1|mt1?)\s+(.+)$", line)
        if m_h and not book_name:
            book_name = clean_usfm_text(m_h.group(1))
            continue

        m_c = re.match(r"^\\c\s+(\d+)", line)
        if m_c:
            current_ch = int(m_c.group(1))
            chapters.setdefault(current_ch, {})
            current_v = None
            in_content = True
            continue

        if not in_content or current_ch is None:
            continue

        # Skip section headings, introductions, and non-verse markers
        if re.match(r"^\\(?:s\d*|ms\d*|mr|r|d|sp|is\d*|ip|im|iot|io\d*|mt\d*|rem|ide|h|toc\d|cl)\b", line):
            current_v = None
            continue

        # Line may contain one or more \v markers
        if "\\v " in line:
            parts = re.split(r"\\v\s+(\d+(?:-\d+)?)\s+", line)
            prefix = parts[0]
            if prefix and current_v is not None:
                cleaned = clean_usfm_text(prefix)
                if cleaned:
                    chapters[current_ch][current_v] = (
                        chapters[current_ch].get(current_v, "") + " " + cleaned
                    ).strip()
            for i in range(1, len(parts), 2):
                v_raw = parts[i]
                v_text = parts[i + 1] if i + 1 < len(parts) else ""
                v_num = int(v_raw.split("-")[0])
                current_v = v_num
                cleaned = clean_usfm_text(v_text)
                if cleaned:
                    existing = chapters[current_ch].get(v_num, "")
                    chapters[current_ch][v_num] = (existing + " " + cleaned).strip() if existing else cleaned
        elif current_v is not None:
            # Continuation line (e.g., poetry \q1, \q2, \m, \pi)
            cleaned = clean_usfm_text(line)
            if cleaned:
                existing = chapters[current_ch].get(current_v, "")
                chapters[current_ch][current_v] = (existing + " " + cleaned).strip() if existing else cleaned

    if not book_id:
        return None

    # Convert chapters dict to ordered list of verse arrays (1-indexed -> 0-indexed)
    ch_list = []
    if chapters:
        max_ch = max(chapters.keys())
        for ch_num in range(1, max_ch + 1):
            vmap = chapters.get(ch_num, {})
            if not vmap:
                ch_list.append([])
                continue
            max_v = max(vmap.keys())
            verses = [vmap.get(v_num, "") for v_num in range(1, max_v + 1)]
            ch_list.append(verses)

    return {
        "id": book_id,
        "abbrev": BOOK_ABBREVS.get(book_id, book_id.lower()),
        "name": book_name or book_id,
        "chapters": ch_list,
    }

def main():
    os.makedirs(SCRATCH, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)

    for code, eng_name, native_name, repo_url in LANG_REPOS:
        repo_dir = os.path.join(SCRATCH, code)
        if not os.path.exists(repo_dir):
            print(f"[{code}] Cloning {repo_url}...")
            subprocess.run(
                ["git", "clone", "--depth", "1", repo_url, repo_dir],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        usfm_dir = os.path.join(repo_dir, "usfm")
        files = sorted(
            f for f in os.listdir(usfm_dir)
            if f.lower().endswith((".usfm", ".sfm"))
        )
        parsed = {}
        for fn in files:
            book = parse_usfm(os.path.join(usfm_dir, fn))
            if book and book["id"] in CANONICAL_BOOKS:
                parsed[book["id"]] = book

        ordered = []
        missing = []
        total_chapters = 0
        total_verses = 0
        for bid in CANONICAL_BOOKS:
            if bid not in parsed:
                missing.append(bid)
                continue
            b = parsed[bid]
            total_chapters += len(b["chapters"])
            for ch in b["chapters"]:
                total_verses += sum(1 for v in ch if v.strip())
            ordered.append(b)

        out_path = os.path.join(OUT_DIR, f"{code}.json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(ordered, f, ensure_ascii=False, separators=(",", ":"))

        size_mb = os.path.getsize(out_path) / (1024 * 1024)
        print(
            f"[{code}] {eng_name} ({native_name}): books={len(ordered)}/66, "
            f"chapters={total_chapters}, verses={total_verses}, size={size_mb:.2f}MB, missing={missing}"
        )

if __name__ == "__main__":
    main()
