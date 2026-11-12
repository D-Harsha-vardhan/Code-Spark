from dataclasses import dataclass
from pathlib import Path
import re

from PIL import Image
from pypdf import PdfReader


@dataclass
class OcrExtractionResult:
    raw_text: str
    confidence: float
    engine: str
    warning: str | None = None


def _try_paddle_ocr(file_path: Path) -> OcrExtractionResult | None:
    """Use PaddleOCR if installed in the Python environment."""
    try:
        from paddleocr import PaddleOCR  # type: ignore

        ocr = PaddleOCR(use_angle_cls=True, lang="en", show_log=False)
        result = ocr.ocr(str(file_path), cls=True)
        lines: list[str] = []
        confs: list[float] = []
        for page in result or []:
            for line in page or []:
                if len(line) >= 2 and isinstance(line[1], (list, tuple)):
                    lines.append(str(line[1][0]))
                    confs.append(float(line[1][1]))
        if lines:
            avg_conf = sum(confs) / len(confs)
            return OcrExtractionResult(
                raw_text="\n".join(lines),
                confidence=round(avg_conf, 3),
                engine="paddleocr",
                warning="Low OCR confidence; verify extracted text." if avg_conf < 0.7 else None,
            )
    except ImportError:
        return None
    except Exception as exc:  # pragma: no cover - defensive runtime guard
        return OcrExtractionResult(
            raw_text="",
            confidence=0.25,
            engine="paddleocr-error",
            warning=f"PaddleOCR failed ({exc}); please enter or verify extracted answers manually.",
        )
    return None


def extract_text_from_submission(file_path: Path, file_type: str) -> OcrExtractionResult:
    """Extract text from PDF, plain text, or image answer sheets."""
    suffix = file_path.suffix.lower()

    if suffix == ".txt" or file_type.startswith("text/"):
        text = file_path.read_text(encoding="utf-8", errors="replace").strip()
        return OcrExtractionResult(
            raw_text=text,
            confidence=0.98 if text else 0.2,
            engine="plain-text",
            warning=None if text else "Uploaded text file is empty.",
        )

    if suffix == ".pdf" or "pdf" in file_type.lower():
        try:
            reader = PdfReader(str(file_path))
            pages = [page.extract_text() or "" for page in reader.pages]
            text = "\n".join(p.strip() for p in pages if p.strip()).strip()
            if text:
                return OcrExtractionResult(
                    raw_text=text,
                    confidence=0.92,
                    engine="pypdf-text",
                )
            return OcrExtractionResult(
                raw_text="",
                confidence=0.2,
                engine="pypdf-scanned-pdf",
                warning="PDF contains no embedded text layer (likely scanned). Install PaddleOCR or enter answers manually.",
            )
        except Exception as exc:
            return OcrExtractionResult(
                raw_text="",
                confidence=0.1,
                engine="pypdf-error",
                warning=f"Could not parse PDF: {exc}",
            )

    # Image upload (jpg/png/webp)
    try:
        with Image.open(file_path) as img:
            width, height = img.size
    except Exception as exc:
        return OcrExtractionResult(
            raw_text="",
            confidence=0.1,
            engine="image-invalid",
            warning=f"Invalid image file: {exc}",
        )

    paddle_result = _try_paddle_ocr(file_path)
    if paddle_result is not None:
        return paddle_result

    return OcrExtractionResult(
        raw_text="",
        confidence=0.3,
        engine="image-manual-review-required",
        warning=(
            f"Image received ({width}x{height}px). Local handwriting OCR engine (PaddleOCR) "
            "is not installed in this environment; enter or review extracted answers manually."
        ),
    )


def segment_answers(raw_text: str, question_numbers: list[int]) -> dict[int, str]:
    """Segment extracted answer-sheet text into per-question responses."""
    if not raw_text.strip():
        return {q: "" for q in question_numbers}

    pattern = re.compile(
        r"(?im)^\s*(?:question|ques|q)\.?\s*(\d+)\s*[:.)-]?|^\s*(\d+)\s*[.)]\s+"
    )
    matches = list(pattern.finditer(raw_text))
    if not matches:
        # If there's only one question, assign all text to it; otherwise leave Q1 with full text + review needed
        result = {q: "" for q in question_numbers}
        if question_numbers:
            result[question_numbers[0]] = raw_text.strip()
        return result

    segments: dict[int, str] = {q: "" for q in question_numbers}
    for idx, match in enumerate(matches):
        num_str = match.group(1) or match.group(2)
        if not num_str:
            continue
        q_num = int(num_str)
        start = match.end()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(raw_text)
        snippet = raw_text[start:end].strip()
        if q_num in segments:
            segments[q_num] = f"{segments[q_num]}\n{snippet}".strip() if segments[q_num] else snippet

    return segments

