import json
import os

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

client = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")


def _to_gemini_history(messages: list[dict]) -> list[dict]:
    return [
        {"role": "model" if m["role"] == "assistant" else "user", "parts": [{"text": m["content"]}]}
        for m in messages
    ]


def generate_reply(system_instruction: str, history: list[dict], user_message: str) -> str:
    chat = client.chats.create(
        model=GEMINI_MODEL,
        config=types.GenerateContentConfig(system_instruction=system_instruction),
        history=_to_gemini_history(history),
    )
    response = chat.send_message(user_message)
    return response.text


def generate_feedback(system_instruction: str, transcript_text: str) -> dict:
    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=transcript_text,
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            response_mime_type="application/json",
        ),
    )
    return json.loads(response.text)
