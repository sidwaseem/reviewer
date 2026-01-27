import asyncio
import os
import sys
from dotenv import load_dotenv

# Add the project root to sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Load environment variables
load_dotenv()

async def test_llm_provider():
    """Test which LLM provider is initialized and if it works"""
    try:
        from app.services.langchain_service import langchain_service
        from langchain_core.prompts import ChatPromptTemplate
        
        print(f"\nTesting LLM Service...")
        print(f"LLM Object Type: {type(langchain_service.llm)}")
        
        # Check for Gemini specific class
        is_gemini = "GoogleGenerativeAI" in str(type(langchain_service.llm))
        print(f"Is Gemini Provider: {is_gemini}")
        
        if is_gemini:
            print("✅ Successfully initialized Gemini provider")
        else:
            print("⚠️ Using OpenAI provider (or fallback)")
            
        # Simple invocation test
        print("\nSending test prompt...")
        prompt = ChatPromptTemplate.from_template("Hello, respond with 'System Online' if you can hear me.")
        chain = langchain_service.create_chain(prompt)
        
        response = await langchain_service.invoke_chain(chain, {})
        print(f"Response: {response}")
        
        if "Online" in response:
            print("✅ LLM invocation successful")
        else:
            print("⚠️ Unexpected response content")
            
    except Exception as e:
        print(f"❌ Error during test: {str(e)}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_llm_provider())
