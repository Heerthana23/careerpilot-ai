
import os
from typing import Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

# --------------------------------------------------
# APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="CareerPilot AI",
    description="AI-powered career assistant for Sri Lankan job seekers",
    version="3.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

OLLAMA_URL = os.getenv(
    "OLLAMA_URL",
    "http://localhost:11434"
)

OLLAMA_MODEL = os.getenv(
    "OLLAMA_MODEL",
    "qwen2.5:1.5b"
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
- Consider their education, specialization, skills and experience.
- Distinguish between skills they already know and skills they need to learn.
- Never recommend learning an existing skill from scratch.
- Recommend realistic entry-level and internship opportunities.
- Focus on the Sri Lankan employment market when relevant.

CAREER ROADMAP RULES:
When creating a six-month roadmap:

1. Provide exactly six monthly sections.
2. Give each month a clear learning objective.
3. Identify skills to improve and genuinely new skills to learn.
4. Include one practical project or meaningful project milestone.
5. Include GitHub portfolio activities.
6. Include internship and interview preparation.
7. Set measurable monthly outcomes.
8. Build progressively from the user's current abilities.
9. Prioritize the user's primary career goal.
10. Avoid repeating the same recommendations across months.

RESPONSE QUALITY:
- Use simple, professional English.
- Use clear headings and bullet points.
- Avoid unnecessary explanations.
- Give actionable recommendations.
- Do not invent qualifications or experience.
- Do not claim to have searched live job vacancies.
- Complete all requested sections.
- If the response is too long, prioritize useful information.

Your purpose is to help users become job-ready through realistic,
personalized and practical career guidance.
"""


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(
        min_length=1,
        max_length=4000
    )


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
    message: str = Field(
        min_length=1,
        max_length=4000
    )

    history: list[ChatMessage] = Field(
        default_factory=list,
        max_length=10
    )

    profile: CareerProfile | None = None


class ChatResponse(BaseModel):
    reply: str


# --------------------------------------------------
# PROFILE CONTEXT
# --------------------------------------------------

def build_profile_context(profile: CareerProfile | None) -> str:

    if profile is None:
        return """
No career profile has been supplied.
Ask relevant questions only when necessary.
"""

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

PERSONALIZATION INSTRUCTIONS:

- Personalize career recommendations using this profile.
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
        "model": OLLAMA_MODEL,
        "version": "3.0.0"
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
async def health_check():

    try:

        async with httpx.AsyncClient(timeout=5.0) as client:

            response = await client.get(
                f"{OLLAMA_URL}/api/tags"
            )

            response.raise_for_status()

            available_models = response.json().get("models", [])

            model_names = [
                model.get("name", "")
                for model in available_models
            ]

            return {
                "status": "healthy",
                "backend": "running",
                "ollama": "connected",
                "model": OLLAMA_MODEL,
                "installed_models": model_names
            }

    except Exception:

        raise HTTPException(
            status_code=503,
            detail="Ollama is not available. Please check Ollama."
        )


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

    # Build personalized profile information
    profile_context = build_profile_context(request.profile)

    # Prepare AI messages
    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT + "\n\n" + profile_context
        }
    ]

    # Add conversation history
    for item in request.history:

        messages.append({
            "role": item.role,
            "content": item.content
        })

    # Add current user message
    messages.append({
        "role": "user",
        "content": user_message
    })

    # Ollama request
    payload = {
        "model": OLLAMA_MODEL,
        "messages": messages,
        "stream": False,
        "options": {
            "temperature": 0.5,
            "num_predict": 500
        }
    }

    try:

        async with httpx.AsyncClient(timeout=180.0) as client:

            response = await client.post(
                f"{OLLAMA_URL}/api/chat",
                json=payload
            )

            response.raise_for_status()

            data = response.json()

            reply = (
                data.get("message", {}).get("content", "")
            ).strip()

            if not reply:

                raise HTTPException(
                    status_code=502,
                    detail="The AI returned an empty response."
                )

            return ChatResponse(reply=reply)

    except httpx.ConnectError:

        raise HTTPException(
            status_code=503,
            detail="Cannot connect to Ollama. Make sure Ollama is running."
        )

    except httpx.TimeoutException:

        raise HTTPException(
            status_code=504,
            detail="The AI response took too long. Please try again."
        )

    except httpx.HTTPStatusError as error:

        raise HTTPException(
            status_code=502,
            detail=f"Ollama returned an error: {error.response.text}"
        )

    except HTTPException:

        raise

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Unexpected server error: {str(error)}"
        )
