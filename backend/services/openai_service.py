import base64
from typing import Any

import httpx
from openai import AsyncOpenAI

from ..config import (
    OPEN_API_KEY,
    OPENAI_IMAGE_BACKGROUND,
    OPENAI_IMAGE_MODEL,
    OPENAI_IMAGE_MODERATION,
    OPENAI_IMAGE_OUTPUT_FORMAT,
    OPENAI_IMAGE_QUALITY,
    OPENAI_IMAGE_SIZE,
    OPENAI_IMAGE_TIMEOUT_SECONDS,
)

GPT_IMAGE_MODELS = {"gpt-image-1", "gpt-image-1-mini", "gpt-image-1.5"}
DALL_E_MODELS = {"dall-e-2", "dall-e-3"}
SUPPORTED_IMAGE_MODELS = GPT_IMAGE_MODELS | DALL_E_MODELS
GPT_IMAGE_SIZES = {"auto", "1024x1024", "1536x1024", "1024x1536"}
DALL_E_3_SIZES = {"1024x1024", "1792x1024", "1024x1792"}
DALL_E_2_SIZES = {"256x256", "512x512", "1024x1024"}
GPT_IMAGE_QUALITIES = {"auto", "low", "medium", "high"}
DALL_E_QUALITIES = {"standard", "hd"}
OUTPUT_FORMATS = {"png", "jpeg", "webp"}
BACKGROUNDS = {"auto", "transparent", "opaque"}
MODERATION_LEVELS = {"auto", "low"}


_client: AsyncOpenAI | None = None


def _require_config(name: str, value: str) -> str:
    if not value:
        raise RuntimeError(f"{name} is not configured.")
    return value


def _openai_client() -> AsyncOpenAI:
    global _client

    if _client is None:
        _client = AsyncOpenAI(
            api_key=_require_config("OPEN_API_KEY or OPENAI_API_KEY", OPEN_API_KEY),
            timeout=OPENAI_IMAGE_TIMEOUT_SECONDS,
        )

    return _client


def _validate_image_config() -> None:
    if OPENAI_IMAGE_MODEL not in SUPPORTED_IMAGE_MODELS:
        supported = ", ".join(sorted(SUPPORTED_IMAGE_MODELS))
        raise RuntimeError(f"Unsupported OPENAI_IMAGE_MODEL '{OPENAI_IMAGE_MODEL}'. Use one of: {supported}.")

    if OPENAI_IMAGE_OUTPUT_FORMAT not in OUTPUT_FORMATS:
        supported = ", ".join(sorted(OUTPUT_FORMATS))
        raise RuntimeError(f"Unsupported OPENAI_IMAGE_OUTPUT_FORMAT '{OPENAI_IMAGE_OUTPUT_FORMAT}'. Use one of: {supported}.")

    if OPENAI_IMAGE_MODEL in GPT_IMAGE_MODELS:
        if OPENAI_IMAGE_SIZE not in GPT_IMAGE_SIZES:
            supported = ", ".join(sorted(GPT_IMAGE_SIZES))
            raise RuntimeError(
                f"Unsupported OPENAI_IMAGE_SIZE '{OPENAI_IMAGE_SIZE}' for {OPENAI_IMAGE_MODEL}. Use one of: {supported}."
            )
        if OPENAI_IMAGE_QUALITY not in GPT_IMAGE_QUALITIES:
            supported = ", ".join(sorted(GPT_IMAGE_QUALITIES))
            raise RuntimeError(
                f"Unsupported OPENAI_IMAGE_QUALITY '{OPENAI_IMAGE_QUALITY}' for {OPENAI_IMAGE_MODEL}. Use one of: {supported}."
            )
        if OPENAI_IMAGE_BACKGROUND not in BACKGROUNDS:
            supported = ", ".join(sorted(BACKGROUNDS))
            raise RuntimeError(f"Unsupported OPENAI_IMAGE_BACKGROUND '{OPENAI_IMAGE_BACKGROUND}'. Use one of: {supported}.")
        if OPENAI_IMAGE_BACKGROUND == "transparent" and OPENAI_IMAGE_OUTPUT_FORMAT == "jpeg":
            raise RuntimeError("OPENAI_IMAGE_BACKGROUND='transparent' requires png or webp output format.")
        if OPENAI_IMAGE_MODERATION not in MODERATION_LEVELS:
            supported = ", ".join(sorted(MODERATION_LEVELS))
            raise RuntimeError(f"Unsupported OPENAI_IMAGE_MODERATION '{OPENAI_IMAGE_MODERATION}'. Use one of: {supported}.")
        return

    if OPENAI_IMAGE_MODEL == "dall-e-3":
        if OPENAI_IMAGE_SIZE not in DALL_E_3_SIZES:
            supported = ", ".join(sorted(DALL_E_3_SIZES))
            raise RuntimeError(f"Unsupported OPENAI_IMAGE_SIZE '{OPENAI_IMAGE_SIZE}' for dall-e-3. Use one of: {supported}.")
        if OPENAI_IMAGE_QUALITY not in DALL_E_QUALITIES:
            supported = ", ".join(sorted(DALL_E_QUALITIES))
            raise RuntimeError(f"Unsupported OPENAI_IMAGE_QUALITY '{OPENAI_IMAGE_QUALITY}' for dall-e-3. Use one of: {supported}.")
        return

    if OPENAI_IMAGE_SIZE not in DALL_E_2_SIZES:
        supported = ", ".join(sorted(DALL_E_2_SIZES))
        raise RuntimeError(f"Unsupported OPENAI_IMAGE_SIZE '{OPENAI_IMAGE_SIZE}' for dall-e-2. Use one of: {supported}.")
    if OPENAI_IMAGE_QUALITY != "standard":
        raise RuntimeError("OPENAI_IMAGE_QUALITY must be 'standard' for dall-e-2.")


def _generation_params() -> dict[str, Any]:
    params: dict[str, Any] = {
        "model": OPENAI_IMAGE_MODEL,
        "size": OPENAI_IMAGE_SIZE,
        "quality": OPENAI_IMAGE_QUALITY,
    }

    if OPENAI_IMAGE_MODEL in GPT_IMAGE_MODELS:
        params.update(
            {
                "output_format": OPENAI_IMAGE_OUTPUT_FORMAT,
                "background": OPENAI_IMAGE_BACKGROUND,
                "moderation": OPENAI_IMAGE_MODERATION,
            }
        )
    else:
        params["response_format"] = "url"

    return params


_validate_image_config()


async def generate_thumbnail(prompt: str, style_prompt: str, headshot_url: str) -> bytes:
    """
    Generate a thumbnail image based on the provided prompt, style, and headshot URL.
    Returns the generated image as bytes.
    """

    full_prompt = (
        f"{style_prompt}\n\n"
        f"User request: {prompt}\n\n"
        f"Reference image URL: {headshot_url}\n\n"
        "IMPORTANT: The generated thumbnail MUST prominently feature the person from the reference headshot. "
        "Keep their likeness and facial features intact, and ensure that the generated thumbnail captures the essence "
        "of the person in the reference while adhering to the style described in the style prompt."
    )

    try:
        response = await _openai_client().images.generate(
            prompt=full_prompt,
            **_generation_params(),
        )

        if not response.data:
            raise RuntimeError("OpenAI did not return image data.")

        image = response.data[0]
        if image.b64_json:
            return base64.b64decode(image.b64_json)

        image_url = image.url
        if not image_url:
            raise RuntimeError("OpenAI did not return a base64 image or image URL.")

        async with httpx.AsyncClient(timeout=OPENAI_IMAGE_TIMEOUT_SECONDS) as http_client:
            image_response = await http_client.get(image_url)
            image_response.raise_for_status()
            return image_response.content

    except Exception as e:
        raise RuntimeError(f"Failed to generate thumbnail image: {str(e)}")
