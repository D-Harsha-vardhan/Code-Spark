import collections
from dataclasses import dataclass
import math
import re

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity

    HAS_SKLEARN = True
except ImportError:
    HAS_SKLEARN = False

from app.schemas.grading import (
    BenchmarkQuestionResult,
    BenchmarkResponse,
    BenchmarkSampleIn,
)


@dataclass
class QuestionGradeOutput:
    recognized_concepts: list[str]
    missing_concepts: list[str]
    suggested_marks: float
    explanation: str
    feedback: str
    confidence: float
    review_warning: str | None


def _normalize_tokens(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]{2,}", text.lower()))


def _concept_present(concept: str, answer_lower: str, answer_tokens: set[str]) -> bool:
    c_lower = concept.lower().strip()
    if not c_lower:
        return False
    if c_lower in answer_lower:
        return True
    c_tokens = _normalize_tokens(c_lower)
    if not c_tokens:
        return False
    overlap = len(c_tokens & answer_tokens) / len(c_tokens)
    return overlap >= 0.7


def _semantic_similarity(student_answer: str, reference_text: str) -> float:
    if not student_answer.strip() or not reference_text.strip():
        return 0.0

    if HAS_SKLEARN:
        try:
            vectorizer = TfidfVectorizer(stop_words="english")
            matrix = vectorizer.fit_transform([student_answer, reference_text])
            sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
            return max(0.0, min(1.0, sim))
        except ValueError:
            pass

    # Pure Python exact TF cosine similarity fallback
    tf_a = collections.Counter(re.findall(r"[a-z0-9]{2,}", student_answer.lower()))
    tf_b = collections.Counter(re.findall(r"[a-z0-9]{2,}", reference_text.lower()))
    if not tf_a or not tf_b:
        return 0.0
    all_words = set(tf_a.keys()) | set(tf_b.keys())
    dot = sum(tf_a.get(w, 0) * tf_b.get(w, 0) for w in all_words)
    norm_a = math.sqrt(sum(v * v for v in tf_a.values()))
    norm_b = math.sqrt(sum(v * v for v in tf_b.values()))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return max(0.0, min(1.0, dot / (norm_a * norm_b)))


def evaluate_question_answer(
    *,
    extracted_answer: str,
    max_marks: float,
    expected_concepts: list[str],
    rubric_criteria: list[dict],
    reference_answer: str | None,
    ocr_confidence: float | None = None,
) -> QuestionGradeOutput:
    """Evaluate a student's subjective answer using rubric criteria and semantic matching."""
    cleaned = extracted_answer.strip()
    if not cleaned:
        return QuestionGradeOutput(
            recognized_concepts=[],
            missing_concepts=list(expected_concepts),
            suggested_marks=0.0,
            explanation="No answer text was extracted for this question.",
            feedback="Please ensure the response for this question is legible and included.",
            confidence=0.35,
            review_warning="Empty extracted answer — teacher review required before grading.",
        )

    answer_lower = cleaned.lower()
    answer_tokens = _normalize_tokens(cleaned)

    recognized: list[str] = []
    missing: list[str] = []
    for concept in expected_concepts:
        if _concept_present(concept, answer_lower, answer_tokens):
            recognized.append(concept)
        else:
            missing.append(concept)

    concept_ratio = (
        len(recognized) / len(expected_concepts) if expected_concepts else 0.5
    )

    ref_text = " ".join(
        part
        for part in [
            reference_answer or "",
            " ".join(expected_concepts),
            " ".join(str(c.get("criterion", "")) for c in rubric_criteria),
        ]
        if part.strip()
    )
    sim_score = _semantic_similarity(cleaned, ref_text)

    rubric_breakdown_notes: list[str] = []
    if rubric_criteria:
        total_rubric_points = sum(float(c.get("max_points", 0.0)) for c in rubric_criteria) or max_marks
        raw_rubric_score = 0.0
        for item in rubric_criteria:
            c_name = str(item.get("criterion", "Criterion"))
            c_max = float(item.get("max_points", 0.0))
            keywords = [str(k) for k in item.get("keywords", []) if str(k).strip()]
            if keywords:
                hits = sum(1 for k in keywords if _concept_present(k, answer_lower, answer_tokens))
                ratio = hits / len(keywords)
            else:
                ratio = max(concept_ratio, sim_score)
            awarded = round(c_max * min(1.0, 0.7 * ratio + 0.3 * sim_score), 2)
            raw_rubric_score += awarded
            rubric_breakdown_notes.append(f"{c_name}: {awarded}/{c_max}")
        scaled_score = (raw_rubric_score / total_rubric_points) * max_marks
    else:
        combined_ratio = (
            0.65 * concept_ratio + 0.35 * min(1.0, sim_score * 1.35)
            if expected_concepts
            else min(1.0, sim_score * 1.4)
        )
        scaled_score = max_marks * combined_ratio

    # Round to nearest 0.5 marks for clean grading ergonomics
    suggested = round(min(max_marks, max(0.0, scaled_score)) * 2) / 2

    ocr_factor = ocr_confidence if ocr_confidence is not None else 0.9
    confidence = round(max(0.3, min(0.95, 0.55 * ocr_factor + 0.45 * (0.5 + 0.5 * max(concept_ratio, sim_score)))), 3)

    warning: str | None = None
    if confidence < 0.65:
        warning = "Low grading confidence due to partial concept match or OCR uncertainty; teacher review recommended."
    elif 0 < len(missing) and suggested > 0:
        warning = "Partial credit awarded; verify missing concepts before approving."

    explanation_parts = [
        f"Recognized {len(recognized)}/{len(expected_concepts)} expected concepts."
        if expected_concepts
        else "Evaluated using semantic similarity against reference criteria.",
        f"Semantic similarity score: {sim_score:.2f}.",
    ]
    if rubric_breakdown_notes:
        explanation_parts.append("Rubric: " + "; ".join(rubric_breakdown_notes) + ".")

    feedback_parts: list[str] = []
    if recognized:
        feedback_parts.append(f"Good coverage of {', '.join(recognized)}.")
    if missing:
        feedback_parts.append(f"To strengthen your answer, address: {', '.join(missing)}.")
    if not feedback_parts:
        feedback_parts.append("Clear response aligned with the question prompt.")

    return QuestionGradeOutput(
        recognized_concepts=recognized,
        missing_concepts=missing,
        suggested_marks=suggested,
        explanation=" ".join(explanation_parts),
        feedback=" ".join(feedback_parts),
        confidence=confidence,
        review_warning=warning,
    )


def _levenshtein_distance(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ch_a in enumerate(a, start=1):
        curr = [i]
        for j, ch_b in enumerate(b, start=1):
            cost = 0 if ch_a == ch_b else 1
            curr.append(min(curr[-1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def run_grading_benchmark(
    samples: list[BenchmarkSampleIn],
    tolerance_marks: float = 0.5,
) -> BenchmarkResponse:
    """Evaluate grading and optional OCR performance against human-graded reference answers."""
    results: list[BenchmarkQuestionResult] = []
    abs_errors: list[float] = []
    agreed = 0
    cers: list[float] = []

    for sample in samples:
        output = evaluate_question_answer(
            extracted_answer=sample.student_answer,
            max_marks=sample.max_marks,
            expected_concepts=sample.expected_concepts,
            rubric_criteria=[],
            reference_answer=sample.reference_answer,
            ocr_confidence=0.95,
        )
        err = abs(sample.human_marks - output.suggested_marks)
        abs_errors.append(err)
        within = err <= tolerance_marks
        if within:
            agreed += 1

        cer: float | None = None
        if sample.reference_ocr_text is not None and sample.predicted_ocr_text is not None:
            ref = sample.reference_ocr_text.strip()
            pred = sample.predicted_ocr_text.strip()
            if ref:
                cer = round(_levenshtein_distance(ref, pred) / len(ref), 4)
                cers.append(cer)

        results.append(
            BenchmarkQuestionResult(
                question_number=sample.question_number,
                human_marks=sample.human_marks,
                suggested_marks=output.suggested_marks,
                absolute_error=round(err, 3),
                within_tolerance=within,
                ocr_cer=cer,
            )
        )

    mae = round(sum(abs_errors) / len(abs_errors), 4)
    agreement = round(agreed / len(samples), 4)
    avg_cer = round(sum(cers) / len(cers), 4) if cers else None

    return BenchmarkResponse(
        sample_count=len(samples),
        mean_absolute_grading_error=mae,
        human_agreement_rate=agreement,
        ocr_character_error_rate=avg_cer,
        question_results=results,
    )
