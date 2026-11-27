import json

import httpx
from pydantic import ValidationError

from .schemas import RecipeGenerateResponse


class RecipeProviderError(Exception):
    pass


async def generate_recipes(
    prompt: str,
    product_names: list[str],
    base_url: str,
    model: str,
) -> RecipeGenerateResponse:
    system_prompt = (
        "You are Groovy's recipe assistant. Create 1 to 3 practical recipes that directly respond to the "
        "user's request. Return only a JSON object with a 'recipes' array. Every recipe must contain "
        "'name', 'description', 'time', 'tags', 'ingredients', and 'steps'. Each ingredient must contain "
        "'label', 'quantity', and 'product_name'. Set product_name to the exact name of a suitable item "
        "from the available catalog, or null if no suitable item exists. Do not invent catalog items. "
        "Keep instructions clear, safe, and concise. The available catalog is: "
        f"{json.dumps(product_names, ensure_ascii=True)}"
    )
    payload = {
        "model": model,
        "stream": False,
        "format": RecipeGenerateResponse.model_json_schema(),
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt},
        ],
        "options": {"num_predict": 1800, "temperature": 0.8},
    }
    endpoint = f"{base_url.rstrip('/')}/api/chat"

    try:
        async with httpx.AsyncClient(timeout=180.0) as client:
            response = await client.post(endpoint, json=payload)
    except httpx.TimeoutException as exc:
        raise RecipeProviderError("Ollama took too long to generate recipes. Please try again.") from exc
    except httpx.ConnectError as exc:
        raise RecipeProviderError(
            "Could not reach Ollama. Make sure it is running and accessible to Docker at "
            f"{base_url}."
        ) from exc
    except httpx.HTTPError as exc:
        raise RecipeProviderError("Could not communicate with Ollama. Please try again.") from exc

    if response.is_error:
        if response.status_code == 404:
            raise RecipeProviderError(
                f"Ollama could not find model '{model}'. Download it with `ollama pull {model}`."
            )
        raise RecipeProviderError(f"Ollama could not generate recipes (HTTP {response.status_code}).")

    try:
        content = response.json()["message"]["content"]
        result = RecipeGenerateResponse.model_validate_json(content)
    except (ValueError, KeyError, IndexError, TypeError, ValidationError) as exc:
        raise RecipeProviderError("Ollama returned an invalid recipe response. Please try again.") from exc

    available_products = {name.casefold(): name for name in product_names}
    for recipe in result.recipes:
        for ingredient in recipe.ingredients:
            if ingredient.product_name:
                ingredient.product_name = available_products.get(ingredient.product_name.strip().casefold())
    return result
