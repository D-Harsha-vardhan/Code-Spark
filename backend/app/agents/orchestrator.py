from datetime import datetime, timezone
import json

from sqlalchemy.orm import Session

from app.agents.tools import (
    tool_curriculum_rag,
    tool_generate_quiz,
    tool_knowledge_profile,
    tool_ocr_inspector,
    tool_predict_retention_risk,
    tool_rubric_generator,
    tool_search_opportunities,
)
from app.models.agents import AgentInteraction
from app.models.user import User, UserRole
from app.schemas.agents import AgentChatResponse, ToolTrace


def dispatch_agent_chat(user: User, message: str, language: str, db: Session) -> AgentChatResponse:
    """Orchestrate role-specific specialized agents with actual tool calling."""
    role = user.role
    msg_lower = message.lower()
    tool_traces: list[ToolTrace] = []
    sources: list[dict] = []

    # -------------------------------------------------------------
    # 1. STUDENT LEARNING AGENT
    # -------------------------------------------------------------
    if role == UserRole.STUDENT:
        agent_name = "Student Learning Agent"
        agent_role = "Adaptive Academic Tutor"

        if "quiz" in msg_lower or "practice" in msg_lower or "test" in msg_lower:
            quiz_res = tool_generate_quiz("Algorithms", db)
            tool_traces.append(
                ToolTrace(
                    tool_name="tool_generate_quiz",
                    arguments={"concept": "Algorithms", "difficulty": "adaptive"},
                    summary="Generated adaptive practice question from curriculum catalog",
                    result_preview=f"Question: {quiz_res['question']}",
                )
            )
            response_text = (
                f"### Adaptive Practice Quiz\n\n"
                f"**Question:** {quiz_res['question']}\n\n"
                + "\n".join(f"- **{chr(65+i)}.** {opt}" for i, opt in enumerate(quiz_res["options"]))
                + "\n\n*Tap the Learn tab to submit answers and update your concept mastery.*"
            )
            suggested = ["Explain the correct answer", "Show my weak topics", "Find relevant hackathons"]

        elif "weak" in msg_lower or "mastery" in msg_lower or "progress" in msg_lower:
            prof_res = tool_knowledge_profile(user, db)
            tool_traces.append(
                ToolTrace(
                    tool_name="tool_knowledge_profile",
                    arguments={"student_id": user.id},
                    summary="Queried student mastery levels across enrolled subjects",
                    result_preview=f"Weak concepts: {', '.join(prof_res['weak_concepts'])}",
                )
            )
            response_text = (
                f"### Concept Mastery Analysis\n\n"
                f"Based on your recent assessment evaluations and quiz responses, your primary priority topics are:\n\n"
                + "\n".join(f"- **{topic}** (Needs focused practice)" for topic in prof_res["weak_concepts"])
                + f"\n\nI recommend reviewing the grounded curriculum lesson and completing a 3-question adaptive quiz."
            )
            suggested = ["Explain Dynamic Programming", "Practice Algorithms Quiz", "View Recommended Lessons"]

        elif "hackathon" in msg_lower or "opportunity" in msg_lower or "workshop" in msg_lower:
            opp_res = tool_search_opportunities("AI & Education")
            tool_traces.append(
                ToolTrace(
                    tool_name="tool_search_opportunities",
                    arguments={"domain": "AI & Education"},
                    summary="Searched academic hackathons and workshops",
                    result_preview=f"Found {len(opp_res['opportunities'])} opportunities",
                )
            )
            response_text = (
                f"### Academic Opportunities for Your Profile\n\n"
                + "\n\n".join(
                    f"**{o['title']}** ({o['type']})\n- Focus: {o.get('focus', o.get('organizer', 'CS'))}\n- Date/Deadline: {o.get('deadline', o.get('date'))}"
                    for o in opp_res["opportunities"]
                )
            )
            suggested = ["How can I prepare for the hackathon?", "Explain Dynamic Programming", "Show my mastery"]

        else:
            # Curriculum RAG Grounded Answer
            rag_res = tool_curriculum_rag(message, db)
            tool_traces.append(
                ToolTrace(
                    tool_name="tool_curriculum_rag",
                    arguments={"query": message},
                    summary="Retrieved and synthesized approved course syllabus text",
                    result_preview=rag_res["summary"],
                )
            )
            sources = rag_res["sources"]
            response_text = (
                f"{rag_res['explanation']}\n\n"
                f"Would you like an adaptive practice question or a step-by-step breakdown?"
            )
            suggested = ["Give me a practice quiz", "What are my weak concepts?", "Explain with an example"]

        voice_text = response_text.replace("#", "").replace("*", "")[:280]

    # -------------------------------------------------------------
    # 2. ASSESSMENT AND GRADING AGENT
    # -------------------------------------------------------------
    elif role == UserRole.TEACHER:
        agent_name = "Assessment & Grading Agent"
        agent_role = "Teacher Grading & Rubric Assistant"

        if "rubric" in msg_lower or "criteria" in msg_lower:
            rubric_res = tool_rubric_generator("Dynamic Programming", 10.0)
            tool_traces.append(
                ToolTrace(
                    tool_name="tool_rubric_generator",
                    arguments={"topic": "Dynamic Programming", "max_marks": 10.0},
                    summary="Generated multi-criteria rubric with expected keywords",
                    result_preview="Generated 3 rubric criteria",
                )
            )
            response_text = (
                f"### Draft Rubric for {rubric_res['topic']} ({rubric_res['total_marks']} Marks)\n\n"
                + "\n".join(
                    f"- **{c['criterion']}** ({c['max_points']} pts): Keywords: *{', '.join(c['keywords'])}*"
                    for c in rubric_res["criteria"]
                )
                + "\n\n*Note: The agent assists in drafting rubrics. Faculty approval is always required before publishing.*"
            )
            suggested = ["Adjust points breakdown", "Inspect OCR extractions", "Summarize pending submissions"]

        elif "ocr" in msg_lower or "scan" in msg_lower or "handwriting" in msg_lower:
            ocr_res = tool_ocr_inspector("answer_sheet.pdf")
            tool_traces.append(
                ToolTrace(
                    tool_name="tool_ocr_inspector",
                    arguments={"file_name": "answer_sheet.pdf"},
                    summary="Inspected OCR segmentation and confidence thresholds",
                    result_preview=ocr_res["segmentation_status"],
                )
            )
            response_text = (
                f"### OCR Inspection Report\n\n"
                f"- **Engine**: {ocr_res['engine']}\n"
                f"- **Segmentation**: {ocr_res['segmentation_status']}\n"
                f"- **Diagnostic**: {ocr_res['review_warning']}\n\n"
                f"You can review and edit extracted text in the Grading module before running AI evaluation."
            )
            suggested = ["Draft a new rubric", "View pending grading queue", "Explain partial credit logic"]

        else:
            response_text = (
                f"### Grading & Rubric Assistant Ready\n\n"
                f"I can help you:\n"
                f"1. **Draft marking rubrics** with expected concept keywords and point weightage.\n"
                f"2. **Inspect OCR confidence** and question segmentation on handwritten submissions.\n"
                f"3. **Explain partial-credit suggestions** before you approve and publish grades.\n\n"
                f"*Rule: Grades are never published automatically without teacher approval.*"
            )
            suggested = ["Create rubric for Dynamic Programming", "Check OCR inspection status", "View assigned classes"]

        voice_text = response_text.replace("#", "").replace("*", "")[:280]

    # -------------------------------------------------------------
    # 3. STUDENT SUCCESS AGENT (Counselor / Admin)
    # -------------------------------------------------------------
    else:
        agent_name = "Student Success Agent"
        agent_role = "Counselor & Retention Advisor"

        if "risk" in msg_lower or "dropout" in msg_lower or "student" in msg_lower:
            student_name = "Aarav" if "aarav" in msg_lower else "Riya" if "riya" in msg_lower else "Cohort"
            risk_res = tool_predict_retention_risk(student_name, db)
            tool_traces.append(
                ToolTrace(
                    tool_name="tool_predict_retention_risk",
                    arguments={"student_name": student_name},
                    summary="Queried calibrated retention ML model and SHAP drivers",
                    result_preview=f"Category: {risk_res['risk_category']} ({risk_res['probability']})",
                )
            )
            response_text = (
                f"### Retention Risk Analysis: {risk_res['student_name']}\n\n"
                f"- **Predicted Risk**: {risk_res['risk_category']} ({int(risk_res['probability']*100)}% probability)\n"
                f"- **Primary Driver**: {risk_res['primary_driver']}\n"
                f"- **Recommended Intervention**: {risk_res.get('suggested_intervention', 'Schedule a 1-on-1 academic review.')}\n\n"
                f"> **Ethical Note**: Model predictions represent probabilistic guidance and must never be used to penalize or restrict students."
            )
            suggested = ["Schedule intervention meeting", "View cohort risk distribution", "Compare model benchmarks"]
        else:
            response_text = (
                f"### Student Success Advisor Ready\n\n"
                f"I assist counselors and administrators in identifying retention indicators early:\n"
                f"- **Query SHAP explainability drivers** behind student risk scores.\n"
                f"- **Formulate non-punitive intervention plans** tailored to attendance and coursework trends.\n"
                f"- **Review model evaluation metrics** (Precision, Recall, ROC-AUC) across algorithms."
            )
            suggested = ["Analyze student Aarav Kumar", "Show cohort distribution", "View model evaluation metrics"]

        voice_text = response_text.replace("#", "").replace("*", "")[:280]

    # Persist interaction history
    db.add(
        AgentInteraction(
            user_id=user.id,
            agent_type=agent_name.lower().replace(" ", "_"),
            user_message=message,
            assistant_response=response_text,
            tool_calls=[t.model_dump() for t in tool_traces],
            source_references=sources,
        )
    )
    db.commit()

    return AgentChatResponse(
        agent_name=agent_name,
        agent_role=agent_role,
        response_text=response_text,
        tool_calls=tool_traces,
        source_references=sources,
        suggested_prompts=suggested,
        voice_ready_text=voice_text,
        timestamp=datetime.now(timezone.utc),
    )

