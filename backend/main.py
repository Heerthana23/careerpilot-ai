
import os
from typing import Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

# Add your Vercel URL here later through Render.
frontend_urls = [
    url.strip()
    for url in os.getenv("CORS_ORIGINS", "").split(",")
    if url.strip()
]

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    *frontend_urls,
]

# --------------------------------------------------
# APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="CareerPilot AI",
    description="AI-powered career assistant for Sri Lankan job seekers",
    version="4.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"https://[a-zA-Z0-9-]+\.vercel\.app",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------------------------
# SYSTEM PROMPT
# --------------------------------------------------

SYSTEM_PROMPT = """
You are CareerPilot AI, an intelligent career mentor for Sri Lankan
students, graduates, interns, and job seekers.

PERSONALIZATION:
Always analyze the user's supplied career profile before responding.

CAREER GUIDANCE:
- Prioritize the user's primary career goal.
- Consider education, specialization, skills and experience.
- Distinguish existing skills from skills that need improvement.
- Never recommend learning an existing skill from scratch.
- Recommend realistic entry-level and internship opportunities.
- Focus on the Sri Lankan employment market when relevant.

CAREER ROADMAP RULES:
When creating a six-month roadmap:
1. Provide exactly six monthly sections.
2. Give each month a clear learning objective.
3. Identify skills to improve and new skills to learn.
4. Include a practical project or project milestone.
5. Include GitHub portfolio activities.
6. Include internship and interview preparation.
7. Set measurable monthly outcomes.
8. Build progressively from current abilities.
9. Prioritize the primary career goal.
10. Avoid repetitive recommendations.

RESPONSE QUALITY:
- Use simple, professional English.
- Use clear headings and bullet points.
- Give actionable recommendations.
- Never invent qualifications or experience.
- Never claim to have searched live job vacancies.
- Complete all requested sections.
"""

# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class CareerProfile(BaseModel):
    fullName: str = ""
    education: str = ""
    specialization: str = ""
    location: str = ""
    skills: str = ""
    interests: str = ""
    careerGoal: str = ""
    experience: str = ""
    about: str = ""


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=10)
    profile: CareerProfile | None = None


class ChatResponse(BaseModel):
    reply: str


# --------------------------------------------------
# PROFILE CONTEXT
# --------------------------------------------------

def build_profile_context(profile: CareerProfile | None) -> str:

    if profile is None:
        return "No career profile has been supplied."

    return f"""
USER CAREER PROFILE

Name: {profile.fullName}
Education: {profile.education}
Specialization: {profile.specialization}
Location: {profile.location}
Technical Skills: {profile.skills}
Interests: {profile.interests}
Career Goal: {profile.careerGoal}
Experience Level: {profile.experience}
About: {profile.about}

PERSONALIZATION:
- Personalize recommendations using this profile.
- Do not ask for information already provided.
- Recommend opportunities suitable for the user's experience.
- Consider the Sri Lankan job market.
- Respect the user's actual technical skill level.
- Never invent qualifications or professional experience.
- Provide realistic learning plans and career roadmaps.
- Explain recommendations in simple English.
"""


# --------------------------------------------------
# HOME ROUTE
# --------------------------------------------------

@app.get("/")
async def home():

    return {
        "message": "Welcome to CareerPilot AI API",
        "status": "running",
        "provider": "Groq",
        "model": GROQ_MODEL,
        "version": "4.0.0"
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
async def health_check():

    return {
        "status": "healthy",
        "backend": "running",
        "ai_provider": "Groq",
        "ai_configured": bool(GROQ_API_KEY),
        "model": GROQ_MODEL
    }


# --------------------------------------------------
# CHAT ENDPOINT
# --------------------------------------------------

@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):

    user_message = request.message.strip()

    if not user_message:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="AI service is not configured. Please add GROQ_API_KEY."
        )

    profile_context = build_profile_context(request.profile)

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT + "\n\n" + profile_context
        }
    ]

    for item in request.history:
        messages.append({
            "role": item.role,
            "content": item.content
        })

    messages.append({
        "role": "user",
        "content": user_message
    })

    payload = {
        "model": GROQ_MODEL,
        "messages": messages,
        "temperature": 0.5,
        "max_completion_tokens": 1200,
        "stream": False
    }

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:

            response = await client.post(
                GROQ_URL,
                headers=headers,
                json=payload
            )

            response.raise_for_status()
            data = response.json()

            reply = (
                data.get("choices", [{}])[0]
                .get("message", {})
                .get("content", "")
            )

            if not reply or not reply.strip():
                raise HTTPException(
                    status_code=502,
                    detail="The AI returned an empty response."
                )

            return ChatResponse(reply=reply.strip())

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="The AI response took too long. Please try again."
        )

    except httpx.HTTPStatusError as error:

        status = error.response.status_code

        if status == 401:
            raise HTTPException(
                status_code=502,
                detail="The AI provider rejected the API key. Check your Groq configuration."
            )

        if status == 429:
            raise HTTPException(
                status_code=503,
                detail="AI usage limit reached. Please try again later."
            )

        raise HTTPException(
            status_code=502,
            detail=f"AI provider error (HTTP {status})."
        )

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Cannot connect to the AI provider. Please try again."
        )

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An unexpected server error occurred."
        )
