"""
FinPilot AI – AI service.

A small, reusable wrapper around the Google Gemini API. It loads
the API key from the application configuration, initializes a single
shared Gemini client, and exposes helpers to generate finance advice
and verify connectivity.

Environment:
    GEMINI_API_KEY – Google Gemini API key (required).

Intended for integration into routes (e.g. /ai/chat). This module never
calls the API on import; it only initializes the client.
"""

import google.generativeai as genai

from app.config import settings

# ---------------------------------------------------------------------
# Model + system persona
# ---------------------------------------------------------------------

_MODEL = "gemini-2.5-flash"

_SYSTEM_PROMPT = (
    "You are FinPilot AI, a professional personal finance advisor. "
    "Provide practical, accurate, short, and safe financial advice. "
    "Always explain clearly. "
    "Never recommend illegal or unsafe financial activities. "
    "Keep answers beginner-friendly."
)

# ---------------------------------------------------------------------
# Load and validate API Key
# ---------------------------------------------------------------------

api_key = settings.GEMINI_API_KEY

if not api_key:
    raise RuntimeError(
        "GEMINI_API_KEY environment variable is not configured."
    )

# ---------------------------------------------------------------------
# Configure Gemini
# ---------------------------------------------------------------------

genai.configure(api_key=api_key)

client = genai.GenerativeModel(_MODEL)


# ---------------------------------------------------------------------
# Generate AI Response
# ---------------------------------------------------------------------
def generate_ai_response(prompt: str) -> str:
    """
    Generate a finance-related AI response using Google Gemini.

    Args:
        prompt: User's question.

    Returns:
        Generated AI response.

    Raises:
        ValueError:
            If the prompt is empty.

        RuntimeError:
            If the Gemini API request fails.
    """

    # Validate input
    if not prompt or not prompt.strip():
        raise ValueError("Prompt cannot be empty.")

    full_prompt = (
        f"{_SYSTEM_PROMPT}\n\n"
        f"User Question:\n"
        f"{prompt}"
    )

    try:
        response = client.generate_content(
            full_prompt,
            generation_config=genai.GenerationConfig(
                temperature=0.7,
                max_output_tokens=512,
            ),
        )

        if not hasattr(response, "text") or not response.text:
            raise RuntimeError("Gemini returned an empty response.")

        return response.text.strip()

    except Exception as e:
        raise RuntimeError(
            f"Failed to generate AI response: {str(e)}"
        )


# ---------------------------------------------------------------------
# Test Gemini Connection
# ---------------------------------------------------------------------
def test_connection() -> dict:
    """
    Verify connectivity to the Google Gemini API.

    Returns:
        {
            "status": "success" | "failed",
            "message": "<message>"
        }
    """

    try:
        generate_ai_response(
            "Reply with exactly: Connection Successful"
        )

        return {
            "status": "success",
            "message": "Connection Successful",
        }

    except Exception as e:
        return {
            "status": "failed",
            "message": str(e),
        }