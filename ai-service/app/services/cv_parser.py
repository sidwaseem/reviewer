from app.services.langchain_service import langchain_service
from app.prompts.cv_analysis_prompts import (
    PERSONAL_INFO_PROMPT,
    SUMMARY_PROMPT,
    SKILLS_PROMPT,
    PROFESSIONAL_INFO_PROMPT,
    SUMMARY_PROMPT_SHORT,
    COMBINED_EXTRACTION_PROMPT
)
from app.utils.document_processor import DocumentProcessor, MAX_CV_LENGTH
from app.schemas.cv_schemas import PersonalInfo, Skills, ProfessionalInfo, WorkExperience, EducationEntry
from app.core.config import settings
import json
import re
import ast
import asyncio
from typing import Tuple, Optional
import logging

logger = logging.getLogger(__name__)

# Delay between LLM calls to avoid rate limiting (in seconds)
LLM_CALL_DELAY = 0.5  # Reduced from 1.0 since we're making fewer calls
# Max retries for rate-limited requests
MAX_RETRIES = 2  # Reduced retries for faster failure

# Get default parsing mode from config
PARSE_MODE = settings.CV_PARSE_MODE.lower()


class CVParser:
    """LangChain-based CV parsing service with optimizations for local LLMs"""

    def __init__(self):
        self.llm_service = langchain_service
        self.doc_processor = DocumentProcessor()

    async def parse_cv(self, cv_text: str, mode: str = None) -> Tuple[str, PersonalInfo, ProfessionalInfo, Skills]:
        """
        Parse CV text and extract all structured information.

        Args:
            cv_text: Raw CV text
            mode: Parsing mode - "ultra_fast" (1 LLM call), "fast" (2-3 calls), "full" (4 calls)
                  Defaults to CV_PARSE_MODE env var or "fast"

        Returns: (summary, personal_info, professional_info, skills)
        """
        parse_mode = mode or PARSE_MODE
        logger.info(f"CV parsing mode: {parse_mode}")

        # Clean and truncate the text for local LLM performance
        clean_text = self.doc_processor.clean_text(cv_text)
        original_length = len(clean_text)

        # Truncate if too long (critical for local LLM performance)
        max_length = MAX_CV_LENGTH if parse_mode != "full" else MAX_CV_LENGTH * 2
        if len(clean_text) > max_length:
            clean_text = self.doc_processor.truncate_text(clean_text, max_length)
            logger.info(f"CV text truncated from {original_length} to {len(clean_text)} characters")

        if parse_mode == "ultra_fast":
            return await self._parse_cv_ultra_fast(clean_text)
        elif parse_mode == "fast":
            return await self._parse_cv_fast(clean_text)
        else:
            return await self._parse_cv_full(clean_text)

    async def _parse_cv_ultra_fast(self, clean_text: str) -> Tuple[str, PersonalInfo, ProfessionalInfo, Skills]:
        """
        Ultra-fast parsing mode - uses regex + SINGLE LLM call.
        Best for local LLMs where minimizing calls is critical.
        """
        logger.info("Starting ULTRA-FAST CV parsing (single LLM call)...")

        # Step 1: Pre-extract everything possible with regex (instant)
        regex_contact = self.doc_processor.extract_contact_info_regex(clean_text)
        regex_skills = self.doc_processor.extract_skills_regex(clean_text)

        # Step 2: Single combined LLM call for everything else
        logger.info("Making single LLM call for combined extraction...")
        try:
            chain = self.llm_service.create_chain(COMBINED_EXTRACTION_PROMPT)
            # Use truncated text for the combined call
            truncated_text = clean_text[:4000] if len(clean_text) > 4000 else clean_text
            result = await self.llm_service.invoke_chain(chain, {"cv_text": truncated_text}, timeout=90)

            data = self._parse_json_response(result)
            if not data:
                logger.warning("Combined extraction failed, falling back to fast mode")
                return await self._parse_cv_fast(clean_text)

            # Extract summary
            summary = data.get("summary", "Professional with relevant experience.")

            # Build professional info
            work_exp = []
            for exp in data.get("work_experience", []):
                if isinstance(exp, dict):
                    work_exp.append(WorkExperience(
                        company=exp.get("company", "Unknown"),
                        role=exp.get("role", "Unknown"),
                        duration=exp.get("duration", ""),
                        start_date=exp.get("start_date"),
                        end_date=exp.get("end_date"),
                        achievements=exp.get("achievements", []),
                        technologies=exp.get("technologies", [])
                    ))

            education = []
            for edu in data.get("education", []):
                if isinstance(edu, dict):
                    education.append(EducationEntry(
                        institution=edu.get("institution", "Unknown"),
                        degree=edu.get("degree", ""),
                        field=edu.get("field"),
                        year=edu.get("year"),
                        gpa=edu.get("gpa")
                    ))

            professional_info = ProfessionalInfo(
                work_experience=work_exp,
                education=education,
                projects=data.get("projects", []),
                certifications=data.get("certifications", [])
            )

            # Merge skills from LLM + regex
            llm_skills = data.get("skills", {})
            skills = Skills(
                technical=list(set(llm_skills.get("technical", []) + regex_skills.get("technical", []))),
                soft=llm_skills.get("soft", []),
                tools=list(set(llm_skills.get("tools", []) + regex_skills.get("tools", []))),
                languages=llm_skills.get("languages", [])
            )

            # Build personal info from regex (more reliable for contact info)
            personal_info = PersonalInfo(
                name=regex_contact.get("name") or self._extract_name_heuristic(clean_text),
                email=regex_contact.get("email"),
                phone=regex_contact.get("phone"),
                linkedin=regex_contact.get("linkedin"),
                github=regex_contact.get("github"),
                location=regex_contact.get("location")
            )

            logger.info("ULTRA-FAST CV parsing complete (1 LLM call)")
            return summary, personal_info, professional_info, skills

        except Exception as e:
            logger.error(f"Ultra-fast parsing failed: {e}, falling back to fast mode")
            return await self._parse_cv_fast(clean_text)

    def _extract_name_heuristic(self, text: str) -> Optional[str]:
        """Extract name from text using heuristics (no LLM)."""
        lines = text.strip().split('\n')[:5]
        for line in lines:
            line = line.strip()
            if line and re.match(r'^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,3}$', line):
                return line
        return None

    async def _parse_cv_fast(self, clean_text: str) -> Tuple[str, PersonalInfo, ProfessionalInfo, Skills]:
        """
        Fast parsing mode - uses regex pre-extraction to minimize LLM calls.
        Optimized for local LLMs where speed is critical.
        """
        logger.info("Starting FAST CV parsing (optimized for local LLM)...")

        # Step 1: Pre-extract contact info with regex (instant, no LLM)
        logger.info("Pre-extracting contact info with regex...")
        regex_contact = self.doc_processor.extract_contact_info_regex(clean_text)

        # Step 2: Pre-extract skills with regex (instant, no LLM)
        logger.info("Pre-extracting skills with regex...")
        regex_skills = self.doc_processor.extract_skills_regex(clean_text)

        # Step 3: Only use LLM for what regex can't do well - combined prompt for efficiency
        logger.info("Using LLM for summary and professional info only...")

        # Run summary and professional info extraction (these need LLM)
        # Use shorter text sections for each to reduce processing time
        summary_text = self.doc_processor.get_section_text(clean_text, "summary", 1500)
        if not summary_text:
            summary_text = clean_text[:2000]  # Use beginning if no summary section found

        summary = await self._extract_with_retry(self._extract_summary, summary_text, "summary")

        await asyncio.sleep(LLM_CALL_DELAY)

        # Extract professional info using relevant sections only
        exp_text = self.doc_processor.get_section_text(clean_text, "experience", 2500)
        edu_text = self.doc_processor.get_section_text(clean_text, "education", 1000)
        combined_prof_text = f"{exp_text}\n\n{edu_text}" if exp_text or edu_text else clean_text[:3000]

        professional_info = await self._extract_with_retry(
            self._extract_professional_info, combined_prof_text, "professional_info"
        )

        # Step 4: Merge regex results with LLM enhancement for skills (optional)
        # If regex found good skills, use them; otherwise do a quick LLM extraction
        if len(regex_skills.get("technical", [])) >= 5:
            logger.info(f"Using regex-extracted skills ({len(regex_skills['technical'])} found)")
            skills = Skills(
                technical=regex_skills.get("technical", []),
                tools=regex_skills.get("tools", []),
                soft=[],  # Regex doesn't extract soft skills well
                languages=[]
            )
        else:
            await asyncio.sleep(LLM_CALL_DELAY)
            skills_text = self.doc_processor.get_section_text(clean_text, "skills", 1500)
            if not skills_text:
                skills_text = clean_text[:2000]
            skills = await self._extract_with_retry(self._extract_skills, skills_text, "skills")
            # Merge with regex results
            skills.technical = list(set(skills.technical + regex_skills.get("technical", [])))
            skills.tools = list(set(skills.tools + regex_skills.get("tools", [])))

        # Build PersonalInfo from regex results (LLM only needed for name if not found)
        personal_info = PersonalInfo(
            name=regex_contact.get("name"),
            email=regex_contact.get("email"),
            phone=regex_contact.get("phone"),
            linkedin=regex_contact.get("linkedin"),
            github=regex_contact.get("github"),
            location=regex_contact.get("location")
        )

        # If name wasn't found by regex, try to extract from first lines
        if not personal_info.name:
            lines = clean_text.strip().split('\n')[:5]
            for line in lines:
                line = line.strip()
                # Simple heuristic: line with 2-4 capitalized words is likely a name
                if line and re.match(r'^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,3}$', line):
                    personal_info.name = line
                    break

        logger.info("FAST CV parsing complete")
        return summary, personal_info, professional_info, skills

    async def _parse_cv_full(self, clean_text: str) -> Tuple[str, PersonalInfo, ProfessionalInfo, Skills]:
        """
        Full parsing mode - uses LLM for all extractions.
        More accurate but slower, better for cloud LLMs.
        """
        logger.info("Starting FULL CV parsing...")

        # Extract all information sequentially with delays
        logger.info("Extracting summary...")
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

        logger.info("FULL CV parsing complete")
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
