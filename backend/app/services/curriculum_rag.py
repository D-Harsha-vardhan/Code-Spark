import collections
import math
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.learning import CurriculumChunk


def _clean_tokens(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]{2,}", text.lower()))


def chunk_document_text(text: str, chunk_size_words: int = 250) -> list[str]:
    """Split document text into clean contiguous chunks for RAG indexing."""
    words = text.split()
    if not words:
        return []
    chunks: list[str] = []
    for i in range(0, len(words), chunk_size_words):
        chunks.append(" ".join(words[i : i + chunk_size_words]))
    return chunks


def retrieve_curriculum_chunks(
    db: Session,
    query: str,
    subject_id: str | None = None,
    top_k: int = 3,
) -> list[tuple[CurriculumChunk, float]]:
    """Retrieve the most relevant approved curriculum chunks using term-frequency cosine similarity."""
    q_tokens = collections.Counter(re.findall(r"[a-z0-9]{2,}", query.lower()))
    if not q_tokens:
        return []

    stmt = select(CurriculumChunk)
    if subject_id:
        stmt = stmt.join(CurriculumChunk.document).where(
            CurriculumChunk.document.has(subject_id=subject_id)
        )
    chunks = db.scalars(stmt).all()
    if not chunks:
        return []

    scored: list[tuple[CurriculumChunk, float]] = []
    q_norm = math.sqrt(sum(v * v for v in q_tokens.values())) or 1.0

    for chunk in chunks:
        c_tokens = collections.Counter(re.findall(r"[a-z0-9]{2,}", chunk.content.lower()))
        if not c_tokens:
            continue
        c_norm = math.sqrt(sum(v * v for v in c_tokens.values())) or 1.0
        dot = sum(q_tokens[w] * c_tokens[w] for w in q_tokens if w in c_tokens)
        sim = dot / (q_norm * c_norm)
        if sim > 0.05:
            scored.append((chunk, round(sim, 4)))

    scored.sort(key=lambda x: x[1], reverse=True)
    return scored[:top_k]


def generate_rag_explanation(
    query: str,
    chunks: list[tuple[CurriculumChunk, float]],
) -> tuple[str, list[dict]]:
    """Synthesize a grounded explanation with explicit syllabus citations."""
    if not chunks:
        return (
            f"No approved curriculum material found directly matching '{query}'. "
            "Please consult your course textbook or reach out to your instructor.",
            [],
        )

    sources = [
        {
            "chunk_id": c.id,
            "title": c.title,
            "score": score,
            "snippet": c.content[:160] + "...",
        }
        for c, score in chunks
    ]

    primary_content = " ".join(c.content.strip() for c, _ in chunks)
    sentences = re.split(r"(?<=[.!?])\s+", primary_content)
    relevant_sentences = [
        s for s in sentences if any(tok in s.lower() for tok in _clean_tokens(query))
    ]
    summary_body = " ".join(relevant_sentences[:4]) or " ".join(sentences[:3])

    explanation = (
        f"Grounded Explanation (from {chunks[0][0].title}):\n\n"
        f"{summary_body}\n\n"
        f"References: Grounded across {len(chunks)} approved syllabus chunk(s)."
    )
    return explanation, sources

