from app.services.langchain_service import langchain_service
from app.prompts.cv_analysis_prompts import (
    PERSONAL_INFO_PROMPT,
    SUMMARY_PROMPT,
    SKILLS_PROMPT,
    PROFESSIONAL_INFO_PROMPT
)
from app.utils.document_processor import DocumentProcessor
from app.schemas.cv_schemas import PersonalInfo, Skills, ProfessionalInfo
import json
import re
import ast
import asyncio
from typing import Tuple, Optional
import logging

logger = logging.getLogger(__name__)

# Delay between LLM calls to avoid rate limiting (in seconds)
LLM_CALL_DELAY = 1.0
# Max retries for rate-limited requests
MAX_RETRIES = 3

class CVParser:
    """LangChain-based CV parsing service"""
    
    def __init__(self):
        self.llm_service = langchain_service
        self.doc_processor = DocumentProcessor()
    
    async def parse_cv(self, cv_text: str) -> Tuple[str, PersonalInfo, ProfessionalInfo, Skills]:
        """
        Parse CV text and extract all structured information
        Returns: (summary, personal_info, professional_info, skills)
        """
        # Clean the text first
        clean_text = self.doc_processor.clean_text(cv_text)

        # Extract all information sequentially with delays to avoid rate limiting (429/503 errors)
        logger.info("Starting CV parsing - extracting summary...")
        summary = await self._extract_with_retry(self._extract_summary, clean_text, "summary")

        await asyncio.sleep(LLM_CALL_DELAY)
        logger.info("Extracting personal info...")
        personal_info = await self._extract_with_retry(self._extract_personal_info, clean_text, "personal_info")

        await asyncio.sleep(LLM_CALL_DELAY)
        logger.info("Extracting professional info...")
        professional_info = await self._extract_with_retry(self._extract_professional_info, clean_text, "professional_info")

        await asyncio.sleep(LLM_CALL_DELAY)
        logger.info("Extracting skills...")
        skills = await self._extract_with_retry(self._extract_skills, clean_text, "skills")

        logger.info("CV parsing complete")
        return summary, personal_info, professional_info, skills

    async def _extract_with_retry(self, extract_func, cv_text: str, field_name: str, retries: int = MAX_RETRIES):
        """Execute extraction with retry logic for rate limiting"""
        last_error = None
        for attempt in range(retries):
            try:
                result = await extract_func(cv_text)
                # Check if result is valid (not empty/default)
                if self._is_valid_result(result, field_name):
                    return result
                logger.warning(f"Empty result for {field_name} on attempt {attempt + 1}")
            except Exception as e:
                last_error = e
                error_str = str(e).lower()
                # Check for rate limiting errors
                if "429" in error_str or "503" in error_str or "rate" in error_str or "quota" in error_str:
                    wait_time = LLM_CALL_DELAY * (attempt + 2)  # Exponential backoff
                    logger.warning(f"Rate limited on {field_name}, waiting {wait_time}s (attempt {attempt + 1}/{retries})")
                    await asyncio.sleep(wait_time)
                else:
                    logger.error(f"Error extracting {field_name} (attempt {attempt + 1}): {str(e)}")
                    if attempt < retries - 1:
                        await asyncio.sleep(LLM_CALL_DELAY)

        # Return default value after all retries failed
        logger.error(f"All retries failed for {field_name}: {last_error}")
        return self._get_default_value(field_name)

    def _is_valid_result(self, result, field_name: str) -> bool:
        """Check if extraction result is valid (not empty)"""
        if field_name == "summary":
            return bool(result and result.strip() and result != "Unable to generate summary")
        elif field_name == "personal_info":
            return bool(result and (result.name or result.email or result.phone))
        elif field_name == "professional_info":
            return bool(result and (result.work_experience or result.education))
        elif field_name == "skills":
            return bool(result and (result.technical or result.soft or result.tools))
        return bool(result)

    def _get_default_value(self, field_name: str):
        """Get default value for a field when extraction fails"""
        if field_name == "summary":
            return "Unable to generate summary"
        elif field_name == "personal_info":
            return PersonalInfo()
        elif field_name == "professional_info":
            return ProfessionalInfo()
        elif field_name == "skills":
            return Skills()
        return None
    
    async def _extract_summary(self, cv_text: str) -> str:
        """Extract professional summary from CV"""
        try:
            chain = self.llm_service.create_chain(SUMMARY_PROMPT)
            result = await self.llm_service.invoke_chain(chain, {"cv_text": cv_text})
            return result.strip()
        except Exception as e:
            logger.error(f"Error extracting summary: {str(e)}")
            return "Unable to generate summary"
    
    async def _extract_personal_info(self, cv_text: str) -> PersonalInfo:
        """Extract personal information from CV"""
        try:
            chain = self.llm_service.create_chain(PERSONAL_INFO_PROMPT)
            result = await self.llm_service.invoke_chain(chain, {"cv_text": cv_text})

            # Parse JSON response
            data = self._parse_json_response(result)
            return PersonalInfo(**data) if data else PersonalInfo()
        except Exception as e:
            logger.error(f"Error extracting personal info: {str(e)}")
            return PersonalInfo()
    
    async def _extract_skills(self, cv_text: str) -> Skills:
        """Extract and categorize skills from CV"""
        try:
            chain = self.llm_service.create_chain(SKILLS_PROMPT)
            result = await self.llm_service.invoke_chain(chain, {"cv_text": cv_text})

            # Parse JSON response
            data = self._parse_json_response(result)
            return Skills(**data) if data else Skills()
        except Exception as e:
            logger.error(f"Error extracting skills: {str(e)}")
            return Skills()
    
    async def _extract_professional_info(self, cv_text: str) -> ProfessionalInfo:
        """Extract professional information (work experience, education, etc.)"""
        try:
            chain = self.llm_service.create_chain(PROFESSIONAL_INFO_PROMPT)
            result = await self.llm_service.invoke_chain(chain, {"cv_text": cv_text})

            # Parse JSON response
            data = self._parse_json_response(result)
            return ProfessionalInfo(**data) if data else ProfessionalInfo()
        except Exception as e:
            logger.error(f"Error extracting professional info: {str(e)}")
            return ProfessionalInfo()
    
    def _convert_single_to_double_quotes(self, text: str) -> str:
        """Convert Python-style single quotes to JSON double quotes"""
        # Handle common patterns where LLMs return Python dicts instead of JSON
        result = []
        in_string = False
        string_char = None
        i = 0

        while i < len(text):
            char = text[i]

            # Track string state
            if char in ('"', "'") and (i == 0 or text[i-1] != '\\'):
                if not in_string:
                    in_string = True
                    string_char = char
                    # Convert opening single quote to double quote
                    result.append('"')
                    i += 1
                    continue
                elif char == string_char:
                    in_string = False
                    string_char = None
                    # Convert closing single quote to double quote
                    result.append('"')
                    i += 1
                    continue

            # Handle escaped quotes inside strings
            if in_string and char == '\\' and i + 1 < len(text):
                next_char = text[i + 1]
                if next_char == "'":
                    # Convert \' to just ' (no escape needed in double-quoted string)
                    result.append("'")
                    i += 2
                    continue
                elif next_char == '"':
                    # Keep escaped double quote
                    result.append('\\"')
                    i += 2
                    continue

            result.append(char)
            i += 1

        return ''.join(result)

    def _parse_json_response(self, response: str) -> Optional[dict]:
        """Parse JSON from LLM response, handling markdown code blocks and common formatting issues"""
        try:
            # 1. Clean up markdown code blocks
            response = response.strip()
            if "```" in response:
                # Use regex to extract content inside ```json ... ``` or just ``` ... ```
                # Pattern: ```(optional language)\n(content)\n```
                code_block_match = re.search(r'```(?:\w+)?\s*(.*?)\s*```', response, re.DOTALL)
                if code_block_match:
                    response = code_block_match.group(1)

            # 2. Extract JSON object if there's surrounding text
            # Look for the outermost {}
            json_match = re.search(r'\{.*\}', response, re.DOTALL)
            if json_match:
                response = json_match.group(0)

            # 3. Try standard JSON parse
            try:
                return json.loads(response)
            except json.JSONDecodeError:
                # 4. Try converting single quotes to double quotes (common LLM issue)
                converted = self._convert_single_to_double_quotes(response)
                try:
                    return json.loads(converted)
                except json.JSONDecodeError:
                    pass

                # 5. Fallback: Try ast.literal_eval for Python-style dicts
                logger.debug(f"JSON parse failed, trying literal_eval")
                return ast.literal_eval(response)

        except (json.JSONDecodeError, ValueError, SyntaxError) as e:
            logger.error(f"Failed to parse LLM response as JSON: {str(e)}")
            logger.debug(f"Response was: {response}")
            return None

# Global instance
cv_parser = CVParser()
