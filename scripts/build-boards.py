#!/usr/bin/env python3
"""
Builds ready-made Jeopardy! boards from the team's Wikipedia factoid database
and writes them to packages/frontend/src/lib/assets/boards.json, which the
frontend imports (src/lib/game/board.ts picks one board at random per game).

Data:   enwiki-20220501-pages-articles-multistream.classified.db
        (made by team-does-he-know/jeopardy-data-scraping, passes 1-5;
        downloaded automatically from that repo's GitHub release if missing)

Method: the hill-climbing approach from
        team-does-he-know/Jeopardy-connectionProcessor-HillClimbing
        (connectionProcessor.py):
          - pick 6 random categories
          - in each category, pick one factoid per difficulty 1-5
            (difficulty 1 -> $200 row ... difficulty 5 -> $1000 row)
          - hill-climb: repeatedly swap one factoid for another of the same
            category and difficulty, keeping the swap when the column's
            score improves. Score = for every pair of factoids, +shared answer
            tags, or -1 if they share none (so columns hang together).
        Additions here: random restarts start from a fresh random column,
        and a board never repeats the same answer entity (so one clue
        can't give away another).

Usage (from the repo root):
    python scripts/build-boards.py                    # 100 boards
    python scripts/build-boards.py --boards 250 --seed 7
    python scripts/build-boards.py --demo             # ONE board for the demo

--demo builds many candidate boards the same way (2000 by default) and keeps
the single board whose answers are the most recognizable and whose clues read
most clearly (see demo_score), so the demo always shows the same board.
"""
from __future__ import annotations

import argparse
import json
import math
import random
import re
import sqlite3
import sys
import urllib.request
from pathlib import Path

DB_NAME = "enwiki-20220501-pages-articles-multistream.classified.db"
DB_URL = (
    "https://github.com/team-does-he-know/jeopardy-data-scraping/releases/download/"
    f"classified-factoids-db-2022-05-01/{DB_NAME}"
)

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB = REPO_ROOT / "assets" / DB_NAME
DEFAULT_OUT = REPO_ROOT / "packages" / "frontend" / "src" / "lib" / "assets" / "boards.json"

NUM_CATEGORIES = 6
DIFFICULTIES = (1, 2, 3, 4, 5)  # one per row, top to bottom
RESTARTS = 20
GENERATIONS = 60


def ensure_database(path: Path) -> None:
    if path.is_file() and path.stat().st_size > 0:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    print(f"Downloading {DB_NAME} (~88 MB)...")
    tmp = path.with_suffix(".part")
    request = urllib.request.Request(DB_URL, headers={"User-Agent": "jeopardy-build-boards"})
    with urllib.request.urlopen(request) as response, open(tmp, "wb") as out:
        while chunk := response.read(1 << 20):
            out.write(chunk)
    tmp.replace(path)


class Factoids:
    """Everything the board builder needs, loaded into memory once."""

    def __init__(self, db_path: Path):
        con = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
        self.categories: dict[int, str] = dict(con.execute("SELECT id, title FROM categories"))

        self.info: dict[int, tuple[str, str, int, str]] = {}
        for fid, question, answer, difficulty, entity in con.execute(
            "SELECT id, question, answer, difficulty, question_entity FROM factoids"
        ):
            if question and answer and difficulty in DIFFICULTIES:
                self.info[fid] = (question.strip(), answer.strip(), difficulty, (entity or "").strip().lower())

        # (category, difficulty) -> factoid ids
        self.pool: dict[tuple[int, int], list[int]] = {}
        for fid, cid in con.execute("SELECT factoid_id, category_id FROM factoid_categories"):
            if fid in self.info and cid in self.categories:
                self.pool.setdefault((cid, self.info[fid][2]), []).append(fid)

        self.tags: dict[int, frozenset[int]] = {}
        tag_lists: dict[int, list[int]] = {}
        for fid, tid in con.execute("SELECT factoid_id, tag_id FROM factoid_tags"):
            tag_lists.setdefault(fid, []).append(tid)
        self.tags = {fid: frozenset(t) for fid, t in tag_lists.items()}
        con.close()

        # How many factoids name each answer entity: a rough "how well known" signal.
        self.entity_count: dict[str, int] = {}
        for _, _, _, entity in self.info.values():
            self.entity_count[entity] = self.entity_count.get(entity, 0) + 1

        # Only categories that have every difficulty can fill a full column.
        self.usable_categories = [
            cid for cid in self.categories if all(self.pool.get((cid, d)) for d in DIFFICULTIES)
        ]

    def entity(self, fid: int) -> str:
        return self.info[fid][3]


def score(column: list[int], data: Factoids) -> int:
    """connectionProcessor.evaluate: +shared tags per pair, -1 for pairs sharing none."""
    total = 0
    tag_sets = [data.tags.get(fid, frozenset()) for fid in column]
    for i in range(len(tag_sets)):
        for j in range(i + 1, len(tag_sets)):
            shared = len(tag_sets[i] & tag_sets[j])
            total += shared if shared else -1
    return total


def random_factoid(cid: int, difficulty: int, data: Factoids, rng: random.Random, banned: set[str]) -> int | None:
    candidates = data.pool[(cid, difficulty)]
    for _ in range(30):
        fid = rng.choice(candidates)
        if data.entity(fid) not in banned:
            return fid
    allowed = [fid for fid in candidates if data.entity(fid) not in banned]
    return rng.choice(allowed) if allowed else None


def random_column(cid: int, data: Factoids, rng: random.Random, banned: set[str]) -> list[int] | None:
    column: list[int] = []
    used = set(banned)
    for d in DIFFICULTIES:
        fid = random_factoid(cid, d, data, rng, used)
        if fid is None:
            return None
        column.append(fid)
        used.add(data.entity(fid))
    return column


def hill_climb(cid: int, data: Factoids, rng: random.Random, banned: set[str]) -> list[int] | None:
    best: list[int] | None = None
    best_score = float("-inf")
    for _ in range(RESTARTS):
        column = random_column(cid, data, rng, banned)
        if column is None:
            continue
        current = score(column, data)
        for _ in range(GENERATIONS):
            row = rng.randrange(len(column))
            others = {data.entity(f) for k, f in enumerate(column) if k != row} | banned
            replacement = random_factoid(cid, DIFFICULTIES[row], data, rng, others)
            if replacement is None:
                continue
            mutated = column.copy()
            mutated[row] = replacement
            mutated_score = score(mutated, data)
            if mutated_score > current:
                column, current = mutated, mutated_score
        if current > best_score:
            best, best_score = column, current
    return best


QUESTION_START = re.compile(r"^(Who|What|Where|When) (is|are|was|were) ", re.I)
VAGUE_CLUE = re.compile(r"\b(the|this) (game|series|film|album|character|show|platform)\.?$", re.I)
PROFANITY = re.compile(r"(shit|fuck|bitch|cunt|dick|pussy|bastard|damn|whore|slut|nigg|fag)", re.I)
# Answers that appear all over the data but are dull on a board (review sites etc.).
DULL_ENTITIES = {"metacritic", "famitsu", "ign", "gamespot", "gamerankings", "game machine",
                 "next generation", "computer gaming world", "gamepro", "electronic gaming monthly", "what is"}


def demo_score(board: dict, data: Factoids) -> float:
    """Higher = better for a live demo: well-known answers, clear clues, clean questions."""
    total = 0.0
    for category in board["categories"]:
        for f in category["factoids"]:
            clue, question = f["answer"], f["question"]
            entity = QUESTION_START.sub("", question).rstrip("?").strip().lower()
            if entity.startswith("the "):
                entity = entity[4:]
            popularity = data.entity_count.get(entity, 1)
            if entity in DULL_ENTITIES:
                total -= 6
            else:
                total += min(math.log2(popularity + 1), 5)  # capped so one giant doesn't dominate
            words = len(clue.split())
            if words < 6:
                total -= 3  # too short to make sense out of context
            if VAGUE_CLUE.search(clue):
                total -= 4  # "…for the game." without saying which game
            if not QUESTION_START.match(question):
                total -= 6  # not a clean "What is …?" response
            if re.search(r"\d", question):
                total -= 2  # dates and numbers are hard to type exactly
            if len(question) > 36:
                total -= 2
            if PROFANITY.search(clue + " " + question):
                total -= 100  # never on a classroom demo board
            if re.search(r"[^\x00-\x7f]", clue + question):
                total -= 1  # accents are hard to type during a demo
    return total


def build_board(data: Factoids, rng: random.Random) -> dict:
    while True:
        cats = rng.sample(data.usable_categories, NUM_CATEGORIES)
        banned: set[str] = set()
        columns = []
        for cid in cats:
            column = hill_climb(cid, data, rng, banned)
            if column is None:
                break
            banned |= {data.entity(f) for f in column}
            columns.append((cid, column))
        if len(columns) == NUM_CATEGORIES:
            break

    return {
        "categories": [
            {
                "title": data.categories[cid],
                "factoids": [
                    {
                        "answer": data.info[fid][1],  # the clue the host reads
                        "question": data.info[fid][0],  # what the player must respond
                    }
                    for fid in column
                ],
            }
            for cid, column in columns
        ]
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB, help="classified factoids SQLite file")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="JSON file to write")
    parser.add_argument("--boards", type=int, default=100, help="number of boards to build")
    parser.add_argument("--seed", type=int, default=None, help="random seed (for reproducible output)")
    parser.add_argument("--demo", action="store_true", help="write only the single best board, for the demo")
    parser.add_argument("--candidates", type=int, default=2000, help="boards to try in --demo mode")
    args = parser.parse_args()

    ensure_database(args.db)
    print(f"Loading {args.db.name}...")
    data = Factoids(args.db)
    print(
        f"{len(data.info):,} factoids, {len(data.usable_categories)} of "
        f"{len(data.categories)} categories have all 5 difficulties."
    )
    if len(data.usable_categories) < NUM_CATEGORIES:
        print("Not enough usable categories to build a board.", file=sys.stderr)
        return 1

    rng = random.Random(args.seed)
    boards = []
    if args.demo:
        best, best_score = None, float("-inf")
        for n in range(args.candidates):
            board = build_board(data, rng)
            s = demo_score(board, data)
            if s > best_score:
                best, best_score = board, s
            if (n + 1) % 250 == 0 or n + 1 == args.candidates:
                print(f"Tried {n + 1}/{args.candidates} boards (best score {best_score:.1f})")
        boards = [best]
        print("Demo board categories: " + "; ".join(c["title"] for c in best["categories"]))
    else:
        for n in range(args.boards):
            boards.append(build_board(data, rng))
            if (n + 1) % 10 == 0 or n + 1 == args.boards:
                print(f"Built {n + 1}/{args.boards} boards")

    args.out.parent.mkdir(parents=True, exist_ok=True)
    # Same shape as the hand-written boards.json: {"boards": [{"categories": [{"title", "factoids": [{"answer", "question"}]}]}]}
    payload = {"boards": boards}
    args.out.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
