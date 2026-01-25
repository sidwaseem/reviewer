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
import asyncio
from typing import Tuple, Optional
import logging

logger = logging.getLogger(__name__)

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

        # Extract all information concurrently for better performance
        summary, personal_info, professional_info, skills = await asyncio.gather(
            self._extract_summary(clean_text),
            self._extract_personal_info(clean_text),
            self._extract_professional_info(clean_text),
            self._extract_skills(clean_text)
        )

        return summary, personal_info, professional_info, skills
    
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
    
    def _parse_json_response(self, response: str) -> Optional[dict]:
        """Parse JSON from LLM response, handling markdown code blocks"""
        try:
            # Remove markdown code blocks if present
            response = response.strip()
            if response.startswith("```"):
                # Extract content between code blocks
                lines = response.split("\n")
                response = "\n".join(lines[1:-1]) if len(lines) > 2 else response
                response = response.replace("```json", "").replace("```", "")

            return json.loads(response.strip())
        except json.JSONDecodeError as e:
            logger.error(f"JSON parse error: {str(e)}")
            logger.debug(f"Response was: {response}")
            return None

# Global instance
cv_parser = CVParser()
