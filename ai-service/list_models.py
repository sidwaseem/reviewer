
import os
import asyncio
from dotenv import load_dotenv
from google import genai

load_dotenv()


async def list_models():
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key and os.getenv("OPENAI_API_KEY", "").startswith("AIza"):
        api_key = os.getenv("OPENAI_API_KEY")
        print("Using OPENAI_API_KEY as Google API Key")

    if not api_key:
        print("No API key found")
        return

    client = genai.Client(api_key=api_key)

    print("Listing available models...")
    try:
        # Pager object is not async iterable in some versions, or maybe it is.
        # Let's try standard iteration or async iteration depending on library version.
        # The error log showed `google.genai` package usage.
        # Based on recent google-genai library, it might be synchronous or async client.
        # The error trace showed `self.client.aio.models.generate_content`, so it's using async client.

        # Let's try using the sync client for simplicity in this script if possible,
        # or use the async one if I can figure out the import.
        # The trace shows `google.genai.models.generate_content`.

        # Try awaiting the list call first
        pager = await client.aio.models.list(config={"page_size": 100})
        async for model in pager:
            print(f"Model: {model.name}")
            print(f"  DisplayName: {model.display_name}")
            # print(f"  SupportedActions: {model.supported_generation_methods}")
            print("-" * 20)

    except Exception as e:
        print(f"Error listing models: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(list_models())
